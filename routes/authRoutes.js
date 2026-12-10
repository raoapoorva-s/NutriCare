const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/db');
const authenticate = require('../middleware/authenticate');

const router = express.Router();

function createToken(userId) {
    return jwt.sign({ userId }, process.env.JWT_SECRET, {
        algorithm: 'HS256',
        expiresIn: '1h'
    });
}

function publicUser(user) {
    return { id: user.id, name: user.name, email: user.email, role: user.role };
}

router.post('/register', async (req, res) => {
    const body = req.body || {};
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';

    if (!name || name.length > 100) {
        return res.status(400).json({ success: false, message: 'Name is required and must be 100 characters or fewer' });
    }
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return res.status(400).json({ success: false, message: 'A valid email address is required' });
    }
    if (Buffer.byteLength(password, 'utf8') < 8 || Buffer.byteLength(password, 'utf8') > 72) {
        return res.status(400).json({ success: false, message: 'Password must be between 8 and 72 bytes' });
    }

    try {
        const passwordHash = await bcrypt.hash(password, 12);
        const [result] = await db.query(
            'INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)',
            [name, email, passwordHash, 'parent']
        );
        const user = { id: result.insertId, name, email, role: 'parent' };
        return res.status(201).json({ success: true, token: createToken(user.id), user });
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({ success: false, message: 'An account with this email already exists' });
        }
        console.error('Registration failed:', error.message);
        return res.status(500).json({ success: false, message: 'Unable to create account' });
    }
});

router.post('/login', async (req, res) => {
    const body = req.body || {};
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';

    if (!email || !password) {
        return res.status(400).json({ success: false, message: 'Email and password are required' });
    }

    try {
        const [users] = await db.query(
            'SELECT id, name, email, password_hash, role FROM users WHERE email = ? LIMIT 1',
            [email]
        );
        if (!users.length || !(await bcrypt.compare(password, users[0].password_hash))) {
            return res.status(401).json({ success: false, message: 'Invalid email or password' });
        }

        const user = publicUser(users[0]);
        return res.json({ success: true, token: createToken(user.id), user });
    } catch (error) {
        console.error('Login failed:', error.message);
        return res.status(500).json({ success: false, message: 'Unable to sign in' });
    }
});

router.get('/me', authenticate, async (req, res) => {
    try {
        const [users] = await db.query(
            'SELECT id, name, email, role FROM users WHERE id = ? LIMIT 1',
            [req.user.id]
        );
        if (!users.length) {
            return res.status(401).json({ success: false, message: 'Account no longer exists' });
        }
        return res.json({ success: true, user: publicUser(users[0]) });
    } catch (error) {
        console.error('Loading account failed:', error.message);
        return res.status(500).json({ success: false, message: 'Unable to load account' });
    }
});

module.exports = router;