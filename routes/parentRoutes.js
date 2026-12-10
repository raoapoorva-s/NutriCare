const express = require('express');
const db = require('../config/db');

const router = express.Router();
const MEAL_TYPES = new Set(['breakfast', 'lunch', 'evening_snack', 'dinner']);
const LANGUAGE_CODES = new Set(['en', 'kn', 'hi']);

function isValidDate(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(`${value}T00:00:00Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function getAgeGroup(dateOfBirth) {
    const dateText = dateOfBirth instanceof Date
        ? dateOfBirth.toISOString().slice(0, 10)
        : String(dateOfBirth).slice(0, 10);
    const dob = new Date(`${dateText}T00:00:00Z`);
    const today = new Date();
    let age = today.getUTCFullYear() - dob.getUTCFullYear();
    const monthDifference = today.getUTCMonth() - dob.getUTCMonth();
    if (monthDifference < 0 || (monthDifference === 0 && today.getUTCDate() < dob.getUTCDate())) age -= 1;
    if (age <= 2) return '0-2 Years';
    if (age <= 5) return '3-5 Years';
    return '6+ Years';
}

function getNextMeasurementDate(recordedAt) {
    if (!recordedAt) return null;
    const dateText = recordedAt instanceof Date
        ? recordedAt.toISOString().slice(0, 10)
        : String(recordedAt).slice(0, 10);
    const date = new Date(`${dateText}T00:00:00Z`);
    if (Number.isNaN(date.getTime())) return null;
    date.setUTCDate(date.getUTCDate() + 30);
    return date.toISOString().slice(0, 10);
}

function getTodayInKarnataka() {
    const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: 'Asia/Kolkata',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
    }).formatToParts(new Date());
    const values = Object.fromEntries(parts.map(part => [part.type, part.value]));
    return `${values.year}-${values.month}-${values.day}`;
}

function parseList(value) {
    if (!value) return [];
    try {
        const parsed = JSON.parse(value);
        return Array.isArray(parsed) ? parsed : [String(parsed)];
    } catch {
        return String(value).split(/\r?\n/).map(item => item.trim()).filter(Boolean);
    }
}

async function findOwnedChild(userId, childId) {
    const [children] = await db.query(
        `SELECT c.id, c.name, c.date_of_birth, c.gender, c.food_preference, c.region,
                c.center_name, c.profile_photo_url, c.created_at,
                u.name AS guardian_name, u.email AS guardian_email, u.phone AS guardian_phone
         FROM children c
         JOIN users u ON u.id = c.user_id
         WHERE c.id = ? AND c.user_id = ?
         LIMIT 1`,
        [childId, userId]
    );
    return children[0] || null;
}

async function getChildRecords(childId) {
    const [records] = await db.query(
        `SELECT id, weight, height, date_recorded
         FROM nutrition_records
         WHERE child_id = ?
         ORDER BY date_recorded DESC, id DESC`,
        [childId]
    );
    return records;
}

function childProfile(child) {
    return {
        id: child.id,
        name: child.name,
        date_of_birth: child.date_of_birth,
        gender: child.gender,
        food_preference: child.food_preference,
        region: child.region,
        center_name: child.center_name,
        profile_photo_url: child.profile_photo_url,
        guardian: {
            name: child.guardian_name,
            email: child.guardian_email,
            phone: child.guardian_phone
        }
    };
}

router.get('/profile', async (req, res) => {
    try {
        const [users] = await db.query(
            'SELECT id, name, email, phone FROM users WHERE id = ? LIMIT 1',
            [req.user.id]
        );
        if (users.length === 0) {
            return res.status(401).json({ success: false, message: 'Account no longer exists' });
        }
        const [children] = await db.query(
            `SELECT c.id, c.name, c.date_of_birth, c.gender, c.food_preference, c.region,
                    c.center_name, c.profile_photo_url, c.created_at,
                    u.name AS guardian_name, u.email AS guardian_email, u.phone AS guardian_phone
             FROM children c
             JOIN users u ON u.id = c.user_id
             WHERE c.user_id = ?
             ORDER BY c.created_at DESC`,
            [req.user.id]
        );
        return res.json({
            success: true,
            data: {
                parent: users[0],
                children: children.map(childProfile)
            }
        });
    } catch (error) {
        console.error('Loading parent profile failed:', error.message);
        return res.status(500).json({ success: false, message: 'Unable to load parent profile' });
    }
});

router.get('/dashboard', async (req, res) => {
    try {
        const [children] = await db.query(
            `SELECT id, name, date_of_birth, gender, food_preference, region, center_name,
                    profile_photo_url
             FROM children
             WHERE user_id = ?
             ORDER BY created_at DESC`,
            [req.user.id]
        );
        const childSummaries = [];
        for (const child of children) {
            const records = await getChildRecords(child.id);
            const latest = records[0] || null;
            childSummaries.push({
                ...child,
                latest_measurement: latest,
                next_measurement_date: getNextMeasurementDate(latest?.date_recorded)
            });
        }
        return res.json({ success: true, data: { children: childSummaries } });
    } catch (error) {
        console.error('Loading parent dashboard failed:', error.message);
        return res.status(500).json({ success: false, message: 'Unable to load your child’s dashboard' });
    }
});

router.get('/children', async (req, res) => {
    try {
        const [children] = await db.query(
            `SELECT c.id, c.name, c.date_of_birth, c.gender, c.food_preference, c.region,
                    c.center_name, c.profile_photo_url,
                    u.name AS guardian_name, u.email AS guardian_email, u.phone AS guardian_phone
             FROM children c
             JOIN users u ON u.id = c.user_id
             WHERE c.user_id = ?
             ORDER BY c.created_at DESC`,
            [req.user.id]
        );
        return res.json({ success: true, data: children.map(childProfile) });
    } catch (error) {
        console.error('Loading parent children failed:', error.message);
        return res.status(500).json({ success: false, message: 'Unable to load your child’s profile' });
    }
});

router.get('/children/:id/growth', async (req, res) => {
    const childId = Number(req.params.id);
    if (!Number.isInteger(childId) || childId <= 0) {
        return res.status(400).json({ success: false, message: 'A valid child is required' });
    }
    try {
        const child = await findOwnedChild(req.user.id, childId);
        if (!child) {
            return res.status(404).json({ success: false, message: 'Child not found' });
        }
        const records = await getChildRecords(child.id);
        return res.json({
            success: true,
            data: {
                child: childProfile(child),
                records,
                latest: records[0] || null,
                next_measurement_date: getNextMeasurementDate(records[0]?.date_recorded),
                reference: {
                    age_group: getAgeGroup(child.date_of_birth),
                    source: 'WHO Child Growth Standards',
                    url: 'https://www.who.int/tools/child-growth-standards/standards',
                    note: 'Reference information only; measurements are not a diagnosis. Ask your Anganwadi worker or healthcare professional about individual growth concerns.'
                }
            }
        });
    } catch (error) {
        console.error('Loading parent growth history failed:', error.message);
        return res.status(500).json({ success: false, message: 'Unable to load growth history' });
    }
});

router.get('/meal-plans', async (req, res) => {
    const childId = Number(req.query.childId);
    if (!Number.isInteger(childId) || childId <= 0) {
        return res.status(400).json({ success: false, message: 'Select a child to view meal plans' });
    }
    const { from, to } = req.query;
    if ((from && !isValidDate(from)) || (to && !isValidDate(to)) || (from && to && from > to)) {
        return res.status(400).json({ success: false, message: 'A valid date range is required' });
    }
    try {
        const child = await findOwnedChild(req.user.id, childId);
        if (!child) {
            return res.status(404).json({ success: false, message: 'Child not found' });
        }
        if (child.food_preference === 'Allergic') {
            return res.json({ success: true, data: [], message: 'Ask your Anganwadi worker to confirm a suitable plan for your child.' });
        }
        const filters = ['age_group = ?', 'diet_type = ?'];
        const values = [getAgeGroup(child.date_of_birth), child.food_preference];
        if (from) {
            filters.push('DATE(created_at) >= ?');
            values.push(from);
        }
        if (to) {
            filters.push('DATE(created_at) <= ?');
            values.push(to);
        }
        const [plans] = await db.query(
            `SELECT id, age_group, diet_type, breakfast, lunch, evening_snack, dinner,
                    ingredients, nutrition_info, preparation_instructions, created_at
             FROM meal_plans
             WHERE is_published = 1 AND ${filters.join(' AND ')}
             ORDER BY created_at DESC, id DESC`,
            values
        );
        return res.json({
            success: true,
            data: plans.map(plan => ({
                ...plan,
                ingredients: parseList(plan.ingredients),
                nutrition_info: plan.nutrition_info || null,
                preparation_instructions: plan.preparation_instructions || null,
                meals: [
                    { type: 'breakfast', name: plan.breakfast },
                    { type: 'lunch', name: plan.lunch },
                    { type: 'evening_snack', name: plan.evening_snack },
                    ...(plan.dinner ? [{ type: 'dinner', name: plan.dinner }] : [])
                ]
            }))
        });
    } catch (error) {
        console.error('Loading parent meal plans failed:', error.message);
        return res.status(500).json({ success: false, message: 'Unable to load meal plans' });
    }
});

router.get('/meal-completions', async (req, res) => {
    try {
        const [rows] = await db.query(
            `SELECT mc.id, mc.child_id, mc.meal_plan_id, mc.meal_type, mc.meal_date, mc.completed_at,
                    c.name AS child_name
             FROM meal_completions mc
             JOIN children c ON c.id = mc.child_id
             WHERE mc.user_id = ? AND c.user_id = ?
             ORDER BY mc.meal_date DESC, mc.completed_at DESC`,
            [req.user.id, req.user.id]
        );
        return res.json({ success: true, data: rows });
    } catch (error) {
        console.error('Loading meal completion history failed:', error.message);
        return res.status(500).json({ success: false, message: 'Unable to load meal completion history' });
    }
});

router.post('/meal-completions', async (req, res) => {
    const { child_id: rawChildId, meal_plan_id: rawPlanId, meal_type: mealType, meal_date: mealDate } = req.body || {};
    const childId = Number(rawChildId);
    const planId = Number(rawPlanId);
    if (!Number.isInteger(childId) || childId <= 0 || !Number.isInteger(planId) || planId <= 0 ||
        !MEAL_TYPES.has(mealType) || !isValidDate(mealDate) || mealDate > getTodayInKarnataka()) {
        return res.status(400).json({ success: false, message: 'A valid child, meal plan, meal, and date are required' });
    }
    try {
        const child = await findOwnedChild(req.user.id, childId);
        if (!child) {
            return res.status(404).json({ success: false, message: 'Child not found' });
        }
        const [plans] = await db.query(
            'SELECT id FROM meal_plans WHERE id = ? AND age_group = ? AND diet_type = ? AND is_published = 1 LIMIT 1',
            [planId, getAgeGroup(child.date_of_birth), child.food_preference]
        );
        if (plans.length === 0) {
            return res.status(404).json({ success: false, message: 'Meal plan not found for this child' });
        }
        const mealColumns = {
            breakfast: 'breakfast',
            lunch: 'lunch',
            evening_snack: 'evening_snack',
            dinner: 'dinner'
        };
        const [mealRows] = await db.query(
            `SELECT ${mealColumns[mealType]} AS meal_name FROM meal_plans WHERE id = ? LIMIT 1`,
            [planId]
        );
        if (!mealRows[0]?.meal_name) {
            return res.status(400).json({ success: false, message: 'This meal is not included in the selected plan' });
        }
        await db.query(
            `INSERT INTO meal_completions (user_id, child_id, meal_plan_id, meal_type, meal_date)
             VALUES (?, ?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE completed_at = CURRENT_TIMESTAMP`,
            [req.user.id, childId, planId, mealType, mealDate]
        );
        return res.status(201).json({ success: true, message: 'Meal marked as completed' });
    } catch (error) {
        console.error('Saving meal completion failed:', error.message);
        return res.status(500).json({ success: false, message: 'Unable to save meal completion' });
    }
});

router.get('/recipes', async (req, res) => {
    const language = req.query.language || 'en';
    if (!LANGUAGE_CODES.has(language)) {
        return res.status(400).json({ success: false, message: 'A supported language is required' });
    }
    try {
        const [rows] = await db.query(
            `SELECT id, translation_key, name, photo_url, category, ingredients, preparation_steps,
                    preparation_time_minutes, nutritional_benefits, suitable_age_group, language
             FROM recipes
             WHERE published_at IS NOT NULL
               AND (
                 language = ?
                 OR (language = 'en' AND (
                   ? = 'en' OR translation_key IS NULL OR NOT EXISTS (
                     SELECT 1 FROM recipes translated
                     WHERE translated.translation_key = recipes.translation_key
                       AND translated.language = ?
                       AND translated.published_at IS NOT NULL
                   )
                 ))
               )
             ORDER BY (language = ?) DESC, name`,
            [language, language, language, language]
        );
        return res.json({
            success: true,
            data: rows.map(recipe => ({
                ...recipe,
                ingredients: parseList(recipe.ingredients),
                preparation_steps: parseList(recipe.preparation_steps)
            }))
        });
    } catch (error) {
        console.error('Loading parent recipes failed:', error.message);
        return res.status(500).json({ success: false, message: 'Unable to load recipes' });
    }
});

router.get('/awareness', async (req, res) => {
    const language = req.query.language || 'en';
    if (!LANGUAGE_CODES.has(language)) {
        return res.status(400).json({ success: false, message: 'A supported language is required' });
    }
    try {
        const [rows] = await db.query(
            `SELECT id, translation_key, title, category, content, image_url, language, published_at
             FROM awareness_articles
             WHERE published_at IS NOT NULL
               AND (
                 language = ?
                 OR (language = 'en' AND (
                   ? = 'en' OR translation_key IS NULL OR NOT EXISTS (
                     SELECT 1 FROM awareness_articles translated
                     WHERE translated.translation_key = awareness_articles.translation_key
                       AND translated.language = ?
                       AND translated.published_at IS NOT NULL
                   )
                 ))
               )
             ORDER BY (language = ?) DESC, published_at DESC`,
            [language, language, language, language]
        );
        return res.json({ success: true, data: rows });
    } catch (error) {
        console.error('Loading awareness content failed:', error.message);
        return res.status(500).json({ success: false, message: 'Unable to load awareness content' });
    }
});

router.get('/notifications', async (req, res) => {
    try {
        await db.query(
            `INSERT INTO parent_notifications
                (user_id, announcement_id, type, title, message, source_key)
             SELECT ?, a.id, 'announcement', a.title, a.message,
                    CONCAT('announcement:', a.id, ':', ?)
             FROM announcements a
             WHERE a.published_at IS NOT NULL
               AND (
                    a.audience = 'all_parents'
                    OR (a.audience = 'parent' AND a.target_user_id = ?)
                    OR (a.audience = 'center' AND EXISTS (
                        SELECT 1 FROM children c
                        WHERE c.user_id = ? AND c.center_name = a.target_center_name
                    ))
               )
             ON DUPLICATE KEY UPDATE
                title = VALUES(title),
                message = VALUES(message),
                announcement_id = VALUES(announcement_id)`,
            [req.user.id, req.user.id, req.user.id, req.user.id]
        );
        await db.query(
            `INSERT IGNORE INTO parent_notifications
                (user_id, child_id, type, title, message, source_key)
             SELECT c.user_id, c.id, 'growth_measurement_reminder',
                    'Growth measurement reminder',
                    'A growth measurement is due or coming up for your child.',
                    CONCAT('growth-reminder:', c.id, ':', latest.id)
             FROM children c
             INNER JOIN nutrition_records latest ON latest.id = (
                SELECT nr.id FROM nutrition_records nr
                WHERE nr.child_id = c.id
                ORDER BY nr.date_recorded DESC, nr.id DESC
                LIMIT 1
             )
             WHERE c.user_id = ?
               AND DATE_ADD(DATE(latest.date_recorded), INTERVAL 30 DAY)
                   <= DATE_ADD(CURRENT_DATE(), INTERVAL 7 DAY)`,
            [req.user.id]
        );
        const [rows] = await db.query(
            `SELECT n.id, n.child_id, n.type, n.title, n.message, n.read_at, n.created_at
             FROM parent_notifications n
             WHERE n.user_id = ?
               AND (n.child_id IS NULL OR EXISTS (
                    SELECT 1 FROM children c WHERE c.id = n.child_id AND c.user_id = n.user_id
               ))
               AND (n.meal_plan_id IS NULL OR EXISTS (
                    SELECT 1 FROM meal_plans mp
                    WHERE mp.id = n.meal_plan_id AND mp.is_published = 1
               ))
               AND (n.announcement_id IS NULL OR EXISTS (
                    SELECT 1 FROM announcements a
                    WHERE a.id = n.announcement_id
                      AND a.published_at IS NOT NULL
                      AND (
                           a.audience = 'all_parents'
                           OR (a.audience = 'parent' AND a.target_user_id = n.user_id)
                           OR (a.audience = 'center' AND EXISTS (
                               SELECT 1 FROM children c
                               WHERE c.user_id = n.user_id AND c.center_name = a.target_center_name
                           ))
                      )
               ))
             ORDER BY n.created_at DESC, n.id DESC`,
            [req.user.id]
        );
        return res.json({ success: true, data: rows });
    } catch (error) {
        console.error('Loading parent notifications failed:', error.message);
        return res.status(500).json({ success: false, message: 'Unable to load notifications' });
    }
});

router.patch('/notifications/:id/read', async (req, res) => {
    const notificationId = Number(req.params.id);
    if (!Number.isInteger(notificationId) || notificationId <= 0) {
        return res.status(400).json({ success: false, message: 'A valid notification is required' });
    }
    try {
        const [result] = await db.query(
            `UPDATE parent_notifications
             SET read_at = COALESCE(read_at, CURRENT_TIMESTAMP)
             WHERE id = ? AND user_id = ?
               AND (child_id IS NULL OR EXISTS (
                    SELECT 1 FROM children c
                    WHERE c.id = parent_notifications.child_id AND c.user_id = parent_notifications.user_id
               ))`,
            [notificationId, req.user.id]
        );
        if (result.affectedRows === 0) {
            const [existing] = await db.query(
                'SELECT id FROM parent_notifications WHERE id = ? AND user_id = ? AND read_at IS NOT NULL LIMIT 1',
                [notificationId, req.user.id]
            );
            if (existing.length === 0) {
                return res.status(404).json({ success: false, message: 'Notification not found' });
            }
        }
        return res.json({ success: true, message: 'Notification marked as read' });
    } catch (error) {
        console.error('Updating notification failed:', error.message);
        return res.status(500).json({ success: false, message: 'Unable to update notification' });
    }
});

router.get('/progress', async (req, res) => {
    try {
        const [children] = await db.query(
            `SELECT id, name, date_of_birth, gender, food_preference, region, center_name
             FROM children WHERE user_id = ? ORDER BY created_at DESC`,
            [req.user.id]
        );
        const progress = [];
        for (const child of children) {
            const records = await getChildRecords(child.id);
            const [completions] = await db.query(
                `SELECT meal_type, meal_date, completed_at, meal_plan_id
                 FROM meal_completions
                 WHERE user_id = ? AND child_id = ?
                 ORDER BY meal_date DESC, completed_at DESC`,
                [req.user.id, child.id]
            );
            progress.push({
                child,
                records,
                meal_completions: completions,
                next_measurement_date: getNextMeasurementDate(records[0]?.date_recorded)
            });
        }
        return res.json({ success: true, data: progress });
    } catch (error) {
        console.error('Loading parent progress failed:', error.message);
        return res.status(500).json({ success: false, message: 'Unable to load child progress' });
    }
});

module.exports = router;
