const express = require('express');
const db = require('../config/db');

const router = express.Router();
const LANGUAGES = new Set(['en', 'kn', 'hi']);
const AUDIENCES = new Set(['all_parents', 'parent', 'center']);
const RESOURCE_TYPES = new Set(['recipes', 'awareness', 'announcements']);

function isNonEmptyString(value, maxLength) {
    return typeof value === 'string' && value.trim().length > 0 && value.trim().length <= maxLength;
}

function optionalText(value, maxLength, fieldName) {
    if (value === undefined || value === null || value === '') return null;
    if (typeof value !== 'string' || value.trim().length > maxLength) {
        throw new Error(`${fieldName} must be ${maxLength} characters or fewer`);
    }
    return value.trim() || null;
}

function parseItems(value, fieldName, required) {
    let items;
    if (Array.isArray(value)) {
        items = value;
    } else if (typeof value === 'string') {
        items = value.split(/\r?\n/);
    } else {
        items = [];
    }
    items = items.map(item => typeof item === 'string' ? item.trim() : '').filter(Boolean);
    if ((required && items.length === 0) || items.length > 50 || items.some(item => item.length > 500)) {
        throw new Error(`${fieldName} must contain between 1 and 50 items, each no longer than 500 characters`);
    }
    return items;
}

function validImageUrl(value) {
    if (value === undefined || value === null || value === '') return null;
    if (typeof value !== 'string' || value.length > 1000) {
        throw new Error('Image URL must be 1000 characters or fewer');
    }
    let parsed;
    try {
        parsed = new URL(value);
    } catch {
        throw new Error('Enter a valid HTTP or HTTPS image URL');
    }
    if (!['http:', 'https:'].includes(parsed.protocol) || parsed.username || parsed.password) {
        throw new Error('Image URL must use HTTP or HTTPS');
    }
    return parsed.toString();
}

function publicationDate(published) {
    if (typeof published !== 'boolean') {
        throw new Error('Publication status must be provided');
    }
    return published ? new Date() : null;
}

function normalizeResource(type, body) {
    if (!RESOURCE_TYPES.has(type)) return null;
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
        throw new Error('A valid content record is required');
    }
    const publishedAt = publicationDate(body.published);

    if (type === 'recipes') {
        if (!isNonEmptyString(body.name, 200)) throw new Error('Recipe name is required and must be 200 characters or fewer');
        const language = body.language || 'en';
        if (!LANGUAGES.has(language)) throw new Error('Select a supported language');
        const time = body.preparation_time_minutes === '' || body.preparation_time_minutes === null
            ? null
            : Number(body.preparation_time_minutes);
        if (time !== null && (!Number.isInteger(time) || time < 1 || time > 1440)) {
            throw new Error('Preparation time must be between 1 and 1440 minutes');
        }
        return {
            fields: [
                body.name.trim(),
                validImageUrl(body.photo_url),
                optionalText(body.category, 100, 'Category'),
                JSON.stringify(parseItems(body.ingredients, 'Ingredients', true)),
                JSON.stringify(parseItems(body.preparation_steps, 'Preparation steps', true)),
                time,
                optionalText(body.nutritional_benefits, 2000, 'Nutritional benefits'),
                optionalText(body.suitable_age_group, 50, 'Suitable age group'),
                optionalText(body.translation_key, 190, 'Translation key'),
                language,
                publishedAt
            ]
        };
    }

    if (type === 'awareness') {
        if (!isNonEmptyString(body.title, 200)) throw new Error('Article title is required and must be 200 characters or fewer');
        if (!isNonEmptyString(body.content, 10000)) throw new Error('Article content is required and must be 10000 characters or fewer');
        const language = body.language || 'en';
        if (!LANGUAGES.has(language)) throw new Error('Select a supported language');
        return {
            fields: [
                body.title.trim(),
                optionalText(body.category, 100, 'Category'),
                body.content.trim(),
                validImageUrl(body.image_url),
                optionalText(body.translation_key, 190, 'Translation key'),
                language,
                publishedAt
            ]
        };
    }

    if (type === 'announcements') {
        if (!isNonEmptyString(body.title, 200)) throw new Error('Announcement title is required and must be 200 characters or fewer');
        if (!isNonEmptyString(body.message, 5000)) throw new Error('Announcement message is required and must be 5000 characters or fewer');
        if (!AUDIENCES.has(body.audience)) throw new Error('Select a valid announcement audience');
        const targetUserId = body.audience === 'parent' ? Number(body.target_user_id) : null;
        if (targetUserId !== null && (!Number.isInteger(targetUserId) || targetUserId <= 0)) {
            throw new Error('Select an existing parent account');
        }
        const targetCenter = body.audience === 'center'
            ? optionalText(body.target_center_name, 150, 'Centre name')
            : null;
        if (body.audience === 'center' && !targetCenter) {
            throw new Error('Select an existing Anganwadi centre');
        }
        return {
            fields: [
                body.title.trim(),
                body.message.trim(),
                body.audience,
                targetUserId,
                targetCenter,
                publishedAt
            ]
        };
    }

    return null;
}

