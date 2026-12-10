const db = require('../config/db');

function requireRole(role) {
    const allowedRoles = new Set(Array.isArray(role) ? role : [role]);
    return async (req, res, next) => {
        try {
            const [users] = await db.query(
                'SELECT role FROM users WHERE id = ? LIMIT 1',
                [req.user.id]
            );
            if (users.length === 0) {
                return res.status(401).json({ success: false, message: 'Account no longer exists' });
            }
            if (!allowedRoles.has(users[0].role)) {
                return res.status(403).json({ success: false, message: 'You are not authorized to access this resource' });
            }
            req.user.role = users[0].role;
            return next();
        } catch (error) {
            console.error('Role verification failed:', error.message);
            return res.status(500).json({ success: false, message: 'Unable to verify account permissions' });
        }
    };
}

module.exports = requireRole;
