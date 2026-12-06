const express = require('express');
const router = express.Router();
const db = require('../config/db');

router.get('/summary', async (req, res) => {
    try {
        const [childrenResult] = await db.query('SELECT COUNT(*) AS total FROM children WHERE user_id = ?', [req.user.id]);
        const totalChildren = childrenResult[0].total;

        const [mealPlansResult] = await db.query('SELECT COUNT(*) AS total FROM meal_plans WHERE MONTH(created_at) = MONTH(CURRENT_DATE()) AND YEAR(created_at) = YEAR(CURRENT_DATE())');
        const mealPlansThisMonth = mealPlansResult[0].total;

        const [foodPrefs] = await db.query(
            'SELECT food_preference AS _id, COUNT(*) AS count FROM children WHERE user_id = ? GROUP BY food_preference',
            [req.user.id]
        );

        const [recentRecords] = await db.query(`
            SELECT nr.*, c.name as child_name 
            FROM nutrition_records nr 
            JOIN children c ON nr.child_id = c.id 
            WHERE c.user_id = ?
            ORDER BY nr.date_recorded DESC LIMIT 50
        `, [req.user.id]);
            
        const alerts = {
            lowWeight: recentRecords.filter(r => r.growth_status === 'Underweight' || r.growth_status === 'Severe Malnutrition').length,
            healthy: recentRecords.filter(r => r.growth_status === 'Healthy').length
        };

        res.json({
            success: true,
            data: { kpis: { totalChildren, mealPlansThisMonth }, foodPreferences: foodPrefs, alerts: alerts }
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

module.exports = router;