const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const db = require('./config/db');

dotenv.config();

const app = express();
console.log("MY NUTRICARE SERVER FILE IS RUNNING");
console.log("SERVER PID:", process.pid);
console.log("SERVER FILE:", __filename);
console.log("SERVER FOLDER:", process.cwd());
app.use(cors());
app.use(express.json());
app.get('/test-ai', (req, res) => {
  console.log('TEST ROUTE WAS CALLED');
  res.send('AI route is connected!');
});

// Auto-create tables and seed initial Anganwadi data if empty
async function initializeDatabase() {
  try {
    await db.query(`
      CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        email VARCHAR(254) NOT NULL UNIQUE,
        password_hash VARCHAR(255) NOT NULL,
        role ENUM('admin', 'parent', 'worker') NOT NULL DEFAULT 'admin',
        phone VARCHAR(30) NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await db.query(`
      CREATE TABLE IF NOT EXISTS children (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NULL,
        name VARCHAR(100) NOT NULL,
        date_of_birth DATE NOT NULL,
        gender VARCHAR(20) NOT NULL,
        food_preference VARCHAR(50) DEFAULT 'Vegetarian',
        region VARCHAR(50) DEFAULT 'Bangalore',
        center_name VARCHAR(150) NULL,
        profile_photo_url VARCHAR(1000) NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT fk_children_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      )
    `);

    async function ensureColumn(table, column, definition) {
      const [columns] = await db.query(`
        SELECT COLUMN_NAME
        FROM INFORMATION_SCHEMA.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?
      `, [table, column]);
      if (columns.length === 0) {
        await db.query(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
      }
    }

    await ensureColumn('users', 'role', "ENUM('admin', 'parent', 'worker') NOT NULL DEFAULT 'admin'");
    const [roleColumns] = await db.query(`
      SELECT COLUMN_TYPE
      FROM INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'users' AND COLUMN_NAME = 'role'
    `);
    if (roleColumns.length && !roleColumns[0].COLUMN_TYPE.includes("'worker'")) {
      await db.query(
        "ALTER TABLE users MODIFY COLUMN role ENUM('admin', 'parent', 'worker') NOT NULL DEFAULT 'admin'"
      );
    }
    await ensureColumn('users', 'phone', 'VARCHAR(30) NULL');
    await ensureColumn('children', 'center_name', 'VARCHAR(150) NULL');
    await ensureColumn('children', 'profile_photo_url', 'VARCHAR(1000) NULL');

    await db.query(`
      CREATE TABLE IF NOT EXISTS child_sample_seeds (
        user_id INT PRIMARY KEY,
        seeded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      )
    `);

    const [ownerColumn] = await db.query(`
      SELECT COLUMN_NAME
      FROM INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'children' AND COLUMN_NAME = 'user_id'
    `);
    if (ownerColumn.length === 0) {
      await db.query('ALTER TABLE children ADD COLUMN user_id INT NULL');
    }

    const [ownerConstraint] = await db.query(`
      SELECT CONSTRAINT_NAME
      FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE
      WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME = 'children'
        AND COLUMN_NAME = 'user_id'
        AND REFERENCED_TABLE_NAME = 'users'
    `);
    if (ownerConstraint.length === 0) {
      await db.query(`
        ALTER TABLE children
        ADD CONSTRAINT fk_children_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      `);
    }

    await db.query(`
      CREATE TABLE IF NOT EXISTS nutrition_records (
        id INT AUTO_INCREMENT PRIMARY KEY,
        child_id INT NOT NULL,
        weight DECIMAL(5,2) NOT NULL,
        height DECIMAL(5,2) NOT NULL,
        bmi DECIMAL(5,2) NOT NULL,
        growth_status VARCHAR(50) NOT NULL,
        date_recorded TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (child_id) REFERENCES children(id) ON DELETE CASCADE
      )
    `);

    await db.query(`
      CREATE TABLE IF NOT EXISTS meal_plans (
        id INT AUTO_INCREMENT PRIMARY KEY,
        age_group VARCHAR(50) NOT NULL,
        diet_type VARCHAR(50) NOT NULL,
        breakfast VARCHAR(255) NOT NULL,
        lunch VARCHAR(255) NOT NULL,
        evening_snack VARCHAR(255) NOT NULL,
        dinner VARCHAR(255) NULL,
        ingredients TEXT NULL,
        nutrition_info TEXT NULL,
        preparation_instructions TEXT NULL,
        is_published TINYINT(1) NOT NULL DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await ensureColumn('meal_plans', 'dinner', 'VARCHAR(255) NULL');
    await ensureColumn('meal_plans', 'ingredients', 'TEXT NULL');
    await ensureColumn('meal_plans', 'nutrition_info', 'TEXT NULL');
    await ensureColumn('meal_plans', 'preparation_instructions', 'TEXT NULL');
    await ensureColumn('meal_plans', 'is_published', 'TINYINT(1) NOT NULL DEFAULT 0');

    await db.query(`
      CREATE TABLE IF NOT EXISTS nutricare_migrations (
        migration_key VARCHAR(190) PRIMARY KEY,
        applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    const migrationConnection = await db.getConnection();
    try {
      await migrationConnection.beginTransaction();
      const [migrationResult] = await migrationConnection.query(
        `INSERT IGNORE INTO nutricare_migrations (migration_key)
         VALUES ('meal-plans-require-review-v1')`
      );
      if (migrationResult.affectedRows === 1) {
        await migrationConnection.query('UPDATE meal_plans SET is_published = 0');
      }
      await migrationConnection.commit();
    } catch (error) {
      try {
        await migrationConnection.rollback();
      } catch (rollbackError) {
        console.error('Rolling back meal plan review migration failed:', rollbackError.message);
      }
      throw error;
    } finally {
      migrationConnection.release();
    }

    await db.query(`
      CREATE TABLE IF NOT EXISTS meal_completions (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        child_id INT NOT NULL,
        meal_plan_id INT NOT NULL,
        meal_type ENUM('breakfast', 'lunch', 'evening_snack', 'dinner') NOT NULL,
        meal_date DATE NOT NULL,
        completed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uq_meal_completion (user_id, child_id, meal_plan_id, meal_type, meal_date),
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (child_id) REFERENCES children(id) ON DELETE CASCADE,
        FOREIGN KEY (meal_plan_id) REFERENCES meal_plans(id) ON DELETE CASCADE
      )
    `);

    await db.query(`
      CREATE TABLE IF NOT EXISTS recipes (
        id INT AUTO_INCREMENT PRIMARY KEY,
        demo_key VARCHAR(100) NULL,
        translation_key VARCHAR(190) NULL,
        name VARCHAR(200) NOT NULL,
        photo_url VARCHAR(1000) NULL,
        category VARCHAR(100) NULL,
        ingredients TEXT NULL,
        preparation_steps TEXT NULL,
        preparation_time_minutes INT NULL,
        nutritional_benefits TEXT NULL,
        suitable_age_group VARCHAR(50) NULL,
        language VARCHAR(10) NOT NULL DEFAULT 'en',
        published_at DATETIME NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    await ensureColumn('recipes', 'translation_key', 'VARCHAR(190) NULL');
    await ensureColumn('recipes', 'demo_key', 'VARCHAR(100) NULL');

    await db.query(`
      CREATE TABLE IF NOT EXISTS awareness_articles (
        id INT AUTO_INCREMENT PRIMARY KEY,
        demo_key VARCHAR(100) NULL,
        translation_key VARCHAR(190) NULL,
        title VARCHAR(200) NOT NULL,
        category VARCHAR(100) NULL,
        content TEXT NOT NULL,
        image_url VARCHAR(1000) NULL,
        language VARCHAR(10) NOT NULL DEFAULT 'en',
        published_at DATETIME NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    await ensureColumn('awareness_articles', 'translation_key', 'VARCHAR(190) NULL');
    await ensureColumn('awareness_articles', 'demo_key', 'VARCHAR(100) NULL');

    await db.query(`
      CREATE TABLE IF NOT EXISTS announcements (
        id INT AUTO_INCREMENT PRIMARY KEY,
        title VARCHAR(200) NOT NULL,
        message TEXT NOT NULL,
        audience ENUM('all_parents', 'parent', 'center') NOT NULL DEFAULT 'all_parents',
        target_user_id INT NULL,
        target_center_name VARCHAR(150) NULL,
        published_at DATETIME NULL,
        created_by INT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (target_user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE RESTRICT,
        INDEX idx_announcements_audience (audience, target_user_id, target_center_name, published_at)
      )
    `);

    await db.query(`
      CREATE TABLE IF NOT EXISTS parent_notifications (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        child_id INT NULL,
        type VARCHAR(50) NOT NULL,
        title VARCHAR(200) NOT NULL,
        message TEXT NOT NULL,
        meal_plan_id INT NULL,
        announcement_id INT NULL,
        source_key VARCHAR(190) NULL,
        read_at DATETIME NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uq_parent_notification_source (source_key),
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (child_id) REFERENCES children(id) ON DELETE CASCADE,
        FOREIGN KEY (meal_plan_id) REFERENCES meal_plans(id) ON DELETE CASCADE,
        FOREIGN KEY (announcement_id) REFERENCES announcements(id) ON DELETE CASCADE,
        INDEX idx_parent_notifications_user_created (user_id, created_at)
      )
    `);
    await ensureColumn('parent_notifications', 'source_key', 'VARCHAR(190) NULL');
    await ensureColumn('parent_notifications', 'meal_plan_id', 'INT NULL');
    await ensureColumn('parent_notifications', 'announcement_id', 'INT NULL');
    await db.query(
      `UPDATE parent_notifications
       SET meal_plan_id = CAST(SUBSTRING_INDEX(source_key, ':', -1) AS UNSIGNED)
       WHERE type = 'meal_plan'
         AND meal_plan_id IS NULL
         AND source_key REGEXP '^meal-plan:[0-9]+:[0-9]+$'`
    );

    async function ensureUniqueIndex(table, indexName, column) {
      const [indexes] = await db.query(`
        SELECT INDEX_NAME
        FROM INFORMATION_SCHEMA.STATISTICS
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND INDEX_NAME = ?
      `, [table, indexName]);
      if (indexes.length === 0) {
        await db.query(`ALTER TABLE ${table} ADD UNIQUE INDEX ${indexName} (${column})`);
      }
    }

    async function ensureForeignKey(table, column, constraint, referencedTable) {
      const [constraints] = await db.query(`
        SELECT CONSTRAINT_NAME
        FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE
        WHERE TABLE_SCHEMA = DATABASE()
          AND TABLE_NAME = ?
          AND COLUMN_NAME = ?
          AND REFERENCED_TABLE_NAME = ?
      `, [table, column, referencedTable]);
      if (constraints.length === 0) {
        await db.query(`
          ALTER TABLE ${table}
          ADD CONSTRAINT ${constraint}
          FOREIGN KEY (${column}) REFERENCES ${referencedTable}(id) ON DELETE CASCADE
        `);
      }
    }

    await ensureUniqueIndex('recipes', 'uq_recipes_demo_key', 'demo_key');
    await ensureUniqueIndex('awareness_articles', 'uq_awareness_demo_key', 'demo_key');
    await ensureForeignKey('parent_notifications', 'meal_plan_id', 'fk_notifications_meal_plan', 'meal_plans');
    await ensureForeignKey('parent_notifications', 'announcement_id', 'fk_notifications_announcement', 'announcements');

    const demoRecipes = [
      ['recipe-ragi-porridge', 'Ragi Porridge', 'Breakfast', JSON.stringify(['Ragi flour', 'Water or milk', 'Optional mashed banana']), JSON.stringify(['Mix ragi flour with a little cool water until smooth.', 'Cook while stirring until soft and fully cooked.', 'Cool to a safe serving temperature and adjust texture for the child.']), 15, 'Ragi is a familiar millet food. Serve as part of a varied diet and adapt texture to the child.', '6 months and above'],
      ['recipe-vegetable-khichdi', 'Vegetable Khichdi', 'Lunch', JSON.stringify(['Rice', 'Moong dal', 'Carrot', 'Spinach', 'Water']), JSON.stringify(['Wash the rice and dal.', 'Cook with finely chopped vegetables until soft.', 'Mash or chop to a texture suitable for the child and serve warm.']), 30, 'Combines grains, pulses and vegetables in one soft meal.', '6 months and above'],
      ['recipe-spinach-dal', 'Spinach Dal', 'Lunch', JSON.stringify(['Toor dal', 'Spinach', 'Tomato', 'Turmeric', 'Water']), JSON.stringify(['Cook dal until soft.', 'Add washed, chopped spinach and tomato.', 'Simmer until vegetables are tender and serve with rice or soft roti.']), 30, 'Pulses provide plant protein and spinach adds variety to meals.', '1 year and above']
    ];
    for (const recipe of demoRecipes) {
      await db.query(
        `INSERT IGNORE INTO recipes
          (demo_key, name, category, ingredients, preparation_steps, preparation_time_minutes,
           nutritional_benefits, suitable_age_group, language, published_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'en', CURRENT_TIMESTAMP)`,
        recipe
      );
    }

    const demoArticles = [
      ['article-balanced-diet', 'A Balanced Diet for Growing Children', 'Balanced diet', 'Offer a variety of familiar foods across the day, including grains, pulses, vegetables, fruits and suitable sources of protein. Availability and appetite vary; avoid forcing a child to eat.', 'Nutrition basics'],
      ['article-iron-calcium', 'Iron and Calcium in Everyday Foods', 'Minerals', 'Pulses, beans and dark green leafy vegetables can contribute iron to meals. Milk, curd and some millets can contribute calcium. Pair foods in a varied diet and ask a health professional about individual nutrition concerns.', 'Nutrition basics'],
      ['article-hygiene', 'Simple Food and Hand Hygiene Habits', 'Personal hygiene', 'Wash hands with soap before preparing or eating food. Use clean utensils and safe water, wash produce, and store prepared food safely. Keep meal textures suitable for the child’s age.', 'Healthy habits'],
      ['article-protein-carbohydrates', 'Protein and Carbohydrates in Meals', 'Nutrients', 'Rice, millets and other grains provide energy. Pulses, beans, eggs, milk and other foods can provide protein. Including more than one food group helps make meals varied.', 'Nutrition basics']
    ];
    for (const article of demoArticles) {
      await db.query(
        `INSERT IGNORE INTO awareness_articles
          (demo_key, title, category, content, language, published_at)
         VALUES (?, ?, ?, ?, 'en', CURRENT_TIMESTAMP)`,
        article
      );
    }

    const [[{ count }]] = await db.query('SELECT COUNT(*) AS count FROM children');
    if (count === 0) {
      console.log('Seeding sample Anganwadi data into MySQL...');
      await db.query(`
        INSERT INTO children (name, date_of_birth, gender, food_preference, region) VALUES
        ('Aarav Rao', '2025-02-14', 'Male', 'Vegetarian', 'Bangalore'),
        ('Diya Shetty', '2022-06-20', 'Female', 'Non-Vegetarian', 'Karkala'),
        ('Rohan Gowda', '2021-11-10', 'Male', 'Vegetarian', 'Bangalore'),
        ('Ananya Bhat', '2019-08-05', 'Female', 'Vegetarian', 'Karkala'),
        ('Karthik Nair', '2023-01-25', 'Male', 'Allergic', 'Mysuru'),
        ('Meera Kulkarni', '2024-09-12', 'Female', 'Vegetarian', 'Bangalore')
      `);

      await db.query(`
        INSERT INTO nutrition_records (child_id, weight, height, bmi, growth_status) VALUES
        (1, 10.8, 81.0, 16.46, 'Healthy'),
        (2, 12.1, 96.0, 13.13, 'Underweight'),
        (3, 15.4, 102.0, 14.80, 'Healthy'),
        (4, 21.0, 118.0, 15.08, 'Healthy'),
        (5, 11.5, 91.0, 13.89, 'Underweight')
      `);

      await db.query(`
        INSERT INTO meal_plans (age_group, diet_type, breakfast, lunch, evening_snack) VALUES
        ('0-2 Years', 'Vegetarian', 'Ragi Sari & Warm Milk', 'Soft Moong Dal Khichdi with Ghee', 'Mashed Banana & Steamed Apple'),
        ('0-2 Years', 'Non-Vegetarian', 'Soft Scrambled Egg Yolk & Milk', 'Mashed Rice with Chicken Broth & Dal', 'Stewed Pear & Ragi Malt'),
        ('3-5 Years', 'Vegetarian', 'Ragi Malt & Steamed Idli', 'Bisi Bele Bath with Spinach & Curd', 'Sprouted Green Gram & Jaggery Chikki'),
        ('3-5 Years', 'Non-Vegetarian', 'Boiled Egg & Millet Upma', 'Rice, Palak Dal & Egg Curry', 'Boiled Groundnuts & Banana'),
        ('6+ Years', 'Vegetarian', 'Vegetable Upma & Milk', 'Chapati, Mixed Veg Sagu, Rice & Sambar', 'Roasted Chana & Seasonal Fruit'),
        ('6+ Years', 'Non-Vegetarian', 'Egg Dosa & Coconut Chutney', 'Rice, Egg Masala, Greens & Buttermilk', 'Sprouts Salad & Groundnut Chikki')
      `);
      console.log('Sample data seeded successfully!');
    }
  } catch (err) {
    console.error('Database initialization failed:', err.message);
    throw err;
  }
}

app.use('/api/auth', require('./routes/authRoutes'));
const authenticate = require('./middleware/authenticate');
const requireRole = require('./middleware/requireRole');
const staffRoles = ['admin', 'worker'];
app.use('/api/admin', authenticate, requireRole('admin'), require('./routes/adminRoutes'));
app.use('/api/ai', authenticate, requireRole(staffRoles), require('./routes/aiRoutes'));

app.use('/api/dashboard', authenticate, requireRole(staffRoles), require('./routes/dashboardRoutes'));
app.use('/api/meal-planner', authenticate, requireRole(staffRoles), require('./routes/mealPlannerRoutes'));
app.use('/api/children', authenticate, requireRole(staffRoles), require('./routes/childRoutes'));
app.use('/api/nutrition', authenticate, requireRole(staffRoles), require('./routes/nutritionRoutes'));
app.use('/api/content', authenticate, requireRole('admin'), require('./routes/adminContentRoutes'));
app.use('/api/parent', authenticate, requireRole('parent'), require('./routes/parentRoutes'));

app.get('/test-ai', (req, res) => {
  res.send('AI route is connected!');
});
console.log("TEST AI ROUTE REGISTERED");

const PORT = process.env.PORT || 5000;
if (!process.env.JWT_SECRET || Buffer.byteLength(process.env.JWT_SECRET, 'utf8') < 32) {
  throw new Error('JWT_SECRET must be set to a random value of at least 32 bytes');
}

initializeDatabase()
  .then(() => app.listen(PORT, () => console.log(`Server running on port ${PORT}`)))
  .catch(() => process.exitCode = 1);