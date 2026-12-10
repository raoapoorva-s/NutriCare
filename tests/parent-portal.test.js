const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

process.env.JWT_SECRET = 'test-secret-that-is-at-least-thirty-two-bytes';

const db = require('../config/db');
const authenticate = require('../middleware/authenticate');
const requireRole = require('../middleware/requireRole');

const roles = new Map([
    [1, 'admin'],
    [101, 'parent'],
    [102, 'parent'],
    [103, 'worker']
]);

function createTestApp() {
    const app = express();
    app.use(express.json());
    app.use('/api/auth', require('../routes/authRoutes'));
    app.use('/api/admin', authenticate, requireRole('admin'), require('../routes/adminRoutes'));
    app.use('/api/dashboard', authenticate, requireRole(['admin', 'worker']), require('../routes/dashboardRoutes'));
    app.use('/api/children', authenticate, requireRole(['admin', 'worker']), require('../routes/childRoutes'));
    app.use('/api/meal-planner', authenticate, requireRole(['admin', 'worker']), require('../routes/mealPlannerRoutes'));
    app.use('/api/content', authenticate, requireRole('admin'), require('../routes/adminContentRoutes'));
    app.use('/api/nutrition', authenticate, requireRole(['admin', 'worker']), require('../routes/nutritionRoutes'));
    app.use('/api/parent', authenticate, requireRole('parent'), require('../routes/parentRoutes'));
    return app;
}

function authHeader(userId) {
    return `Bearer ${jwt.sign({ userId }, process.env.JWT_SECRET, { algorithm: 'HS256' })}`;
}

