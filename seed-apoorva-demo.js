const db = require('./config/db');

const PARENT_NAME = 'Apoorva Rao';
const CHILD_NAME = 'Aadhya Pai';
const MEASUREMENTS = [
    { weight: 12.8, height: 91.5 },
    { weight: 13.0, height: 92.4 },
    { weight: 13.3, height: 93.2 },
    { weight: 13.6, height: 94.1 },
    { weight: 13.9, height: 95.0 }
];
const MEAL_PLAN = {
    breakfast: 'Ragi malt with soft idli',
    lunch: 'Vegetable khichdi with rice, moong dal, carrot and spinach',
    eveningSnack: 'Mid-morning: ripe banana; evening: soft cooked sprouted moong sundal',
    ingredients: [
        'Ragi',
        'Idli',
        'Rice',
        'Moong dal',
        'Carrot',
        'Spinach',
        'Sprouted moong',
        'Ripe banana (mid-morning snack)'
    ],
    nutritionInfo: 'A varied meal plan combining grains, pulses and vegetables. Individual needs and portions vary.',
    preparationInstructions: 'Mid-morning snack: serve a ripe banana separately. Cook moong sprouts thoroughly; do not serve raw sprouts. Cook khichdi until soft and follow centre food-safety and allergy guidance.'
};

function shiftDate(dateText, days) {
    const [year, month, day] = dateText.split('-').map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));
    date.setUTCDate(date.getUTCDate() + days);
    return date.toISOString().slice(0, 10);
}

function ageGroupFor(age) {
    if (age <= 2) return '0-2 Years';
    if (age <= 5) return '3-5 Years';
    return '6+ Years';
}

function calculateBmi(weight, height) {
    return Number((weight / ((height / 100) ** 2)).toFixed(2));
}