function validId(value) {
    const id = Number(value);
    return Number.isInteger(id) && id > 0 ? id : null;
}

async function validateAnnouncementAudience(type, fields) {
    if (type !== 'announcements') return null;
    if (fields[3] !== null) {
        const [parents] = await db.query(
            `SELECT id FROM users WHERE id = ? AND role = 'parent' LIMIT 1`,
            [fields[3]]
        );
        if (parents.length === 0) return 'Select an existing parent account';
    }
    if (fields[4] !== null) {
        const [centers] = await db.query(
            'SELECT 1 FROM children WHERE center_name = ? LIMIT 1',
            [fields[4]]
        );
        if (centers.length === 0) return 'Select an existing Anganwadi centre';
    }
    return null;
}

router.get('/options', async (req, res) => {
    try {
        const [parents] = await db.query(
            `SELECT id, name, email FROM users WHERE role = 'parent' ORDER BY name, id`
        );
        const [centers] = await db.query(
            `SELECT DISTINCT center_name AS name
             FROM children
             WHERE center_name IS NOT NULL AND TRIM(center_name) <> ''
             ORDER BY center_name`
        );
        return res.json({ success: true, data: { parents, centers } });
    } catch (error) {
        console.error('Loading content audience options failed:', error.message);
        return res.status(500).json({ success: false, message: 'Unable to load audience options' });
    }
});

router.get('/:type', async (req, res) => {
    const { type } = req.params;
    const queries = {
        recipes: `SELECT id, translation_key, name, photo_url, category, ingredients, preparation_steps,
                         preparation_time_minutes, nutritional_benefits, suitable_age_group, language,
                         published_at, created_at
                  FROM recipes ORDER BY created_at DESC, id DESC`,
        awareness: `SELECT id, translation_key, title, category, content, image_url, language,
                           published_at, created_at
                    FROM awareness_articles ORDER BY created_at DESC, id DESC`,
        announcements: `SELECT a.id, a.title, a.message, a.audience, a.target_user_id,
                               a.target_center_name, a.published_at, a.created_at,
                               u.name AS target_parent_name
                        FROM announcements a
                        LEFT JOIN users u ON u.id = a.target_user_id
                        ORDER BY a.created_at DESC, a.id DESC`
    };
    if (!RESOURCE_TYPES.has(type)) return res.status(404).json({ success: false, message: 'Content type not found' });
    try {
        const [rows] = await db.query(queries[type]);
        return res.json({ success: true, data: rows });
    } catch (error) {
        console.error(`Loading admin ${type} failed:`, error.message);
        return res.status(500).json({ success: false, message: 'Unable to load content' });
    }
});