test('parent and admin routes enforce ownership, role, publication, and audience rules', async t => {
    const passwordHash = await bcrypt.hash('test-parent-password', 4);
    const originalQuery = db.query;
    const originalGetConnection = db.getConnection;
    const observedQueries = [];
    let childOwner = null;
    let updatedOwner;
    let insertedChildOwner = 'not-inserted';
    let publicationValue;
    let mealPlanPublished = true;
    let deletedMealNotifications = false;
    let nextContentId = 90;
    let recipeRows = [{ id: 21, name: 'Published recipe', ingredients: '[]', preparation_steps: '[]', published_at: new Date() }];
    let targetedParentId = null;

    db.query = async (sql, values = []) => {
        observedQueries.push({ sql, values });
        if (sql.includes('SELECT role FROM users WHERE id = ?')) {
            return [[{ role: roles.get(Number(values[0])) }], []];
        }
        if (sql.includes('SELECT id, name, email, password_hash, role FROM users WHERE email = ?')) {
            const accounts = {
                'admin@example.test': { id: 1, name: 'Test Admin', email: 'admin@example.test', role: 'admin' },
                'parent@example.test': { id: 101, name: 'Test Parent', email: 'parent@example.test', role: 'parent' },
                'worker@example.test': { id: 103, name: 'Test Worker', email: 'worker@example.test', role: 'worker' }
            };
            const account = accounts[values[0]];
            if (!account) return [[], []];
            return [[{
                ...account,
                password_hash: passwordHash
            }], []];
        }
        if (sql.includes('INSERT INTO users (name, email, password_hash, role)')) {
            assert.equal(values[3], 'worker');
            return [{ insertId: 104 }, []];
        }
        if (sql.includes('INSERT INTO children (user_id, name, date_of_birth, gender, food_preference, region)')) {
            insertedChildOwner = sql.includes('VALUES (NULL,') ? null : 'unexpected-association';
            return [{ insertId: 55 }, []];
        }
        if (sql.includes('SELECT COUNT(*) AS total FROM children')) return [[{ total: 2 }], []];
        if (sql.includes('SELECT COUNT(*) AS total FROM meal_plans')) return [[{ total: 2 }], []];
        if (sql.includes('SELECT food_preference AS _id')) return [[{ _id: 'Vegetarian', count: 1 }], []];
        if (sql.includes('FROM nutrition_records nr')) return [[{ growth_status: 'Healthy' }], []];
        if (sql.includes('WHERE c.id = ? AND c.user_id = ?')) {
            const childId = Number(values[0]);
            const userId = Number(values[1]);
            if (childId !== 7 || userId !== 101) return [[], []];
            return [[{
                id: 7, name: 'Test Child', date_of_birth: '2022-01-01', gender: 'Female',
                food_preference: 'Vegetarian', region: 'Bangalore', center_name: 'Centre A',
                profile_photo_url: null, created_at: new Date(),
                guardian_name: 'Test Parent', guardian_email: 'parent@example.test', guardian_phone: null
            }], []];
        }
        if (sql.includes('FROM children c') && sql.includes('WHERE c.user_id = ?') && sql.includes('JOIN users u')) {
            return [[{
                id: 7, name: 'Test Child', date_of_birth: '2022-01-01', gender: 'Female',
                food_preference: 'Vegetarian', region: 'Bangalore', center_name: 'Centre A',
                profile_photo_url: null, guardian_name: 'Test Parent',
                guardian_email: 'parent@example.test', guardian_phone: null
            }], []];
        }
        if (sql.includes('WHERE is_published = 1')) {
            return [mealPlanPublished ? [{
                id: 11, age_group: '3-5 Years', diet_type: 'Vegetarian',
                breakfast: 'Idli', lunch: 'Rice and dal', evening_snack: 'Fruit',
                dinner: null, ingredients: '[]', nutrition_info: null,
                preparation_instructions: null, created_at: new Date()
            }] : [], []];
        }
        if (sql.includes('FROM recipes') && sql.includes('published_at IS NOT NULL')) {
            return [recipeRows.filter(recipe => recipe.published_at), []];
        }
        if (sql.includes('FROM awareness_articles') && sql.includes('published_at IS NOT NULL')) {
            return [[{ id: 31, title: 'Published article', content: 'Published content' }], []];
        }
        if (sql.includes('INSERT INTO parent_notifications') && sql.includes('FROM announcements a')) {
            return [{ affectedRows: 1 }, []];
        }
        if (sql.includes('INSERT IGNORE INTO parent_notifications')) {
            return [{ affectedRows: 0 }, []];
        }
        if (sql.includes('FROM parent_notifications n')) {
            return [Number(values[0]) === targetedParentId
                ? [{ id: 41, type: 'announcement', title: 'For this parent', message: 'Targeted update', read_at: null }]
                : [], []];
        }
        if (sql.includes('SELECT id FROM children WHERE id = ?')) {
            return [[{ id: Number(values[0]) }], []];
        }
        if (sql.includes('INSERT INTO nutrition_records')) return [{ insertId: 99 }, []];
        if (sql.includes('INSERT INTO recipes')) {
            const recipe = { id: ++nextContentId, name: values[0], ingredients: values[3], preparation_steps: values[4], published_at: values[10] };
            recipeRows.push(recipe);
            return [{ insertId: recipe.id }, []];
        }
        if (sql.startsWith('UPDATE recipes')) {
            const recipe = recipeRows.find(item => item.id === Number(values[11]));
            if (recipe) {
                recipe.name = values[0];
                recipe.ingredients = values[3];
                recipe.preparation_steps = values[4];
                recipe.published_at = values[10];
            }
            return [{ affectedRows: recipe ? 1 : 0 }, []];
        }
        if (sql.includes('SELECT id FROM users WHERE id = ? AND role = \'parent\'')) {
            return [roles.get(Number(values[0])) === 'parent' ? [{ id: Number(values[0]) }] : [], []];
        }
        if (sql.includes('INSERT INTO announcements')) {
            targetedParentId = values[3];
            return [{ insertId: ++nextContentId }, []];
        }
        if (sql.includes('FROM children c') && sql.includes('LEFT JOIN users u')) {
            return [[{ id: 7, name: 'Test Child', parent_id: 101, parent_name: 'Test Parent' }], []];
        }
        if (sql.includes('FROM children ORDER BY created_at DESC')) {
            return [[{ id: 7, name: 'Test Child', date_of_birth: '2022-01-01', gender: 'Female', region: 'Bangalore' }], []];
        }
        if (sql.includes('FROM users') && sql.includes("role = 'parent'")) {
            return [[{ id: 101, name: 'Test Parent', email: 'parent@example.test' }], []];
        }
        return [[], []];
    };

    db.getConnection = async () => ({
        beginTransaction: async () => {},
        commit: async () => {},
        rollback: async () => {},
        release: () => {},
        query: async (sql, values = []) => {
            observedQueries.push({ sql, values });
            if (sql.includes('SELECT id FROM users WHERE id = ? FOR UPDATE')) {
                return [[{ id: Number(values[0]) }], []];
            }
            if (sql.includes('SELECT user_id FROM child_sample_seeds WHERE user_id = ?')) {
                return [[{ user_id: Number(values[0]) }], []];
            }
            if (sql.includes('SELECT id, user_id FROM children WHERE id = ? FOR UPDATE')) {
                return [[{ id: Number(values[0]), user_id: childOwner }], []];
            }
            if (sql.includes("SELECT id FROM users WHERE id = ? AND role = 'parent'")) {
                return [roles.get(Number(values[0])) === 'parent' ? [{ id: Number(values[0]) }] : [], []];
            }
            if (sql.includes('SELECT role FROM users WHERE id = ?')) {
                return [[{ role: roles.get(Number(values[0])) }], []];
            }
            if (sql.includes('UPDATE children SET user_id = ? WHERE id = ?')) {
                updatedOwner = values[0];
                return [{ affectedRows: 1 }, []];
            }
            if (sql.includes('SELECT id, age_group, diet_type FROM meal_plans')) {
                return [[{ id: Number(values[0]), age_group: '3-5 Years', diet_type: 'Vegetarian' }], []];
            }
            if (sql.includes('UPDATE meal_plans SET is_published = ?')) {
                publicationValue = values[0];
                mealPlanPublished = Boolean(values[0]);
                return [{ affectedRows: 1 }, []];
            }
            if (sql.includes('DELETE FROM parent_notifications WHERE meal_plan_id = ?')) {
                deletedMealNotifications = true;
                return [{ affectedRows: 1 }, []];
            }
            return [{ affectedRows: 1, insertId: 99 }, []];
        }
    });

    const server = createTestApp().listen(0, '127.0.0.1');
    await new Promise(resolve => server.once('listening', resolve));
    t.after(async () => {
        await new Promise(resolve => server.close(resolve));
        db.query = originalQuery;
        db.getConnection = originalGetConnection;
        await db.end();
    });
    const base = `http://127.0.0.1:${server.address().port}/api`;
    const request = (path, userId, options = {}) => fetch(`${base}${path}`, {
        ...options,
        headers: {
            ...(options.body ? { 'Content-Type': 'application/json' } : {}),
            ...(userId ? { Authorization: authHeader(userId) } : {}),
            ...options.headers
        }
    });

    const unauthenticated = await request('/parent/children', null);
    assert.equal(unauthenticated.status, 401);
    const invalidToken = await request('/parent/children', 101, {
        headers: { Authorization: 'Bearer invalid-token' }
    });
    assert.equal(invalidToken.status, 401);

    const login = await request('/auth/login', null, {
        method: 'POST',
        body: JSON.stringify({ email: 'parent@example.test', password: 'test-parent-password' })
    });
    assert.equal(login.status, 200);
    const loginBody = await login.json();
    assert.equal(loginBody.user.role, 'parent');
    const authenticatedParent = await request('/parent/children', null, {
        headers: { Authorization: `Bearer ${loginBody.token}` }
    });
    assert.equal(authenticatedParent.status, 200);
    const failedLogin = await request('/auth/login', null, {
        method: 'POST',
        body: JSON.stringify({ email: 'parent@example.test', password: 'wrong-password' })
    });
    assert.equal(failedLogin.status, 401);
    const workerLogin = await request('/auth/login', null, {
        method: 'POST',
        body: JSON.stringify({ email: 'worker@example.test', password: 'test-parent-password' })
    });
    assert.equal(workerLogin.status, 200);
    assert.equal((await workerLogin.json()).user.role, 'worker');
    const adminLogin = await request('/auth/login', null, {
        method: 'POST',
        body: JSON.stringify({ email: 'admin@example.test', password: 'test-parent-password' })
    });
    assert.equal(adminLogin.status, 200);
    assert.equal((await adminLogin.json()).user.role, 'admin');

    const parentChildren = await request('/parent/children', 101);
    assert.equal(parentChildren.status, 200);
    assert.deepEqual((await parentChildren.json()).data.map(child => child.id), [7]);
    assert.match(observedQueries.find(query => query.sql.includes('FROM children c') && query.sql.includes('WHERE c.user_id = ?')).sql, /WHERE c\.user_id = \?/);

    const otherParentChild = await request('/parent/children/7/growth', 102);
    assert.equal(otherParentChild.status, 404);
    assert.deepEqual(observedQueries.find(query => query.sql.includes('WHERE c.id = ? AND c.user_id = ?')).values, [7, 102]);

    const mealPlans = await request('/parent/meal-plans?childId=7', 101);
    assert.equal(mealPlans.status, 200);
    assert.deepEqual((await mealPlans.json()).data.map(plan => plan.id), [11]);
    assert.match(observedQueries.find(query => query.sql.includes('WHERE is_published = 1')).sql, /is_published = 1/);

    const recipes = await request('/parent/recipes?language=en', 101);
    assert.deepEqual((await recipes.json()).data.map(item => item.name), ['Published recipe']);
    assert.match(observedQueries.find(query => query.sql.includes('FROM recipes') && query.sql.includes('published_at IS NOT NULL')).sql, /published_at IS NOT NULL/);

    const awareness = await request('/parent/awareness?language=en', 101);
    assert.deepEqual((await awareness.json()).data.map(item => item.title), ['Published article']);
    assert.match(observedQueries.find(query => query.sql.includes('FROM awareness_articles') && query.sql.includes('published_at IS NOT NULL')).sql, /published_at IS NOT NULL/);

    const parentAdminRequest = await request('/children/associations', 101);
    assert.equal(parentAdminRequest.status, 403);
    const parentContentWrite = await request('/content/recipes', 101, {
        method: 'POST',
        body: JSON.stringify({ name: 'Not allowed' })
    });
    assert.equal(parentContentWrite.status, 403);
    const parentChildWrite = await request('/children', 101, {
        method: 'POST',
        body: JSON.stringify({ name: 'Unauthorized child' })
    });
    assert.equal(parentChildWrite.status, 403);

    const adminAssociations = await request('/children/associations', 1);
    assert.equal(adminAssociations.status, 200);
    const adminChildren = await request('/children', 1);
    assert.equal(adminChildren.status, 200);
    assert.deepEqual((await adminChildren.json()).data.map(child => child.id), [7]);
    assert.doesNotMatch(observedQueries.find(query => query.sql.includes('FROM children ORDER BY created_at DESC')).sql, /WHERE user_id/);
    const adminDashboard = await request('/dashboard/summary', 1);
    assert.equal(adminDashboard.status, 200);
    const workerDashboard = await request('/dashboard/summary', 103);
    assert.equal(workerDashboard.status, 200);
    const workerChildren = await request('/children', 103);
    assert.equal(workerChildren.status, 200);
    const workerCreatedChild = await request('/children', 103, {
        method: 'POST',
        body: JSON.stringify({
            name: 'Unlinked Child', date_of_birth: '2021-01-01', gender: 'Female',
            food_preference: 'Vegetarian', region: 'Bangalore'
        })
    });
    assert.equal(workerCreatedChild.status, 201);
    assert.equal(insertedChildOwner, null);
    const workerNutrition = await request('/nutrition', 103);
    assert.equal(workerNutrition.status, 200);
    const workerAssociations = await request('/children/associations', 103);
    assert.equal(workerAssociations.status, 403);
    const workerMealPlanReview = await request('/meal-planner', 103);
    assert.equal(workerMealPlanReview.status, 403);
    const workerPublishMealPlan = await request('/meal-planner/11/publication', 103, {
        method: 'PATCH',
        body: JSON.stringify({ published: true })
    });
    assert.equal(workerPublishMealPlan.status, 403);
    const workerContentWrite = await request('/content/recipes', 103, {
        method: 'POST',
        body: JSON.stringify({ name: 'Not allowed' })
    });
    assert.equal(workerContentWrite.status, 403);
    const workerProvisioning = await request('/admin/workers', 103, {
        method: 'POST',
        body: JSON.stringify({ name: 'Another Worker', email: 'another@example.test', password: 'valid-password' })
    });
    assert.equal(workerProvisioning.status, 403);
    const adminProvisioning = await request('/admin/workers', 1, {
        method: 'POST',
        body: JSON.stringify({ name: 'New Worker', email: 'new-worker@example.test', password: 'valid-password' })
    });
    assert.equal(adminProvisioning.status, 201);
    assert.equal((await adminProvisioning.json()).data.role, 'worker');
    const adminNutrition = await request('/nutrition', 1);
    assert.equal(adminNutrition.status, 200);
    assert.doesNotMatch(observedQueries.find(query => query.sql.includes('FROM nutrition_records nr')).sql, /c\.user_id\s*=/);
    const adminRecord = await request('/nutrition', 1, {
        method: 'POST',
        body: JSON.stringify({ child_id: 7, weight: 12, height: 90 })
    });
    assert.equal(adminRecord.status, 201);
    const parentNutrition = await request('/nutrition', 101);
    assert.equal(parentNutrition.status, 403);

    const draftRecipe = await request('/content/recipes', 1, {
        method: 'POST',
        body: JSON.stringify({
            name: 'Draft recipe', ingredients: 'Rice\nDal', preparation_steps: 'Cook until soft',
            preparation_time_minutes: 20, published: false
        })
    });
    assert.equal(draftRecipe.status, 201);
    const draftRecipeBody = await draftRecipe.json();
    const draftsHidden = await request('/parent/recipes?language=en', 101);
    assert.deepEqual((await draftsHidden.json()).data.map(item => item.name), ['Published recipe']);
    const publishRecipe = await request(`/content/recipes/${draftRecipeBody.data.id}`, 1, {
        method: 'PUT',
        body: JSON.stringify({
            name: 'Draft recipe', ingredients: 'Rice\nDal', preparation_steps: 'Cook until soft',
            preparation_time_minutes: 20, published: true
        })
    });
    assert.equal(publishRecipe.status, 200);
    const publishedRecipes = await request('/parent/recipes?language=en', 101);
    assert.deepEqual((await publishedRecipes.json()).data.map(item => item.name).sort(), ['Draft recipe', 'Published recipe']);
    const unpublishRecipe = await request(`/content/recipes/${draftRecipeBody.data.id}`, 1, {
        method: 'PUT',
        body: JSON.stringify({
            name: 'Draft recipe', ingredients: 'Rice\nDal', preparation_steps: 'Cook until soft',
            preparation_time_minutes: 20, published: false
        })
    });
    assert.equal(unpublishRecipe.status, 200);
    const hiddenAfterUnpublishing = await request('/parent/recipes?language=en', 101);
    assert.deepEqual((await hiddenAfterUnpublishing.json()).data.map(item => item.name), ['Published recipe']);

    const targetedAnnouncement = await request('/content/announcements', 1, {
        method: 'POST',
        body: JSON.stringify({
            title: 'Targeted update', message: 'For one parent', audience: 'parent',
            target_user_id: 101, published: true
        })
    });
    assert.equal(targetedAnnouncement.status, 201);
    const parentNotifications = await request('/parent/notifications', 101);
    assert.equal((await parentNotifications.json()).data[0].title, 'For this parent');
    const otherParentNotifications = await request('/parent/notifications', 102);
    assert.deepEqual((await otherParentNotifications.json()).data, []);

    childOwner = null;
    const association = await request('/children/7/parent', 1, {
        method: 'PATCH',
        body: JSON.stringify({ parent_id: 101 })
    });
    assert.equal(association.status, 200);
    assert.equal(updatedOwner, 101);

    childOwner = 102;
    const duplicateAssociation = await request('/children/7/parent', 1, {
        method: 'PATCH',
        body: JSON.stringify({ parent_id: 101 })
    });
    assert.equal(duplicateAssociation.status, 409);

    const publishMealPlan = await request('/meal-planner/11/publication', 1, {
        method: 'PATCH',
        body: JSON.stringify({ published: true })
    });
    assert.equal(publishMealPlan.status, 200);
    assert.equal(publicationValue, 1);

    const unpublishMealPlan = await request('/meal-planner/11/publication', 1, {
        method: 'PATCH',
        body: JSON.stringify({ published: false })
    });
    assert.equal(unpublishMealPlan.status, 200);
    assert.equal(publicationValue, 0);
    assert.equal(deletedMealNotifications, true);
    const hiddenMealPlan = await request('/parent/meal-plans?childId=7', 101);
    assert.deepEqual((await hiddenMealPlan.json()).data, []);

    const notifications = await request('/parent/notifications', 101);
    assert.equal(notifications.status, 200);
    assert.equal((await notifications.json()).data[0].title, 'For this parent');
    const audienceQuery = observedQueries.find(query => query.sql.includes('FROM announcements a'));
    assert.ok(audienceQuery.sql.includes("a.audience = 'all_parents'"));
    assert.ok(audienceQuery.sql.includes("a.audience = 'parent'"));
    assert.ok(audienceQuery.sql.includes("a.audience = 'center'"));
    assert.deepEqual(audienceQuery.values, [101, 101, 101, 101]);
});
