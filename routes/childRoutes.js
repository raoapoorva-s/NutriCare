const express = require('express');
const router = express.Router();
const db = require('../config/db');

const sampleChildren = [
    ['Aarav Rao', '2022-02-14', 'Male', 'Vegetarian', 'Bangalore'],
    ['Diya Shetty', '2021-06-20', 'Female', 'Non-Vegetarian', 'Karkala'],
    ['Rohan Gowda', '2020-11-10', 'Male', 'Vegetarian', 'Bangalore'],
    ['Ananya Bhat', '2019-08-05', 'Female', 'Vegetarian', 'Karkala'],
    ['Karthik Nair', '2023-01-25', 'Male', 'Vegetarian', 'Mysuru'],
    ['Meera Kulkarni', '2022-09-12', 'Female', 'Vegetarian', 'Bangalore'],
    ['Ishaan Hegde', '2021-03-08', 'Male', 'Non-Vegetarian', 'Udupi'],
    ['Saanvi Rao', '2020-12-17', 'Female', 'Vegetarian', 'Mysuru'],
    ['Vihaan Shetty', '2019-05-22', 'Male', 'Vegetarian', 'Bangalore'],
    ['Aadhya Pai', '2023-07-14', 'Female', 'Vegetarian', 'Karkala'],
    ['Arjun Kumar', '2022-10-03', 'Male', 'Non-Vegetarian', 'Udupi'],
    ['Kavya Reddy', '2021-01-29', 'Female', 'Vegetarian', 'Mysuru'],
    ['Reyansh Bhat', '2020-04-11', 'Male', 'Vegetarian', 'Bangalore'],
    ['Nisha Gowda', '2019-11-26', 'Female', 'Vegetarian', 'Karkala'],
    ['Advik Nair', '2023-03-19', 'Male', 'Non-Vegetarian', 'Udupi'],
    ['Tara Kulkarni', '2022-07-07', 'Female', 'Vegetarian', 'Mysuru'],
    ['Kabir Hegde', '2021-09-15', 'Male', 'Vegetarian', 'Bangalore'],
    ['Myra Pai', '2020-02-28', 'Female', 'Vegetarian', 'Karkala'],
    ['Dev Shetty', '2019-06-13', 'Male', 'Non-Vegetarian', 'Udupi'],
    ['Ira Rao', '2023-11-01', 'Female', 'Vegetarian', 'Mysuru']
];

async function seedSampleChildren(userId) {
    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();

        const [users] = await connection.query(
            'SELECT id FROM users WHERE id = ? FOR UPDATE',
            [userId]
        );
        if (users.length === 0) {
            await connection.rollback();
            return false;
        }

        const [seeds] = await connection.query(
            'SELECT user_id FROM child_sample_seeds WHERE user_id = ?',
            [userId]
        );
        if (seeds.length === 0) {
            const [counts] = await connection.query(
                'SELECT COUNT(*) AS count FROM children WHERE user_id = ?',
                [userId]
            );
            const needed = Math.max(0, 20 - Number(counts[0].count));
            const childrenToInsert = sampleChildren.slice(0, needed);

            if (childrenToInsert.length > 0) {
                const values = childrenToInsert.map(() => '(?, ?, ?, ?, ?, ?)').join(', ');
                await connection.query(
                    `INSERT INTO children (user_id, name, date_of_birth, gender, food_preference, region) VALUES ${values}`,
                    childrenToInsert.flatMap(child => [userId, ...child])
                );
            }

            await connection.query(
                'INSERT INTO child_sample_seeds (user_id) VALUES (?)',
                [userId]
            );
        }

        await connection.commit();
        return true;
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
}

// Get all children
router.get('/', async (req, res) => {
    try {
        const userExists = await seedSampleChildren(req.user.id);
        if (!userExists) {
            return res.status(401).json({ success: false, message: 'Account no longer exists' });
        }

        const [rows] = await db.query(
            'SELECT id, name, date_of_birth, gender, food_preference, region, created_at FROM children WHERE user_id = ? ORDER BY created_at DESC',
            [req.user.id]
        );
        res.json({ success: true, data: rows });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// Add a new child
router.post('/', async (req, res) => {
    const { name, date_of_birth, gender, food_preference, region } = req.body;
    try {
        const [result] = await db.query(
            'INSERT INTO children (user_id, name, date_of_birth, gender, food_preference, region) VALUES (?, ?, ?, ?, ?, ?)',
            [req.user.id, name, date_of_birth, gender, food_preference || 'Vegetarian', region || 'Bangalore']
        );
        res.status(201).json({ success: true, id: result.insertId, message: 'Child registered successfully' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// Delete a child
router.delete('/:id', async (req, res) => {
    try {
        const [result] = await db.query(
            'DELETE FROM children WHERE id = ? AND user_id = ?',
            [req.params.id, req.user.id]
        );
        if (result.affectedRows === 0) {
            return res.status(404).json({ success: false, message: 'Child not found' });
        }
        res.json({ success: true, message: 'Child removed' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

module.exports = router;