router.post('/:type', async (req, res) => {
    const { type } = req.params;
    let resource;
    try {
        resource = normalizeResource(type, req.body);
    } catch (error) {
        return res.status(400).json({ success: false, message: error.message });
    }
    if (!resource) return res.status(404).json({ success: false, message: 'Content type not found' });
    try {
        const validationError = await validateAnnouncementAudience(type, resource.fields);
        if (validationError) return res.status(400).json({ success: false, message: validationError });
    } catch (error) {
        console.error('Validating announcement audience failed:', error.message);
        return res.status(500).json({ success: false, message: 'Unable to validate announcement audience' });
    }

    try {
        let result;
        if (type === 'recipes') {
            result = await db.query(
                `INSERT INTO recipes
                 (name, photo_url, category, ingredients, preparation_steps, preparation_time_minutes,
                  nutritional_benefits, suitable_age_group, translation_key, language, published_at)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                resource.fields
            );
        } else if (type === 'awareness') {
            result = await db.query(
                `INSERT INTO awareness_articles
                 (title, category, content, image_url, translation_key, language, published_at)
                 VALUES (?, ?, ?, ?, ?, ?, ?)`,
                resource.fields
            );
        } else {
            result = await db.query(
                `INSERT INTO announcements
                 (title, message, audience, target_user_id, target_center_name, published_at, created_by)
                 VALUES (?, ?, ?, ?, ?, ?, ?)`,
                [...resource.fields, req.user.id]
            );
        }
        return res.status(201).json({ success: true, data: { id: result[0].insertId }, message: 'Content saved' });
    } catch (error) {
        console.error(`Creating admin ${type} failed:`, error.message);
        return res.status(500).json({ success: false, message: 'Unable to save content' });
    }
});

router.put('/:type/:id', async (req, res) => {
    const { type } = req.params;
    const id = validId(req.params.id);
    if (!id) return res.status(400).json({ success: false, message: 'A valid content ID is required' });

    let resource;
    try {
        resource = normalizeResource(type, req.body);
    } catch (error) {
        return res.status(400).json({ success: false, message: error.message });
    }
    if (!resource) return res.status(404).json({ success: false, message: 'Content type not found' });
    try {
        const validationError = await validateAnnouncementAudience(type, resource.fields);
        if (validationError) return res.status(400).json({ success: false, message: validationError });
    } catch (error) {
        console.error('Validating announcement audience failed:', error.message);
        return res.status(500).json({ success: false, message: 'Unable to validate announcement audience' });
    }

    const statements = {
        recipes: `UPDATE recipes
                  SET name = ?, photo_url = ?, category = ?, ingredients = ?, preparation_steps = ?,
                      preparation_time_minutes = ?, nutritional_benefits = ?, suitable_age_group = ?,
                      translation_key = ?, language = ?,
                      published_at = IF(? IS NULL, NULL, COALESCE(published_at, CURRENT_TIMESTAMP))
                  WHERE id = ?`,
        awareness: `UPDATE awareness_articles
                    SET title = ?, category = ?, content = ?, image_url = ?, translation_key = ?,
                        language = ?,
                        published_at = IF(? IS NULL, NULL, COALESCE(published_at, CURRENT_TIMESTAMP))
                    WHERE id = ?`,
        announcements: `UPDATE announcements
                        SET title = ?, message = ?, audience = ?, target_user_id = ?, target_center_name = ?,
                            published_at = IF(? IS NULL, NULL, COALESCE(published_at, CURRENT_TIMESTAMP))
                        WHERE id = ?`
    };
    if (!RESOURCE_TYPES.has(type)) return res.status(404).json({ success: false, message: 'Content type not found' });

    try {
        const [result] = await db.query(statements[type], [...resource.fields, id]);
        if (result.affectedRows === 0) {
            const [existing] = await db.query(`SELECT id FROM ${type === 'recipes' ? 'recipes' : type === 'awareness' ? 'awareness_articles' : 'announcements'} WHERE id = ? LIMIT 1`, [id]);
            if (existing.length === 0) return res.status(404).json({ success: false, message: 'Content not found' });
        }
        return res.json({ success: true, message: 'Content updated' });
    } catch (error) {
        console.error(`Updating admin ${type} failed:`, error.message);
        return res.status(500).json({ success: false, message: 'Unable to update content' });
    }
});

router.delete('/:type/:id', async (req, res) => {
    const { type } = req.params;
    const id = validId(req.params.id);
    const tables = { recipes: 'recipes', awareness: 'awareness_articles', announcements: 'announcements' };
    if (!id) return res.status(400).json({ success: false, message: 'A valid content ID is required' });
    if (!RESOURCE_TYPES.has(type)) return res.status(404).json({ success: false, message: 'Content type not found' });
    try {
        const [result] = await db.query(`DELETE FROM ${tables[type]} WHERE id = ?`, [id]);
        if (result.affectedRows === 0) return res.status(404).json({ success: false, message: 'Content not found' });
        return res.json({ success: true, message: 'Content deleted' });
    } catch (error) {
        console.error(`Deleting admin ${type} failed:`, error.message);
        return res.status(500).json({ success: false, message: 'Unable to delete content' });
    }
});

module.exports = router;
