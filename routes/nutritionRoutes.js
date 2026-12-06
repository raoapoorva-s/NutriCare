const express = require('express');
const router = express.Router();
const db = require('../config/db');

// Get all nutrition records with child names
router.get('/', async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT nr.*, c.name AS child_name, c.gender, c.region 
            FROM nutrition_records nr 
            JOIN children c ON nr.child_id = c.id 
            WHERE c.user_id = ?
            ORDER BY nr.date_recorded DESC
        `, [req.user.id]);
        res.json({ success: true, data: rows });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// Add a new nutrition record (auto-calculates BMI & status)
router.post('/', async (req, res) => {
    const { child_id, weight, height } = req.body;
    const w = parseFloat(weight);
    const h = parseFloat(height);
    const childId = Number(child_id);
    if (!Number.isInteger(childId) || childId <= 0 || !Number.isFinite(w) || w <= 0 || !Number.isFinite(h) || h <= 0) {
        return res.status(400).json({ success: false, message: 'A valid child, weight, and height are required' });
    }

    try {
        const [children] = await db.query(
            'SELECT id FROM children WHERE id = ? AND user_id = ?',
            [childId, req.user.id]
        );
        if (children.length === 0) {
            return res.status(404).json({ success: false, message: 'Child not found' });
        }
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
        return;
    }

    const heightInMeters = h / 100;
    const bmi = parseFloat((w / (heightInMeters * heightInMeters)).toFixed(2));

    let growth_status = 'Healthy';
    if (bmi < 13.5) growth_status = 'Severe Malnutrition';
    else if (bmi < 14.5) growth_status = 'Underweight';
    else if (bmi > 18.5) growth_status = 'Overweight';

    try {
        const [result] = await db.query(
            'INSERT INTO nutrition_records (child_id, weight, height, bmi, growth_status) VALUES (?, ?, ?, ?, ?)',
            [childId, w, h, bmi, growth_status]
        );
        res.status(201).json({ success: true, id: result.insertId, bmi, growth_status });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

module.exports = router;