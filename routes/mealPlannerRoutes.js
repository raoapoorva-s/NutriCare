const express = require('express');
const router = express.Router();
const db = require('../config/db');
const requireRole = require('../middleware/requireRole');
const { GoogleGenAI } = require('@google/genai');

const AGE_GROUPS = new Set(['0-2 Years', '3-5 Years', '6+ Years']);
const DIET_TYPES = new Set(['Vegetarian', 'Non-Vegetarian']);
const MEAL_PLAN_SCHEMA = {
  type: 'object',
  properties: {
    breakfast: { type: 'string' },
    lunch: { type: 'string' },
    evening_snack: { type: 'string' }
  },
  required: ['breakfast', 'lunch', 'evening_snack'],
  additionalProperties: false
};

router.get('/', requireRole('admin'), async (req, res) => {
  try {
    const [plans] = await db.query(
      `SELECT id, age_group, diet_type, breakfast, lunch, evening_snack, dinner,
              ingredients, nutrition_info, preparation_instructions, is_published, created_at
       FROM meal_plans
       ORDER BY created_at DESC, id DESC`
    );
    return res.json({ success: true, data: plans });
  } catch (error) {
    console.error('Loading meal plan drafts failed:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to load meal plans' });
  }
});

router.patch('/:id/publication', requireRole('admin'), async (req, res) => {
  const planId = Number(req.params.id);
  const { published } = req.body || {};
  if (!Number.isInteger(planId) || planId <= 0 || typeof published !== 'boolean') {
    return res.status(400).json({ success: false, message: 'A valid meal plan and publication status are required' });
  }

  let connection;
  let transactionStarted = false;
  try {
    connection = await db.getConnection();
    await connection.beginTransaction();
    transactionStarted = true;

    const [plans] = await connection.query(
      'SELECT id, age_group, diet_type FROM meal_plans WHERE id = ? FOR UPDATE',
      [planId]
    );
    if (plans.length === 0) {
      await connection.rollback();
      transactionStarted = false;
      return res.status(404).json({ success: false, message: 'Meal plan not found' });
    }

    const plan = plans[0];
    await connection.query(
      'UPDATE meal_plans SET is_published = ? WHERE id = ?',
      [published ? 1 : 0, planId]
    );

    if (published) {
      await connection.query(
        `INSERT IGNORE INTO parent_notifications
          (user_id, child_id, meal_plan_id, type, title, message, source_key)
         SELECT c.user_id, c.id, ?, 'meal_plan', 'New meal plan', ?, CONCAT('meal-plan:', ?, ':', c.id)
         FROM children c
         JOIN users u ON u.id = c.user_id
         WHERE u.role = 'parent'
           AND c.food_preference = ?
           AND (
             (? = '0-2 Years' AND TIMESTAMPDIFF(YEAR, c.date_of_birth, CURRENT_DATE()) BETWEEN 0 AND 2)
             OR (? = '3-5 Years' AND TIMESTAMPDIFF(YEAR, c.date_of_birth, CURRENT_DATE()) BETWEEN 3 AND 5)
             OR (? = '6+ Years' AND TIMESTAMPDIFF(YEAR, c.date_of_birth, CURRENT_DATE()) >= 6)
           )`,
        [
          planId,
          `A new meal plan for ${plan.age_group} has been published.`,
          planId,
          plan.diet_type,
          plan.age_group,
          plan.age_group,
          plan.age_group
        ]
      );
    } else {
      await connection.query(
        'DELETE FROM parent_notifications WHERE meal_plan_id = ?',
        [planId]
      );
    }

    await connection.commit();
    transactionStarted = false;
    return res.json({
      success: true,
      data: { id: planId, is_published: published },
      message: published ? 'Meal plan published' : 'Meal plan moved to drafts'
    });
  } catch (error) {
    if (connection && transactionStarted) {
      try {
        await connection.rollback();
      } catch (rollbackError) {
        console.error('Rolling back meal plan publication failed:', rollbackError.message);
      }
    }
    console.error('Updating meal plan publication failed:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to update meal plan publication' });
  } finally {
    if (connection) connection.release();
  }
});

router.post('/generate', async (req, res) => {
  const { ageGroup, dietType } = req.body || {};
  if (!AGE_GROUPS.has(ageGroup) || !DIET_TYPES.has(dietType)) {
    return res.status(400).json({ success: false, message: 'A valid age group and diet type are required' });
  }
  if (!process.env.GEMINI_API_KEY) {
    return res.status(503).json({ success: false, message: 'Gemini is not configured. Add GEMINI_API_KEY to the API environment.' });
  }

  let mealPlan;
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    const interaction = await ai.interactions.create({
      model: process.env.GEMINI_MODEL || 'gemini-4-hydrogen',
      system_instruction: [
        'Create practical, culturally familiar meal ideas for children in Karnataka, India.',
        'Return general food ideas only, not medical advice or nutrient/calorie estimates.',
        'Respect the requested vegetarian status. Never claim that a meal is allergen-free.',
        'Avoid choking hazards; for children under 2, use age-appropriate soft textures and never recommend honey under 12 months.'
      ].join(' '),
      input: `Suggest one breakfast, one lunch, and one evening snack for age group ${ageGroup} and diet type ${dietType}. Use affordable, locally available ingredients. Return concise dish names.`,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: MEAL_PLAN_SCHEMA
      }
    });

    mealPlan = JSON.parse(interaction.output_text || '');
    for (const key of ['breakfast', 'lunch', 'evening_snack']) {
      if (typeof mealPlan[key] !== 'string' || !mealPlan[key].trim() || mealPlan[key].length > 200) {
        throw new Error('Gemini returned an invalid meal plan');
      }
      mealPlan[key] = mealPlan[key].trim();
    }
  } catch (error) {
    console.error('Gemini meal plan generation failed:', error.message);
    return res.status(502).json({ success: false, message: 'Gemini could not generate a meal plan. Please try again.' });
  }

  let connection;
  let transactionStarted = false;
  try {
    connection = await db.getConnection();
    await connection.beginTransaction();
    transactionStarted = true;
    const [result] = await connection.query(
      `INSERT INTO meal_plans
        (age_group, diet_type, breakfast, lunch, evening_snack, is_published)
       VALUES (?, ?, ?, ?, ?, 0)`,
      [ageGroup, dietType, mealPlan.breakfast, mealPlan.lunch, mealPlan.evening_snack]
    );
    await connection.commit();
    transactionStarted = false;
    mealPlan.id = result.insertId;
    mealPlan.is_published = false;
  } catch (error) {
    if (connection && transactionStarted) {
      try {
        await connection.rollback();
      } catch (rollbackError) {
        console.error('Rolling back generated meal plan failed:', rollbackError.message);
      }
    }
    console.error('Saving generated meal plan failed:', error.message);
    return res.status(500).json({ success: false, message: 'Generated meal plan could not be saved.' });
  } finally {
    if (connection) connection.release();
  }

  mealPlan.safety_note = ageGroup === '0-2 Years'
    ? 'General ideas only. This plan is not suitable for infants under 6 months; confirm age suitability and allergies with a pediatric professional.'
    : 'General meal ideas only. Check ingredients for allergies and confirm individual dietary needs with a qualified professional.';
  return res.json({ success: true, data: mealPlan });
});

module.exports = router;