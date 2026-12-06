const jwt = require('jsonwebtoken');

function authenticate(req, res, next) {
    const authorization = req.get('authorization');
    const [scheme, token] = authorization ? authorization.split(' ') : [];

    if (scheme !== 'Bearer' || !token) {
        return res.status(401).json({ success: false, message: 'Authentication required' });
    }

    try {
        const payload = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
        if (!payload || typeof payload === 'string' || !Number.isInteger(payload.userId)) {
            return res.status(401).json({ success: false, message: 'Invalid authentication token' });
        }

        req.user = { id: payload.userId };
        return next();
    } catch {
        return res.status(401).json({ success: false, message: 'Invalid or expired authentication token' });
    }
}

module.exports = authenticate;