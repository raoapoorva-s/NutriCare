const express = require('express');
const router = express.Router();
const db = require('../config/db');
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

  try {
    await db.query(
      'INSERT INTO meal_plans (age_group, diet_type, breakfast, lunch, evening_snack) VALUES (?, ?, ?, ?, ?)',
      [ageGroup, dietType, mealPlan.breakfast, mealPlan.lunch, mealPlan.evening_snack]
    );
  } catch (error) {
    console.error('Saving generated meal plan failed:', error.message);
    return res.status(500).json({ success: false, message: 'Generated meal plan could not be saved.' });
  }

  mealPlan.safety_note = ageGroup === '0-2 Years'
    ? 'General ideas only. This plan is not suitable for infants under 6 months; confirm age suitability and allergies with a pediatric professional.'
    : 'General meal ideas only. Check ingredients for allergies and confirm individual dietary needs with a qualified professional.';
  return res.json({ success: true, data: mealPlan });
});

module.exports = router;