async function seed() {
    const connection = await db.getConnection();
    let transactionStarted = false;
    try {
        await connection.beginTransaction();
        transactionStarted = true;

        const [[clock]] = await connection.query(
            "SELECT DATE_FORMAT(CURRENT_DATE(), '%Y-%m-%d') AS today"
        );
        const [parents] = await connection.query(
            `SELECT id
             FROM users
             WHERE name = ? AND role = 'parent'
             ORDER BY id
             FOR UPDATE`,
            [PARENT_NAME]
        );
        if (parents.length !== 1) {
            throw new Error(`Expected one Parent account named "${PARENT_NAME}", found ${parents.length}. No seed data was written.`);
        }
        const parentId = parents[0].id;

        const [children] = await connection.query(
            `SELECT id, region, center_name,
                    TIMESTAMPDIFF(YEAR, date_of_birth, CURRENT_DATE()) AS age_years
             FROM children
             WHERE user_id = ? AND name = ?
             ORDER BY id
             FOR UPDATE`,
            [parentId, CHILD_NAME]
        );
        if (children.length !== 1) {
            throw new Error(`Expected one "${CHILD_NAME}" linked to "${PARENT_NAME}", found ${children.length}. No seed data was written.`);
        }
        const child = children[0];
        const childId = child.id;

        const [admins] = await connection.query(
            "SELECT id FROM users WHERE role = 'admin' ORDER BY id LIMIT 1"
        );
        if (admins.length !== 1) {
            throw new Error('An Admin account is required to publish parent announcements. No seed data was written.');
        }
        const adminId = admins[0].id;

        let centerName = child.center_name;
        if (!centerName || !centerName.trim()) {
            centerName = `${child.region || 'Local'} Anganwadi Centre`;
            await connection.query(
                `UPDATE children
                 SET center_name = ?
                 WHERE id = ? AND (center_name IS NULL OR TRIM(center_name) = '')`,
                [centerName, childId]
            );
        }

        const ageGroup = ageGroupFor(Number(child.age_years));
        for (let index = 0; index < MEASUREMENTS.length; index += 1) {
            const measurement = MEASUREMENTS[index];
            const recordDate = shiftDate(clock.today, -136 + index * 30);
            const bmi = calculateBmi(measurement.weight, measurement.height);
            const [existingRecords] = await connection.query(
                `SELECT id
                 FROM nutrition_records
                 WHERE child_id = ? AND weight = ? AND height = ?
                 ORDER BY id
                 LIMIT 1
                 FOR UPDATE`,
                [childId, measurement.weight, measurement.height]
            );
            if (existingRecords.length) {
                await connection.query(
                    `UPDATE nutrition_records
                     SET bmi = ?, growth_status = 'Healthy', date_recorded = ?
                     WHERE id = ?`,
                    [bmi, `${recordDate} 12:00:00`, existingRecords[0].id]
                );
            } else {
                await connection.query(
                    `INSERT INTO nutrition_records
                       (child_id, weight, height, bmi, growth_status, date_recorded)
                     VALUES (?, ?, ?, ?, 'Healthy', ?)`,
                    [childId, measurement.weight, measurement.height, bmi, `${recordDate} 12:00:00`]
                );
            }
        }

        const mealPlanValues = [
            ageGroup,
            'Vegetarian',
            MEAL_PLAN.breakfast,
            MEAL_PLAN.lunch,
            MEAL_PLAN.eveningSnack,
            JSON.stringify(MEAL_PLAN.ingredients),
            MEAL_PLAN.nutritionInfo,
            MEAL_PLAN.preparationInstructions
        ];
        const [matchingPlans] = await connection.query(
            `SELECT id
             FROM meal_plans
             WHERE age_group = ? AND diet_type = ? AND breakfast = ? AND lunch = ?
               AND evening_snack = ? AND dinner IS NULL AND ingredients = ?
               AND nutrition_info = ? AND preparation_instructions = ?
             ORDER BY id
             LIMIT 1
             FOR UPDATE`,
            mealPlanValues
        );
        let mealPlanId;
        if (matchingPlans.length) {
            mealPlanId = matchingPlans[0].id;
            await connection.query(
                `UPDATE meal_plans
                 SET created_at = CURRENT_TIMESTAMP, is_published = 1
                 WHERE id = ?`,
                [mealPlanId]
            );
        } else {
            const [result] = await connection.query(
                `INSERT INTO meal_plans
                   (age_group, diet_type, breakfast, lunch, evening_snack, dinner,
                    ingredients, nutrition_info, preparation_instructions, is_published, created_at)
                 VALUES (?, ?, ?, ?, ?, NULL, ?, ?, ?, 1, CURRENT_TIMESTAMP)`,
                mealPlanValues
            );
            mealPlanId = result.insertId;
        }

        const nextMeasurementDate = shiftDate(shiftDate(clock.today, -16), 30);
        const announcements = [
            {
                title: 'Growth check-up reminder',
                message: `Demo reminder: Aadhya's next growth check is planned for ${nextMeasurementDate}. Please confirm the appointment with your Anganwadi worker.`
            },
            {
                title: 'Weekly menu published',
                message: 'A sample vegetarian menu for the 3–5 year age group is available, including ragi, vegetable khichdi, banana and cooked sprouted moong.'
            },
            {
                title: 'Demo: vaccination and polio-drive schedule',
                message: 'Sample notice only: please confirm official vaccination and polio-drive dates with your Anganwadi centre.'
            },
            {
                title: 'Demo: Take-Home Ration distribution',
                message: 'Sample notice only: the Take-Home Ration distribution date must be confirmed with your Anganwadi centre.'
            }
        ];

        for (const announcement of announcements) {
            const [existingAnnouncements] = await connection.query(
                `SELECT id
                 FROM announcements
                 WHERE title = ? AND audience = 'parent' AND target_user_id = ?
                 ORDER BY id
                 LIMIT 1
                 FOR UPDATE`,
                [announcement.title, parentId]
            );
            let announcementId;
            if (existingAnnouncements.length) {
                announcementId = existingAnnouncements[0].id;
                await connection.query(
                    `UPDATE announcements
                     SET message = ?, target_center_name = NULL, published_at = CURRENT_TIMESTAMP,
                         created_by = ?
                     WHERE id = ?`,
                    [announcement.message, adminId, existingAnnouncements[0].id]
                );
            } else {
                const [result] = await connection.query(
                    `INSERT INTO announcements
                       (title, message, audience, target_user_id, target_center_name, published_at, created_by)
                     VALUES (?, ?, 'parent', ?, NULL, CURRENT_TIMESTAMP, ?)`,
                    [announcement.title, announcement.message, parentId, adminId]
                );
                announcementId = result.insertId;
            }
            await connection.query(
                `INSERT INTO parent_notifications
                   (user_id, announcement_id, type, title, message, source_key)
                 VALUES (?, ?, 'announcement', ?, ?, ?)
                 ON DUPLICATE KEY UPDATE
                   title = VALUES(title), message = VALUES(message), announcement_id = VALUES(announcement_id)`,
                [
                    parentId,
                    announcementId,
                    announcement.title,
                    announcement.message,
                    `announcement:${announcementId}:${parentId}`
                ]
            );
        }

        await connection.commit();
        transactionStarted = false;
        console.log(`Seeded demo profile for ${PARENT_NAME} / ${CHILD_NAME} (parent ${parentId}, child ${childId}).`);
        console.log(`Centre: ${centerName}; age group: ${ageGroup}; latest measurement: ${shiftDate(clock.today, -16)}.`);
        console.log(`Next growth check: ${nextMeasurementDate}; published meal plan ID: ${mealPlanId}; parent-targeted announcements: ${announcements.length}.`);
        console.log('The Parent Portal syncs published announcements into Notifications when the account loads.');
    } catch (error) {
        if (transactionStarted) {
            await connection.rollback();
        }
        throw error;
    } finally {
        connection.release();
        await db.end();
    }
}

seed().catch(error => {
    console.error(`Parent demo seeding failed: ${error.message}`);
    process.exitCode = 1;
});
