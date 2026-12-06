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
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT fk_children_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      )
    `);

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
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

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
app.use('/api/ai', authenticate, require('./routes/aiRoutes'));

app.use('/api/dashboard', authenticate, require('./routes/dashboardRoutes'));
app.use('/api/meal-planner', authenticate, require('./routes/mealPlannerRoutes'));
app.use('/api/children', authenticate, require('./routes/childRoutes'));
app.use('/api/nutrition', authenticate, require('./routes/nutritionRoutes'));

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