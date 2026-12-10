import React, { lazy, Suspense, useState, useEffect } from 'react';
import { 
  Home, Users, FileText, Calendar, BookOpen, BarChart2, Settings, Globe,
  Search, Bell, ArrowRight, AlertCircle, PieChart, TrendingUp, Sparkles,
  UserPlus, Edit3, Download, PhoneCall, ChevronDown, CheckCircle2, Info, Sprout, Trash2, Plus, Menu, X, ShieldCheck
} from 'lucide-react';
import AdminContentPanel from './AdminContentPanel.jsx';
import MealPlanReview from './MealPlanReview.jsx';
import ParentAssociationPanel from './ParentAssociationPanel.jsx';

const ParentPortal = lazy(() => import('./ParentPortal.jsx'));
const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

async function apiFetch(path, options = {}) {
  const headers = { ...options.headers };
  const token = sessionStorage.getItem('nutricareToken');
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(`${API_BASE}${path}`, { ...options, headers });
  if (response.status === 401 && token) {
    window.dispatchEvent(new Event('nutricare-auth-expired'));
  }
  return response;
}

// Multi-language dictionary for child names (plus automatic phonetic transliteration for newly added names)
const CHILD_NAME_TRANSLATIONS = {
  'Aarav Rao': { English: 'Aarav Rao', 'ಕನ್ನಡ': 'ಆರವ್ ರಾವ್', 'हिन्दी': 'आरव राव' },
  'Diya Shetty': { English: 'Diya Shetty', 'ಕನ್ನಡ': 'ದಿಯಾ ಶೆಟ್ಟಿ', 'हिन्दी': 'दिया शेट्टी' },
  'Rohan Gowda': { English: 'Rohan Gowda', 'ಕನ್ನಡ': 'ರೋಹನ್ ಗೌಡ', 'हिन्दी': 'रोहन गौड़ा' },
  'Ananya Bhat': { English: 'Ananya Bhat', 'ಕನ್ನಡ': 'ಅನನ್ಯಾ ಭಟ್', 'हिन्दी': 'अनन्या भट' },
  'Karthik Nair': { English: 'Karthik Nair', 'ಕನ್ನಡ': 'ಕಾರ್ತಿಕ್ ನಾಯರ್', 'हिन्दी': 'कार्तिक नायर' },
  'Meera Kulkarni': { English: 'Meera Kulkarni', 'ಕನ್ನಡ': 'ಮೀರಾ ಕುಲಕರ್ಣಿ', 'हिन्दी': 'मीरा कुलकर्णी' },
  'Aarav': { English: 'Aarav', 'ಕನ್ನಡ': 'ಆರವ್', 'हिन्दी': 'आरव' },
  'Diya': { English: 'Diya', 'ಕನ್ನಡ': 'ದಿಯಾ', 'हिन्दी': 'दिया' },
  'Rohan': { English: 'Rohan', 'ಕನ್ನಡ': 'ರೋಹನ್', 'हिन्दी': 'रोहन' }
};

// Multi-language Meal Plans
const MEAL_DATABASE = {
  '0-2 Years': {
    'Vegetarian': [
      {
        breakfast: { English: 'Ragi Sari & Warm Milk', 'ಕನ್ನಡ': 'ರಾಗಿ ಸರಿ ಮತ್ತು ಬೆಚ್ಚಗಿನ ಹಾಲು', 'हिन्दी': 'रागी दलिया और गर्म दूध' },
        lunch: { English: 'Soft Moong Dal Khichdi with Ghee', 'ಕನ್ನಡ': 'ತುಪ್ಪದೊಂದಿಗೆ ಹೆಸರುಬೇಳೆ ಖಿಚಡಿ', 'हिन्दी': 'घी के साथ मूंग दाल खिचड़ी' },
        eveningSnack: { English: 'Mashed Banana & Steamed Apple', 'ಕನ್ನಡ': 'ಬಾಳೆಹಣ್ಣು ಮತ್ತು ಬೇಯಿಸಿದ ಸೇಬು', 'हिन्दी': 'मसला हुआ केला और उबला सेब' },
        calories: '650 kcal', protein: '18g'
      },
      {
        breakfast: { English: 'Wheat Suji Halwa & Milk', 'ಕನ್ನಡ': 'ಗೋಧಿ ರವೆ ಹಲ್ವಾ ಮತ್ತು ಹಾಲು', 'हिन्दी': 'सूजी का हलवा और दूध' },
        lunch: { English: 'Mashed Rice, Toor Dal & Carrot Puree', 'ಕನ್ನಡ': 'ಮೃದುವಾದ ಅನ್ನ, ತೊಗರಿಬೇಳೆ ಮತ್ತು ಕ್ಯಾರೆಟ್', 'हिन्दी': 'मसला हुआ चावल, तूर दाल और गाजर प्यूरी' },
        eveningSnack: { English: 'Papaya Mash & Ragi Malt', 'ಕನ್ನಡ': 'ಪಪ್ಪಾಯಿ ಹಣ್ಣು ಮತ್ತು ರಾಗಿ ಮಾಲ್ಟ್', 'हिन्दी': 'पपीता मैश और रागी माल्ट' },
        calories: '680 kcal', protein: '19g'
      },
      {
        breakfast: { English: 'Soft Idli Mash with Milk', 'ಕನ್ನಡ': 'ಹಾಲಿನೊಂದಿಗೆ ಮೃದುವಾದ ಇಡ್ಲಿ', 'हिन्दी': 'दूध के साथ नरम इडली मैश' },
        lunch: { English: 'Spinach Dal Khichdi with Ghee', 'ಕನ್ನಡ': 'ತುಪ್ಪದೊಂದಿಗೆ ಪಾಲಕ್ ದಾಲ್ ಖಿಚಡಿ', 'हिन्दी': 'घी के साथ पालक दाल खिचड़ी' },
        eveningSnack: { English: 'Chikoo Puree & Gram Porridge', 'ಕನ್ನಡ': 'ಸಪೋಟಾ ಹಣ್ಣು ಮತ್ತು ಹುರಿಗಡಲೆ ಗಂಜಿ', 'हिन्दी': 'चीकू प्यूरी और चना दलिया' },
        calories: '640 kcal', protein: '20g'
      }
    ],
    'Non-Vegetarian': [
      {
        breakfast: { English: 'Soft Scrambled Egg Yolk & Milk', 'ಕನ್ನಡ': 'ಬೇಯಿಸಿದ ಮೊಟ್ಟೆಯ ಹಳದಿ ಭಾಗ ಮತ್ತು ಹಾಲು', 'हिन्दी': 'अंडे की जर्दी और गर्म दूध' },
        lunch: { English: 'Mashed Rice with Chicken Broth & Dal', 'ಕನ್ನಡ': 'ಚಿಕನ್ ಸೂಪ್ ಮತ್ತು ಬೇಳೆ ಅನ್ನ', 'हिन्दी': 'चिकन सूप और दाल के साथ नरम चावल' },
        eveningSnack: { English: 'Stewed Pear & Ragi Malt', 'ಕನ್ನಡ': 'ಬೇಯಿಸಿದ ಮರಸೇಬು ಮತ್ತು ರಾಗಿ ಮಾಲ್ಟ್', 'हिन्दी': 'उबली नाशपाती और रागी माल्ट' },
        calories: '720 kcal', protein: '24g'
      },
      {
        breakfast: { English: 'Boiled Egg Mash & Ragi Sari', 'ಕನ್ನಡ': 'ಬೇಯಿಸಿದ ಮೊಟ್ಟೆ ಮತ್ತು ರಾಗಿ ಸರಿ', 'हिन्दी': 'उबला अंडा मैश और रागी दलिया' },
        lunch: { English: 'Soft Egg Khichdi with Ghee', 'ಕನ್ನಡ': 'ತುಪ್ಪದೊಂದಿಗೆ ಮೊಟ್ಟೆ ಖಿಚಡಿ', 'हिन्दी': 'घी के साथ नरम अंडा खिचड़ी' },
        eveningSnack: { English: 'Mashed Banana & Warm Milk', 'ಕನ್ನಡ': 'ಬಾಳೆಹಣ್ಣು ಮತ್ತು ಬೆಚ್ಚಗಿನ ಹಾಲು', 'हिन्दी': 'मसला हुआ केला और गर्म दूध' },
        calories: '700 kcal', protein: '23g'
      }
    ]
  },
  '3-5 Years': {
    'Vegetarian': [
      {
        breakfast: { English: 'Ragi Malt & Steamed Idli', 'ಕನ್ನಡ': 'ರಾಗಿ ಮಾಲ್ಟ್ ಮತ್ತು ಇಡ್ಲಿ', 'हिन्दी': 'रागी माल्ट और स्टीम्ड इडली' },
        lunch: { English: 'Bisi Bele Bath with Spinach & Curd', 'ಕನ್ನಡ': 'ಪಾಲಕ್ ಬಿಸಿ ಬೇಳೆ ಬಾತ್ ಮತ್ತು ಮೊಸರು', 'हिन्दी': 'पालक बिसी बेले भात और दही' },
        eveningSnack: { English: 'Sprouted Green Gram & Jaggery Chikki', 'ಕನ್ನಡ': 'ಮೊಳಕೆ ಕಾಳು ಮತ್ತು ಬೆಲ್ಲದ ಚಿಕ್ಕಿ', 'हिन्दी': 'अंकुरित मूंग और गुड़ की चिक्की' },
        calories: '1150 kcal', protein: '32g'
      },
      {
        breakfast: { English: 'Millet Upma & Warm Milk', 'ಕನ್ನಡ': 'ಸಿರಿಧಾನ್ಯ ಉಪ್ಪಿಟ್ಟು ಮತ್ತು ಹಾಲು', 'हिन्दी': 'मिलेट उपमा और गर्म दूध' },
        lunch: { English: 'Vegetable Pulao, Dal Tadka & Buttermilk', 'ಕನ್ನಡ': 'ವೆಜ್ ಪಲಾವ್, ದಾಲ್ ಮತ್ತು ಮಜ್ಜಿಗೆ', 'हिन्दी': 'वेज पुलाव, दाल तड़का और छाछ' },
        eveningSnack: { English: 'Boiled Groundnuts & Banana', 'ಕನ್ನಡ': 'ಬೇಯಿಸಿದ ಶೇಂಗಾ ಮತ್ತು ಬಾಳೆಹಣ್ಣು', 'हिन्दी': 'उबली मूंगफली और केला' },
        calories: '1180 kcal', protein: '30g'
      },
      {
        breakfast: { English: 'Poha with Peanuts & Milk', 'ಕನ್ನಡ': 'ಶೇಂಗಾ ಅವಲಕ್ಕಿ ಮತ್ತು ಹಾಲು', 'हिन्दी': 'मूंगफली पोहा और दूध' },
        lunch: { English: 'Rice, Moringa Sambar & Beetroot Palya', 'ಕನ್ನಡ': 'ಅನ್ನ, ನುಗ್ಗೆಕಾಯಿ ಸಾಂಬಾರ್ ಮತ್ತು ಬೀಟ್ರೂಟ್ ಪಲ್ಯ', 'हिन्दी': 'चावल, सहजन सांभर और चुकंदर की सब्जी' },
        eveningSnack: { English: 'Roasted Chana & Guava Slices', 'ಕನ್ನಡ': 'ಹುರಿಗಡಲೆ ಮತ್ತು ಸೀಬೆಹಣ್ಣು', 'हिन्दी': 'भुना चना और अमरूद' },
        calories: '1120 kcal', protein: '31g'
      }
    ],
    'Non-Vegetarian': [
      {
        breakfast: { English: 'Boiled Egg & Millet Upma', 'ಕನ್ನಡ': 'ಬೇಯಿಸಿದ ಮೊಟ್ಟೆ ಮತ್ತು ಸಿರಿಧಾನ್ಯ ಉಪ್ಪಿಟ್ಟು', 'हिन्दी': 'उबला अंडा और मिलेट उपमा' },
        lunch: { English: 'Rice, Palak Dal & Egg Curry', 'ಕನ್ನಡ': 'ಅನ್ನ, ಪಾಲಕ್ ದಾಲ್ ಮತ್ತು ಮೊಟ್ಟೆ ಸಾರು', 'हिन्दी': 'चावल, पालक दाल और अंडा करी' },
        eveningSnack: { English: 'Boiled Groundnuts & Banana', 'ಕನ್ನಡ': 'ಬೇಯಿಸಿದ ಶೇಂಗಾ ಮತ್ತು ಬಾಳೆಹಣ್ಣು', 'हिन्दी': 'उबली मूंगफली और केला' },
        calories: '1250 kcal', protein: '38g'
      },
      {
        breakfast: { English: 'Egg Omelette & Steamed Idli', 'ಕನ್ನಡ': 'ಮೊಟ್ಟೆ ಆಮ್ಲೆಟ್ ಮತ್ತು ಇಡ್ಲಿ', 'हिन्दी': 'अंडा आमलेट और इडली' },
        lunch: { English: 'Chicken Vegetable Pulao & Raita', 'ಕನ್ನಡ': 'ಚಿಕನ್ ತರಕಾರಿ ಪಲಾವ್ ಮತ್ತು ಮೊಸರು ಬಜ್ಜಿ', 'हिन्दी': 'चिकन वेज पुलाव और रायता' },
        eveningSnack: { English: 'Sprouted Moong & Jaggery Chikki', 'ಕನ್ನಡ': 'ಮೊಳಕೆ ಹೆಸರುಕಾಳು ಮತ್ತು ಬೆಲ್ಲದ ಚಿಕ್ಕಿ', 'हिन्दी': 'अंकुरित मूंग और गुड़ चिक्की' },
        calories: '1290 kcal', protein: '41g'
      }
    ]
  },
  '6+ Years': {
    'Vegetarian': [
      {
        breakfast: { English: 'Vegetable Upma & Milk', 'ಕನ್ನಡ': 'ತರಕಾರಿ ಉಪ್ಪಿಟ್ಟು ಮತ್ತು ಹಾಲು', 'हिन्दी': 'वेजिटेबल उपमा और दूध' },
        lunch: { English: 'Chapati, Mixed Veg Sagu & Sambar', 'ಕನ್ನಡ': 'ಚಪಾತಿ, ತರಕಾರಿ ಸಾಗು ಮತ್ತು ಅನ್ನ ಸಾಂಬಾರ್', 'हिन्दी': 'चपाती, मिक्स वेज सागू और सांभर' },
        eveningSnack: { English: 'Roasted Chana & Seasonal Fruit', 'ಕನ್ನಡ': 'ಹುರಿಗಡಲೆ ಮತ್ತು ಹಣ್ಣು', 'हिन्दी': 'भुना चना और मौसमी फल' },
        calories: '1450 kcal', protein: '40g'
      },
      {
        breakfast: { English: 'Ragi Dosa & Coconut Chutney', 'ಕನ್ನಡ': 'ರಾಗಿ ದೋಸೆ ಮತ್ತು ಕಾಯಿ ಚಟ್ನಿ', 'हिन्दी': 'रागी डोसा और नारियल चटनी' },
        lunch: { English: 'Lemon Rice, Toor Dal & Curd', 'ಕನ್ನಡ': 'ಚಿತ್ರಾನ್ನ, ತೊಗರಿಬೇಳೆ ಮತ್ತು ಮೊಸರು', 'हिन्दी': 'लेमन राइस, तूर दाल और दही' },
        eveningSnack: { English: 'Sweet Corn Sundal & Jaggery Chikki', 'ಕನ್ನಡ': 'ಜೋಳದ ಸುಂಡಲ್ ಮತ್ತು ಬೆಲ್ಲದ ಚಿಕ್ಕಿ', 'हिन्दी': 'स्वीट कॉर्न सुंदल और गुड़ चिक्की' },
        calories: '1480 kcal', protein: '39g'
      }
    ],
    'Non-Vegetarian': [
      {
        breakfast: { English: 'Egg Dosa & Coconut Chutney', 'ಕನ್ನಡ': 'ಮೊಟ್ಟೆ ದೋಸೆ ಮತ್ತು ಕಾಯಿ ಚಟ್ನಿ', 'हिन्दी': 'अंडा डोसा और नारियल चटनी' },
        lunch: { English: 'Rice, Egg Masala, Greens & Buttermilk', 'ಕನ್ನಡ': 'ಅನ್ನ, ಮೊಟ್ಟೆ ಮಸಾಲಾ, ಸೊಪ್ಪು ಮತ್ತು ಮಜ್ಜಿಗೆ', 'हिन्दी': 'चावल, अंडा मसाला, साग और छाछ' },
        eveningSnack: { English: 'Sprouts Salad & Groundnut Chikki', 'ಕನ್ನಡ': 'ಮೊಳಕೆ ಕಾಳು ಸಲಾಡ್ ಮತ್ತು ಶೇಂಗಾ ಚಿಕ್ಕಿ', 'हिन्दी': 'अंकुरित सलाद और मूंगफली चिक्की' },
        calories: '1580 kcal', protein: '48g'
      },
      {
        breakfast: { English: 'Boiled Eggs (2) & Wheat Upma', 'ಕನ್ನಡ': 'ಬೇಯಿಸಿದ ಮೊಟ್ಟೆ (2) ಮತ್ತು ಗೋಧಿ ಉಪ್ಪಿಟ್ಟು', 'हिन्दी': 'उबले अंडे (2) और गेहूं उपमा' },
        lunch: { English: 'Chapati, Chicken Curry & Jeera Rice', 'ಕನ್ನಡ': 'ಚಪಾತಿ, ಚಿಕನ್ ಕರಿ ಮತ್ತು ಜೀರಾ ರೈಸ್', 'हिन्दी': 'चपाती, चिकन करी और जीरा राइस' },
        eveningSnack: { English: 'Roasted Peanuts & Apple', 'ಕನ್ನಡ': 'ಹುರಿದ ಶೇಂಗಾ ಮತ್ತು ಸೇಬು', 'हिन्दी': 'भुनी मूंगफली और सेब' },
        calories: '1620 kcal', protein: '52g'
      }
    ]
  }
};

const SIX_MONTH_TREND = [
  { monthKey: 'Jun', weight: 12.2, height: 92, bmi: 14.4 },
  { monthKey: 'Jul', weight: 12.6, height: 93, bmi: 14.6 },
  { monthKey: 'Aug', weight: 13.0, height: 95, bmi: 14.5 },
  { monthKey: 'Sep', weight: 13.5, height: 96, bmi: 14.7 },
  { monthKey: 'Oct', weight: 13.9, height: 97, bmi: 14.8 },
  { monthKey: 'Nov', weight: 14.2, height: 98, bmi: 14.9 }
];

// Full UI Translation Dictionary
const TRANSLATIONS = {
  English: {
    brandSub: 'Nourish • Grow • Thrive',
    mascotTitle1: 'Healthy Children ❤️',
    mascotTitle2: 'Happy India',
    mascotSub: 'Every little step matters.',
    searchPlaceholder: 'Search child, meal, or information...',
    workerDefaultName: 'Anganwadi Worker',
    districtDefault: 'Karnataka',
    subtitle: 'Smart Nutrition for a Healthy Tomorrow',
    quote: '“Healthy Food, Happy Child” ❤️',
    selectRegion: '📍 Select Region',
    selectLanguage: '🌐 Select Language',
    allRegions: 'All Regions (Karnataka)',
    regions: { All: 'All Regions (Karnataka)', Bangalore: 'Bangalore', Karkala: 'Karkala', Mysuru: 'Mysuru' },
    genders: { Male: 'Male', Female: 'Female' },
    diets: { Vegetarian: 'Vegetarian', 'Non-Vegetarian': 'Non-Vegetarian', Allergic: 'Allergic' },
    statuses: { Healthy: 'Healthy', Underweight: 'Underweight', 'Severe Malnutrition': 'Severe Malnutrition', Overweight: 'Overweight' },
    ageGroups: { '0-2 Years': '0 - 2 Years', '3-5 Years': '3 - 5 Years', '6+ Years': '6+ Years' },
    months: { Jun: 'Jun', Jul: 'Jul', Aug: 'Aug', Sep: 'Sep', Oct: 'Oct', Nov: 'Nov' },
    days: { Mon: 'Mon', Tue: 'Tue', Wed: 'Wed', Thu: 'Thu', Fri: 'Fri', Sat: 'Sat', Sun: 'Sun' },
    units: { kg: 'kg', cm: 'cm', yrs: 'yrs', bmi: 'BMI' },

    // Sidebar & Tabs
    dashboard: 'Dashboard',
    childMgmt: 'Child Management',
    records: 'Nutrition Records',
    mealPlanner: 'Smart Meal Planner',
    awarenessCentre: 'Awareness Centre',
    reports: 'Reports & Analytics',
    settings: 'Settings',

    // KPI Cards
    totalChildren: 'Total Children',
    registeredChildren: 'Registered children',
    mealPlans: 'Meal Plans Created',
    thisMonth: 'This month',
    nutritionHealth: 'Nutrition Health',
    healthyGrowthCount: 'Healthy growth count',
    awareness: 'Awareness Resources',
    icdsGuidesCount: '+ 6 ICDS Guides',

    // Row 3 Cards
    nutritionOverview: 'Nutrition Overview',
    addRecordBtn: '+ Add Record',
    avgWeight: 'Avg Weight (kg)',
    avgBmi: 'Avg BMI',
    ageGroupDist: 'Age Group Distribution',
    childrenLabel: 'Children',
    growthMonitoring: 'Growth Monitoring',
    ageLabel: 'Age',
    weightLabel: 'Weight',
    heightLabel: 'Height',
    whoStandard: 'WHO Growth Standard:',
    measurementPending: 'Measurement pending',
    logNow: '+ Log Now',

    // Row 4 Cards
    openFull: 'Open Full →',
    newPlanBanner: '✓ Generated and saved as draft',
    generatePlanBtn: 'Generate Plan ✨',
    generatingBtn: 'Generating...',
    breakfast: 'Breakfast',
    lunch: 'Lunch',
    snack: 'Snack',
    nutritionAlerts: 'Nutrition Alerts',
    viewAll: 'View All →',
    lowWeightAlerts: 'Low weight alerts',
    childrenWithoutRecords: 'Children without records',
    healthyGrowth: 'Healthy growth',
    pendingLabel: 'pending',
    browseAll: 'Browse All →',
    healthyFoodTitle: 'Healthy Food',
    healthyFoodSub: 'Ragi & Iron Diet',
    hygieneTitle: 'Hygiene Habits',
    hygieneSub: 'WASH Protocol',
    activeTitle: 'Active Lifestyle',
    activeSub: 'Daily Play',

    // Row 5 Cards
    foodPreferences: 'Food Preferences',
    attendanceMeals: 'Attendance & Meals',
    thisWeek: 'This Week',
    aiInsightsTitle: 'AI Nutrition Insights',
    aiInsight1: (count) => `✨ ${count} children need high-protein Ragi & Dal`,
    aiInsight2: (count) => `✨ ${count} children on optimal WHO curve`,
    viewAnalytics: 'View Analytics →',
    quickActions: '⚡ Quick Actions',
    qaAddChild: 'Add Child',
    qaUpdateBmi: 'Update BMI',
    qaExportCsv: 'Export CSV',
    qaIcdsHelp: 'ICDS Help',

    // Tab 2: Child Management
    registerNewChild: 'Register New Child',
    childNamePlaceholder: 'Child Full Name',
    saveChildBtn: 'Save Child',
    registeredListTitle: 'Registered Anganwadi Children',
    thId: 'ID',
    thName: 'Name',
    thAge: 'Age',
    thGender: 'Gender',
    thDiet: 'Diet Preference',
    thRegion: 'Region',
    thAction: 'Action',

    // Tab 3: Nutrition Records
    logMeasurementTitle: 'Log Growth & BMI Measurement',
    weightPlaceholder: 'Weight (kg) e.g. 13.5',
    heightPlaceholder: 'Height (cm) e.g. 92.0',
    calcSaveBtn: 'Calculate BMI & Save',
    historyTitle: 'Nutrition & Growth History',
    thStatus: 'Status',
    thRecordedOn: 'Recorded On',

    // Tab 4: Smart Meal Planner
    icdsPlannerTitle: 'ICDS Smart Meal Planner',
    icdsPlannerSub: 'Generate balanced Anganwadi daily nutrition charts by age and diet',
    morningBreakfast: 'Morning Breakfast',
    midDayLunch: 'Mid-Day Meal (Lunch)',
    eveningSnackTitle: 'Evening Supplementary Snack',
    nutritionalTarget: 'Nutritional Target',
    dailyEnergy: '🔥 Daily Energy:',
    proteinAllowance: '💪 Protein Allowance:',
    poshanCompliant: '✅ ICDS POSHAN 2.0 Compliant',

    // Tab 5: Awareness Articles
    articles: [
      { title: 'Iron & Protein Rich Foods for Toddlers', tag: 'Nutrition', emoji: '🥗', desc: 'Include Ragi malt, sprouted green gram, jaggery chikki, and leafy greens daily to prevent childhood anemia.' },
      { title: 'Handwashing & Clean Water Practices', tag: 'Hygiene', emoji: '🧼', desc: 'Ensure children wash hands with soap before mid-day meals and after outdoor play to prevent infections.' },
      { title: 'POSHAN Abhiyaan Growth Tracking', tag: 'ICDS Guidelines', emoji: '📏', desc: 'Record monthly weight and height accurately to detect early signs of SAM (Severe Acute Malnutrition).' },
      { title: 'Immunization & Vitamin A Schedule', tag: 'Healthcare', emoji: '💉', desc: 'Coordinate with local ASHA & ANM workers for biannual Vitamin A supplementation and deworming.' },
      { title: 'Dietary Diversity for 0-2 Year Infants', tag: 'Complementary Feeding', emoji: '🍼', desc: 'Introduce mashed pulses, ghee, and soft seasonal fruits alongside continued breastfeeding after 6 months.' },
      { title: 'Active Outdoor Play & Motor Skills', tag: 'Child Development', emoji: '⚽', desc: 'Conduct 45 minutes of structured group play daily to support bone density and motor coordination.' }
    ],

    // Tab 6: Reports
    monthlyReportTitle: 'Monthly Anganwadi Nutrition Report',
    monthlyReportSub: 'Summary metrics ready for ICDS supervisor submission',
    downloadCsvBtn: 'Download CSV Report',
    totalEnrolled: 'Total Enrolled',
    healthyGrowthRate: 'Healthy Growth Rate',
    malnutritionAlerts: 'Malnutrition Alerts',

    // Tab 7: Settings
    settingsTitle: 'Anganwadi Worker & Center Settings',
    workerNameLabel: 'Worker Name',
    centerCodeLabel: 'Anganwadi Center Code',
    districtStateLabel: 'District / State',
    saveSettingsBtn: 'Save Settings',
    settingsSavedMsg: '✓ Settings updated successfully!',

    // Footer
    footerDept: 'Department of Women & Child Development, Govt. of Karnataka',
    footerTagline: '🌱 Together for a Healthier Generation'
  },

  'ಕನ್ನಡ': {
    brandSub: 'ಪೋಷಣೆ • ಬೆಳವಣಿಗೆ • ಸಮೃದ್ಧಿ',
    mascotTitle1: 'ಆರೋಗ್ಯವಂತ ಮಕ್ಕಳು ❤️',
    mascotTitle2: 'ಸಂತೋಷದ ಭಾರತ',
    mascotSub: 'ಪ್ರತಿಯೊಂದು ಸಣ್ಣ ಹೆಜ್ಜೆಯೂ ಮುಖ್ಯ.',
    searchPlaceholder: 'ಮಗು, ಆಹಾರ ಅಥವಾ ಮಾಹಿತಿಯನ್ನು ಹುಡುಕಿ...',
    workerDefaultName: 'ಅಂಗನವಾಡಿ ಕಾರ್ಯಕರ್ತೆ',
    districtDefault: 'ಕರ್ನಾಟಕ',
    subtitle: 'ಆರೋಗ್ಯಕರ ನಾಳೆಗಾಗಿ ಸ್ಮಾರ್ಟ್ ಪೋಷಣೆ',
    quote: '“ಆರೋಗ್ಯಕರ ಆಹಾರ, ಸಂತೋಷದ ಮಗು” ❤️',
    selectRegion: '📍 ಪ್ರದೇಶವನ್ನು ಆಯ್ಕೆಮಾಡಿ',
    selectLanguage: '🌐 ಭಾಷೆಯನ್ನು ಆಯ್ಕೆಮಾಡಿ',
    allRegions: 'ಎಲ್ಲಾ ಪ್ರದೇಶಗಳು (ಕರ್ನಾಟಕ)',
    regions: { All: 'ಎಲ್ಲಾ ಪ್ರದೇಶಗಳು (ಕರ್ನಾಟಕ)', Bangalore: 'ಬೆಂಗಳೂರು', Karkala: 'ಕಾರ್ಕಳ', Mysuru: 'ಮೈಸೂರು' },
    genders: { Male: 'ಗಂಡು', Female: 'ಹೆಣ್ಣು' },
    diets: { Vegetarian: 'ಸಸ್ಯಹಾರಿ', 'Non-Vegetarian': 'ಮಾಂಸಾಹಾರಿ', Allergic: 'ಅಲರ್ಜಿ ಇರುವವರು' },
    statuses: { Healthy: 'ಆರೋಗ್ಯಕರ', Underweight: 'ಕಡಿಮೆ ತೂಕ', 'Severe Malnutrition': 'ತೀವ್ರ ಅಪೌಷ್ಟಿಕತೆ', Overweight: 'ಅಧಿಕ ತೂಕ' },
    ageGroups: { '0-2 Years': '0 - 2 ವರ್ಷಗಳು', '3-5 Years': '3 - 5 ವರ್ಷಗಳು', '6+ Years': '6+ ವರ್ಷಗಳು' },
    months: { Jun: 'ಜೂನ್', Jul: 'ಜುಲೈ', Aug: 'ಆಗಸ್ಟ್', Sep: 'ಸೆಪ್ಟೆಂ', Oct: 'ಅಕ್ಟೋ', Nov: 'ನವೆಂ' },
    days: { Mon: 'ಸೋಮ', Tue: 'ಮಂಗಳ', Wed: 'ಬುಧ', Thu: 'ಗುರು', Fri: 'ಶುಕ್ರ', Sat: 'ಶನಿ', Sun: 'ಭಾನು' },
    units: { kg: 'ಕೆ.ಜಿ', cm: 'ಸೆಂ.ಮೀ', yrs: 'ವರ್ಷ', bmi: 'ಬಿಎಂಐ' },

    // Sidebar & Tabs
    dashboard: 'ಡ್ಯಾಶ್‌ಬೋರ್ಡ್',
    childMgmt: 'ಮಕ್ಕಳ ನಿರ್ವಹಣೆ',
    records: 'ಪೌಷ್ಟಿಕಾಂಶ ದಾಖಲೆಗಳು',
    mealPlanner: 'ಸ್ಮಾರ್ಟ್ ಆಹಾರ ಯೋಜಕ',
    awarenessCentre: 'ಜಾಗೃತಿ ಕೇಂದ್ರ',
    reports: 'ವರದಿಗಳು ಮತ್ತು ವಿಶ್ಲೇಷಣೆ',
    settings: 'ಸೆಟ್ಟಿಂಗ್‌ಗಳು',

    // KPI Cards
    totalChildren: 'ಒಟ್ಟು ಮಕ್ಕಳು',
    registeredChildren: 'ನೋಂದಾಯಿತ ಮಕ್ಕಳು',
    mealPlans: 'ರಚಿಸಲಾದ ಆಹಾರ ಯೋಜನೆಗಳು',
    thisMonth: 'ಈ ತಿಂಗಳು',
    nutritionHealth: 'ಪೌಷ್ಟಿಕಾಂಶ ಆರೋಗ್ಯ',
    healthyGrowthCount: 'ಆರೋಗ್ಯಕರ ಬೆಳವಣಿಗೆ ಸಂಖ್ಯೆ',
    awareness: 'ಜಾಗೃತಿ ಸಂಪನ್ಮೂಲಗಳು',
    icdsGuidesCount: '+ 6 ಐಸಿಡಿಎಸ್ ಮಾರ್ಗದರ್ಶಿಗಳು',

    // Row 3 Cards
    nutritionOverview: 'ಪೌಷ್ಟಿಕಾಂಶ ಅವಲೋಕನ',
    addRecordBtn: '+ ದಾಖಲೆ ಸೇರಿಸಿ',
    avgWeight: 'ಸರಾಸರಿ ತೂಕ (ಕೆ.ಜಿ)',
    avgBmi: 'ಸರಾಸರಿ ಬಿಎಂಐ',
    ageGroupDist: 'ವಯೋಮಾನದ ವಿಂಗಡಣೆ',
    childrenLabel: 'ಮಕ್ಕಳು',
    growthMonitoring: 'ಬೆಳವಣಿಗೆಯ ಮೇಲ್ವಿಚಾರಣೆ',
    ageLabel: 'ವಯಸ್ಸು',
    weightLabel: 'ತೂಕ',
    heightLabel: 'ಎತ್ತರ',
    whoStandard: 'WHO ಬೆಳವಣಿಗೆ ಮಾನದಂಡ:',
    measurementPending: 'ಅಳತೆ ಬಾಕಿಯಿದೆ',
    logNow: '+ ಈಗ ದಾಖಲಿಸಿ',

    // Row 4 Cards
    openFull: 'ಪೂರ್ಣ ತೆರೆಯಿರಿ →',
    newPlanBanner: '✓ ರಚಿಸಿ ಕರಡು ರೂಪದಲ್ಲಿ ಉಳಿಸಲಾಗಿದೆ',
    generatePlanBtn: 'ಯೋಜನೆ ರಚಿಸಿ ✨',
    generatingBtn: 'ರಚಿಸಲಾಗುತ್ತಿದೆ...',
    breakfast: 'ಉಪಹಾರ',
    lunch: 'ಮಧ್ಯಾಹ್ನದ ಊಟ',
    snack: 'ಸಂಜೆಯ ತಿಂಡಿ',
    nutritionAlerts: 'ಪೌಷ್ಟಿಕಾಂಶ ಎಚ್ಚರಿಕೆಗಳು',
    viewAll: 'ಎಲ್ಲವನ್ನೂ ವೀಕ್ಷಿಸಿ →',
    lowWeightAlerts: 'ಕಡಿಮೆ ತೂಕದ ಎಚ್ಚರಿಕೆಗಳು',
    childrenWithoutRecords: 'ದಾಖಲೆ ಇಲ್ಲದ ಮಕ್ಕಳು',
    healthyGrowth: 'ಆರೋಗ್ಯಕರ ಬೆಳವಣಿಗೆ',
    pendingLabel: 'ಬಾಕಿಯಿದೆ',
    browseAll: 'ಎಲ್ಲವನ್ನೂ ನೋಡಿ →',
    healthyFoodTitle: 'ಆರೋಗ್ಯಕರ ಆಹಾರ',
    healthyFoodSub: 'ರಾಗಿ ಮತ್ತು ಕಬ್ಬಿಣಾಂಶ ಆಹಾರ',
    hygieneTitle: 'ನೈರ್ಮಲ್ಯ ಅಭ್ಯಾಸಗಳು',
    hygieneSub: 'ಸ್ವಚ್ಛತಾ ಕ್ರಮಗಳು',
    activeTitle: 'ಸಕ್ರಿಯ ಜೀವನಶೈಲಿ',
    activeSub: 'ದೈನಂದಿನ ಆಟ',

    // Row 5 Cards
    foodPreferences: 'ಆಹಾರದ ಆದ್ಯತೆಗಳು',
    attendanceMeals: 'ಹಾಜರಾತಿ ಮತ್ತು ಆಹಾರ',
    thisWeek: 'ಈ ವಾರ',
    aiInsightsTitle: 'AI ಪೌಷ್ಟಿಕಾಂಶ ಒಳನೋಟಗಳು',
    aiInsight1: (count) => `✨ ${count} ಮಕ್ಕಳಿಗೆ ಹೆಚ್ಚಿನ ಪ್ರೋಟೀನ್ ರಾಗಿ ಮತ್ತು ಬೇಳೆ ಅಗತ್ಯವಿದೆ`,
    aiInsight2: (count) => `✨ ${count} ಮಕ್ಕಳು ಉತ್ತಮ WHO ಬೆಳವಣಿಗೆಯಲ್ಲಿದ್ದಾರೆ`,
    viewAnalytics: 'ವಿಶ್ಲೇಷಣೆ ವೀಕ್ಷಿಸಿ →',
    quickActions: '⚡ ತ್ವರಿತ ಕಾರ್ಯಗಳು',
    qaAddChild: 'ಮಗು ಸೇರಿಸಿ',
    qaUpdateBmi: 'ಬಿಎಂಐ ನವೀಕರಿಸಿ',
    qaExportCsv: 'CSV ಡೌನ್‌ಲೋಡ್',
    qaIcdsHelp: 'ICDS ಸಹಾಯ',

    // Tab 2: Child Management
    registerNewChild: 'ಹೊಸ ಮಗುವನ್ನು ನೋಂದಾಯಿಸಿ',
    childNamePlaceholder: 'ಮಗುವಿನ ಪೂರ್ಣ ಹೆಸರು',
    saveChildBtn: 'ಮಗುವನ್ನು ಉಳಿಸಿ',
    registeredListTitle: 'ನೋಂದಾಯಿತ ಅಂಗನವಾಡಿ ಮಕ್ಕಳು',
    thId: 'ಗುರುತು ಸಂಖ್ಯೆ',
    thName: 'ಹೆಸರು',
    thAge: 'ವಯಸ್ಸು',
    thGender: 'ಲಿಂಗ',
    thDiet: 'ಆಹಾರ ಆದ್ಯತೆ',
    thRegion: 'ಪ್ರದೇಶ',
    thAction: 'ಕ್ರಮ',

    // Tab 3: Nutrition Records
    logMeasurementTitle: 'ಬೆಳವಣಿಗೆ ಮತ್ತು ಬಿಎಂಐ (BMI) ದಾಖಲಿಸಿ',
    weightPlaceholder: 'ತೂಕ (ಕೆ.ಜಿ) ಉದಾ: 13.5',
    heightPlaceholder: 'ಎತ್ತರ (ಸೆಂ.ಮೀ) ಉದಾ: 92.0',
    calcSaveBtn: 'BMI ಲೆಕ್ಕಹಾಕಿ ಮತ್ತು ಉಳಿಸಿ',
    historyTitle: 'ಪೌಷ್ಟಿಕಾಂಶ ಮತ್ತು ಬೆಳವಣಿಗೆಯ ಇತಿಹಾಸ',
    thStatus: 'ಸ್ಥಿತಿ',
    thRecordedOn: 'ದಾಖಲಿಸಿದ ದಿನಾಂಕ',

    // Tab 4: Smart Meal Planner
    icdsPlannerTitle: 'ಐಸಿಡಿಎಸ್ (ICDS) ಸ್ಮಾರ್ಟ್ ಆಹಾರ ಯೋಜಕ',
    icdsPlannerSub: 'ವಯಸ್ಸು ಮತ್ತು ಆಹಾರ ಪದ್ಧತಿಗೆ ಅನುಗುಣವಾಗಿ ಸಮತೋಲಿತ ಅಂಗನವಾಡಿ ಆಹಾರ ಪಟ್ಟಿ ರಚಿಸಿ',
    morningBreakfast: 'ಬೆಳಗಿನ ಉಪಹಾರ',
    midDayLunch: 'ಮಧ್ಯಾಹ್ನದ ಬಿಸಿ ಊಟ',
    eveningSnackTitle: 'ಸಂಜೆಯ ಪೂರಕ ತಿಂಡಿ',
    nutritionalTarget: 'ಪೌಷ್ಟಿಕಾಂಶದ ಗುರಿ',
    dailyEnergy: '🔥 ದೈನಂದಿನ ಶಕ್ತಿ:',
    proteinAllowance: '💪 ಪ್ರೋಟೀನ್ ಪ್ರಮಾಣ:',
    poshanCompliant: '✅ ICDS ಪೋಷಣ್ 2.0 ಅನುಮೋದಿತ',

    // Tab 5: Awareness Articles
    articles: [
      { title: 'ಮಕ್ಕಳಿಗಾಗಿ ಕಬ್ಬಿಣ ಮತ್ತು ಪ್ರೋಟೀನ್ ಯುಕ್ತ ಆಹಾರಗಳು', tag: 'ಪೋಷಣೆ', emoji: '🥗', desc: 'ರಕ್ತಹೀನತೆ ತಡೆಯಲು ಪ್ರತಿದಿನ ರಾಗಿ ಮಾಲ್ಟ್, ಮೊಳಕೆ ಹೆಸರುಕಾಳು, ಬೆಲ್ಲದ ಚಿಕ್ಕಿ ಮತ್ತು ಸೊಪ್ಪುಗಳನ್ನು ನೀಡಿ.' },
      { title: 'ಕೈ ತೊಳೆಯುವುದು ಮತ್ತು ಶುದ್ಧ ನೀರಿನ ಅಭ್ಯಾಸ', tag: 'ನೈರ್ಮಲ್ಯ', emoji: '🧼', desc: 'ಸೋಂಕುಗಳನ್ನು ತಡೆಯಲು ಊಟಕ್ಕೆ ಮೊದಲು ಮತ್ತು ಆಟದ ನಂತರ ಮಕ್ಕಳು ಸೋಪಿನಿಂದ ಕೈ ತೊಳೆಯುವುದನ್ನು ಖಚಿತಪಡಿಸಿಕೊಳ್ಳಿ.' },
      { title: 'ಪೋಷಣ್ ಅಭಿಯಾನ ಬೆಳವಣಿಗೆಯ ಮೇಲ್ವಿಚಾರಣೆ', tag: 'ICDS ಮಾರ್ಗಸೂಚಿಗಳು', emoji: '📏', desc: 'ತೀವ್ರ ಅಪೌಷ್ಟಿಕತೆಯ (SAM) ಆರಂಭಿಕ ಲಕ್ಷಣಗಳನ್ನು ಪತ್ತೆಹಚ್ಚಲು ಪ್ರತಿ ತಿಂಗಳು ತೂಕ ಮತ್ತು ಎತ್ತರವನ್ನು ನಿಖರವಾಗಿ ದಾಖಲಿಸಿ.' },
      { title: 'ಲಸಿಕೆ ಮತ್ತು ವಿಟಮಿನ್ ಎ ವೇಳಾಪಟ್ಟಿ', tag: 'ಆರೋಗ್ಯ ರಕ್ಷಣೆ', emoji: '💉', desc: 'ವರ್ಷಕ್ಕೆ ಎರಡು ಬಾರಿ ವಿಟಮಿನ್ ಎ ಹನಿ ಮತ್ತು ಜಂತುಹುಳು ನಿವಾರಣೆಗೆ ಆಶಾ ಕಾರ್ಯಕರ್ತೆಯರೊಂದಿಗೆ ಸಮನ್ವಯ ಸಾಧಿಸಿ.' },
      { title: '0-2 ವರ್ಷದ ಶಿಶುಗಳಿಗೆ ಪೂರಕ ಆಹಾರ', tag: 'ಶಿಶು ಆಹಾರ', emoji: '🍼', desc: '6 ತಿಂಗಳ ನಂತರ ಎದೆಹಾಲಿನ ಜೊತೆಗೆ ಮೃದುವಾದ ಬೇಳೆ ಅನ್ನ, ತುಪ್ಪ ಮತ್ತು ಹಣ್ಣುಗಳನ್ನು ಪರಿಚಯಿಸಿ.' },
      { title: 'ಹೊರಾಂಗಣ ಆಟ ಮತ್ತು ದೈಹಿಕ ಬೆಳವಣಿಗೆ', tag: 'ಮಕ್ಕಳ ವಿಕಸನ', emoji: '⚽', desc: 'ಮೂಳೆಗಳ ಬಲ ಮತ್ತು ದೈಹಿಕ ಸಮನ್ವಯಕ್ಕಾಗಿ ಪ್ರತಿದಿನ 45 ನಿಮಿಷಗಳ ಗುಂಪು ಆಟಗಳನ್ನು ನಡೆಸಿ.' }
    ],

    // Tab 6: Reports
    monthlyReportTitle: 'ಮಾಸಿಕ ಅಂಗನವಾಡಿ ಪೌಷ್ಟಿಕಾಂಶ ವರದಿ',
    monthlyReportSub: 'ICDS ಮೇಲ್ವಿಚಾರಕರಿಗೆ ಸಲ್ಲಿಸಲು ಸಿದ್ಧವಿರುವ ಸಾರಾಂಶ ವರದಿ',
    downloadCsvBtn: 'CSV ವರದಿ ಡೌನ್‌ಲೋಡ್ ಮಾಡಿ',
    totalEnrolled: 'ಒಟ್ಟು ದಾಖಲಾತಿ',
    healthyGrowthRate: 'ಆರೋಗ್ಯಕರ ಬೆಳವಣಿಗೆ ದರ',
    malnutritionAlerts: 'ಅಪೌಷ್ಟಿಕತೆ ಎಚ್ಚರಿಕೆಗಳು',

    // Tab 7: Settings
    settingsTitle: 'ಅಂಗನವಾಡಿ ಕಾರ್ಯಕರ್ತೆ ಮತ್ತು ಕೇಂದ್ರದ ಸೆಟ್ಟಿಂಗ್‌ಗಳು',
    workerNameLabel: 'ಕಾರ್ಯಕರ್ತೆಯ ಹೆಸರು',
    centerCodeLabel: 'ಅಂಗನವಾಡಿ ಕೇಂದ್ರದ ಕೋಡ್',
    districtStateLabel: 'ಜಿಲ್ಲೆ / ರಾಜ್ಯ',
    saveSettingsBtn: 'ಸೆಟ್ಟಿಂಗ್‌ಗಳನ್ನು ಉಳಿಸಿ',
    settingsSavedMsg: '✓ ಸೆಟ್ಟಿಂಗ್‌ಗಳನ್ನು ಯಶಸ್ವಿಯಾಗಿ ನವೀಕರಿಸಲಾಗಿದೆ!',

    // Footer
    footerDept: 'ಮಹಿಳಾ ಮತ್ತು ಮಕ್ಕಳ ಅಭಿವೃದ್ಧಿ ಇಲಾಖೆ, ಕರ್ನಾಟಕ ಸರ್ಕಾರ',
    footerTagline: '🌱 ಆರೋಗ್ಯವಂತ ಪೀಳಿಗೆಗಾಗಿ ಒಟ್ಟಾಗಿ ಶ್ರಮಿಸೋಣ'
  },

  'हिन्दी': {
    brandSub: 'पोषण • विकास • समृद्धि',
    mascotTitle1: 'स्वस्थ बच्चे ❤️',
    mascotTitle2: 'खुशहाल भारत',
    mascotSub: 'हर छोटा कदम मायने रखता है।',
    searchPlaceholder: 'बच्चा, भोजन या जानकारी खोजें...',
    workerDefaultName: 'आंगनवाड़ी कार्यकर्ता',
    districtDefault: 'कर्नाटक',
    subtitle: 'स्वस्थ कल के लिए स्मार्ट पोषण',
    quote: '“स्वस्थ भोजन, खुशहाल बच्चा” ❤️',
    selectRegion: '📍 क्षेत्र चुनें',
    selectLanguage: '🌐 भाषा चुनें',
    allRegions: 'सभी क्षेत्र (कर्नाटक)',
    regions: { All: 'सभी क्षेत्र (कर्नाटक)', Bangalore: 'बेंगलुरु', Karkala: 'कारकला', Mysuru: 'मैसूरु' },
    genders: { Male: 'लड़का', Female: 'लड़की' },
    diets: { Vegetarian: 'शाकाहारी', 'Non-Vegetarian': 'मांसाहारी', Allergic: 'एलर्जी युक्त' },
    statuses: { Healthy: 'स्वस्थ', Underweight: 'कम वज़न', 'Severe Malnutrition': 'गंभीर कुपोषण', Overweight: 'अधिक वज़न' },
    ageGroups: { '0-2 Years': '0 - 2 वर्ष', '3-5 Years': '3 - 5 वर्ष', '6+ Years': '6+ वर्ष' },
    months: { Jun: 'जून', Jul: 'जुलाई', Aug: 'अगस्त', Sep: 'सितं', Oct: 'अक्टू', Nov: 'नवं' },
    days: { Mon: 'सोम', Tue: 'मंगल', Wed: 'बुध', Thu: 'गुरु', Fri: 'शुक्र', Sat: 'शनि', Sun: 'रवि' },
    units: { kg: 'कि.ग्रा', cm: 'से.मी', yrs: 'वर्ष', bmi: 'बीएमआई' },

    // Sidebar & Tabs
    dashboard: 'डैशबोर्ड',
    childMgmt: 'बाल प्रबंधन',
    records: 'पोषण रिकॉर्ड',
    mealPlanner: 'स्मार्ट भोजन योजनाकार',
    awarenessCentre: 'जागरूकता केंद्र',
    reports: 'रिपोर्ट और विश्लेषण',
    settings: 'सेटिंग्स',

    // KPI Cards
    totalChildren: 'कुल बच्चे',
    registeredChildren: 'पंजीकृत बच्चे',
    mealPlans: 'भोजन योजनाएं बनाई गईं',
    thisMonth: 'इस महीने',
    nutritionHealth: 'पोषण स्वास्थ्य',
    healthyGrowthCount: 'स्वस्थ विकास संख्या',
    awareness: 'जागरूकता संसाधन',
    icdsGuidesCount: '+ 6 आईसीडीएस गाइड',

    // Row 3 Cards
    nutritionOverview: 'पोषण अवलोकन',
    addRecordBtn: '+ रिकॉर्ड जोड़ें',
    avgWeight: 'औसत वज़न (कि.ग्रा)',
    avgBmi: 'औसत बीएमआई',
    ageGroupDist: 'आयु वर्ग वितरण',
    childrenLabel: 'बच्चे',
    growthMonitoring: 'विकास की निगरानी',
    ageLabel: 'आयु',
    weightLabel: 'वज़न',
    heightLabel: 'लंबाई',
    whoStandard: 'WHO विकास मानक:',
    measurementPending: 'माप लंबित है',
    logNow: '+ अभी दर्ज करें',

    // Row 4 Cards
    openFull: 'पूरा खोलें →',
    newPlanBanner: '✓ बनाई गई और मसौदे में सहेजी गई',
    generatePlanBtn: 'योजना बनाएं ✨',
    generatingBtn: 'बनाया जा रहा है...',
    breakfast: 'नाश्ता',
    lunch: 'दोपहर का भोजन',
    snack: 'शाम का नाश्ता',
    nutritionAlerts: 'पोषण अलर्ट',
    viewAll: 'सभी देखें →',
    lowWeightAlerts: 'कम वज़न अलर्ट',
    childrenWithoutRecords: 'बिना रिकॉर्ड वाले बच्चे',
    healthyGrowth: 'स्वस्थ विकास',
    pendingLabel: 'लंबित',
    browseAll: 'सभी देखें →',
    healthyFoodTitle: 'पौष्टिक आहार',
    healthyFoodSub: 'रागी और आयरन आहार',
    hygieneTitle: 'स्वच्छता आदतें',
    hygieneSub: 'हाथ धुलाई नियम',
    activeTitle: 'सक्रिय जीवनशैली',
    activeSub: 'दैनिक खेलकूद',

    // Row 5 Cards
    foodPreferences: 'भोजन प्राथमिकताएं',
    attendanceMeals: 'उपस्थिति और भोजन',
    thisWeek: 'इस सप्ताह',
    aiInsightsTitle: 'AI पोषण अंतर्दृष्टि',
    aiInsight1: (count) => `✨ ${count} बच्चों को उच्च-प्रोटीन रागी और दाल की आवश्यकता है`,
    aiInsight2: (count) => `✨ ${count} बच्चे इष्टतम WHO विकास वक्र पर हैं`,
    viewAnalytics: 'विश्लेषण देखें →',
    quickActions: '⚡ त्वरित कार्य',
    qaAddChild: 'बच्चा जोड़ें',
    qaUpdateBmi: 'बीएमआई अपडेट',
    qaExportCsv: 'CSV डाउनलोड',
    qaIcdsHelp: 'ICDS सहायता',

    // Tab 2: Child Management
    registerNewChild: 'नए बच्चे का पंजीकरण करें',
    childNamePlaceholder: 'बच्चे का पूरा नाम',
    saveChildBtn: 'बच्चा सेव करें',
    registeredListTitle: 'पंजीकृत आंगनवाड़ी बच्चे',
    thId: 'आईडी',
    thName: 'नाम',
    thAge: 'आयु',
    thGender: 'लिंग',
    thDiet: 'आहार प्राथमिकता',
    thRegion: 'क्षेत्र',
    thAction: 'कार्रवाई',

    // Tab 3: Nutrition Records
    logMeasurementTitle: 'विकास और बीएमआई (BMI) माप दर्ज करें',
    weightPlaceholder: 'वज़न (कि.ग्रा) उदा. 13.5',
    heightPlaceholder: 'लंबाई (से.मी) उदा. 92.0',
    calcSaveBtn: 'BMI गणना करें और सेव करें',
    historyTitle: 'पोषण और विकास इतिहास',
    thStatus: 'स्थिति',
    thRecordedOn: 'दर्ज तिथि',

    // Tab 4: Smart Meal Planner
    icdsPlannerTitle: 'आईसीडीएस (ICDS) स्मार्ट भोजन योजनाकार',
    icdsPlannerSub: 'आयु और आहार के अनुसार संतुलित आंगनवाड़ी दैनिक पोषण चार्ट बनाएं',
    morningBreakfast: 'सुबह का नाश्ता',
    midDayLunch: 'दोपहर का भोजन (लंच)',
    eveningSnackTitle: 'शाम का पूरक नाश्ता',
    nutritionalTarget: 'पोषण लक्ष्य',
    dailyEnergy: '🔥 दैनिक ऊर्जा:',
    proteinAllowance: '💪 प्रोटीन मात्रा:',
    poshanCompliant: '✅ ICDS पोषण 2.0 अनुपालित',

    // Tab 5: Awareness Articles
    articles: [
      { title: 'बच्चों के लिए आयरन और प्रोटीन युक्त आहार', tag: 'पोषण', emoji: '🥗', desc: 'एनीमिया से बचाव के लिए प्रतिदिन रागी माल्ट, अंकुरित मूंग, गुड़ की चिक्की और हरी पत्तेदार सब्जियां दें।' },
      { title: 'हाथ धोना और स्वच्छ जल की आदतें', tag: 'स्वच्छता', emoji: '🧼', desc: 'संक्रमण से बचने के लिए दोपहर के भोजन से पहले और खेल के बाद साबुन से हाथ धोना सुनिश्चित करें।' },
      { title: 'पोषण अभियान विकास निगरानी', tag: 'ICDS दिशानिर्देश', emoji: '📏', desc: 'गंभीर तीव्र कुपोषण (SAM) के शुरुआती लक्षणों का पता लगाने के लिए मासिक वज़न और लंबाई सटीक रूप से दर्ज करें।' },
      { title: 'टीकाकरण और विटामिन ए अनुसूची', tag: 'स्वास्थ्य देखभाल', emoji: '💉', desc: 'छमाही विटामिन ए की खुराक और कृमि मुक्ति के लिए आशा और एएनएम कार्यकर्ताओं के साथ समन्वय करें।' },
      { title: '0-2 वर्ष के शिशुओं के लिए पूरक आहार', tag: 'पूरक पोषण', emoji: '🍼', desc: '6 महीने के बाद स्तनपान के साथ-साथ मसली हुई दाल, घी और नरम मौसमी फल शुरू करें।' },
      { title: 'आउटडोर खेल और शारीरिक विकास', tag: 'बाल विकास', emoji: '⚽', desc: 'हड्डियों की मजबूती और शारीरिक समन्वय के लिए प्रतिदिन 45 मिनट सामूहिक खेल आयोजित करें।' }
    ],

    // Tab 6: Reports
    monthlyReportTitle: 'मासिक आंगनवाड़ी पोषण रिपोर्ट',
    monthlyReportSub: 'ICDS पर्यवेक्षक को प्रस्तुत करने के लिए तैयार सारांश रिपोर्ट',
    downloadCsvBtn: 'CSV रिपोर्ट डाउनलोड करें',
    totalEnrolled: 'कुल नामांकित',
    healthyGrowthRate: 'स्वस्थ विकास दर',
    malnutritionAlerts: 'कुपोषण अलर्ट',

    // Tab 7: Settings
    settingsTitle: 'आंगनवाड़ी कार्यकर्ता और केंद्र सेटिंग्स',
    workerNameLabel: 'कार्यकर्ता का नाम',
    centerCodeLabel: 'आंगनवाड़ी केंद्र कोड',
    districtStateLabel: 'जिला / राज्य',
    saveSettingsBtn: 'सेटिंग्स सेव करें',
    settingsSavedMsg: '✓ सेटिंग्स सफलतापूर्वक अपडेट हो गईं!',

    // Footer
    footerDept: 'महिला एवं बाल विकास विभाग, कर्नाटक सरकार',
    footerTagline: '🌱 एक स्वस्थ पीढ़ी के लिए साथ मिलकर'
  }
};

export default function App() {
  const [authToken, setAuthToken] = useState(() => sessionStorage.getItem('nutricareToken'));
  const [currentUser, setCurrentUser] = useState(null);
  const [authReady, setAuthReady] = useState(() => !sessionStorage.getItem('nutricareToken'));
  const [authMode, setAuthMode] = useState('login');
  const [loginAudience, setLoginAudience] = useState('user');
  const [authForm, setAuthForm] = useState({ name: '', email: '', password: '' });
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  const [activeTab, setActiveTab] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [region, setRegion] = useState('All');
  const [language, setLanguage] = useState('English');
  const [searchQuery, setSearchQuery] = useState('');

  // Pre-populated State
  const [childrenList, setChildrenList] = useState([]);
  const [recordsList, setRecordsList] = useState([]);
  const [mealPlansCount, setMealPlansCount] = useState(6);
  const [selectedChildId, setSelectedChildId] = useState('');

  // Forms
  const [childForm, setChildForm] = useState({ name: '', date_of_birth: '', gender: 'Male', food_preference: 'Vegetarian', region: 'Bangalore' });
  const [recordForm, setRecordForm] = useState({ child_id: '', weight: '', height: '' });

  // Smart Meal Planner State
  const [ageGroup, setAgeGroup] = useState('3-5 Years');
  const [dietType, setDietType] = useState('Vegetarian');
  const [planIndex, setPlanIndex] = useState(0);
  const [loadingPlan, setLoadingPlan] = useState(false);
  const [planGeneratedBanner, setPlanGeneratedBanner] = useState(false);
  const [aiMealPlan, setAiMealPlan] = useState(null);
  const [planError, setPlanError] = useState('');
  const [mealPlanRefreshKey, setMealPlanRefreshKey] = useState(0);

  // Settings State
  const [workerProfile, setWorkerProfile] = useState({ name: '', centerCode: 'AWC-KA-104', district: '' });
  const [savedNotice, setSavedNotice] = useState(false);

  // NutriCare AI Chatbot State
  const [chatOpen, setChatOpen] = useState(false);
  const [aiQuestion, setAiQuestion] = useState('');
  const [aiMessages, setAiMessages] = useState([]);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');

  const t = TRANSLATIONS[language];

  const handleAskAI = async (event) => {
    event.preventDefault();

    if (!aiQuestion.trim() || aiLoading) return;

    const question = aiQuestion.trim();
    setAiMessages(prev => [...prev, { role: 'user', text: question }]);
    setAiQuestion('');
    setAiLoading(true);
    setAiError('');

    try {
      const response = await apiFetch('/ai/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || data.message || 'Unable to get an AI response.');
      }

      setAiMessages(prev => [...prev, { role: 'assistant', text: data.answer || 'I could not generate an answer. Please try again.' }]);
    } catch (error) {
      setAiError(error.message || 'Something went wrong. Please try again.');
    } finally {
      setAiLoading(false);
    }
  };

  async function fetchAllData() {
    try {
      const [sumRes, childRes, recRes] = await Promise.all([
        apiFetch('/dashboard/summary').then(r => r.json()),
        apiFetch('/children').then(r => r.json()),
        apiFetch('/nutrition').then(r => r.json())
      ]);

      if (childRes.success) {
        setChildrenList(childRes.data);
        if (childRes.data.length > 0) {
          setSelectedChildId(String(childRes.data[0].id));
          setRecordForm(prev => ({ ...prev, child_id: String(childRes.data[0].id) }));
        } else {
          setSelectedChildId('');
          setRecordForm(prev => ({ ...prev, child_id: '' }));
        }
      }
      if (recRes.success) {
        setRecordsList(recRes.data);
      }
      if (sumRes.success && sumRes.data.kpis.mealPlansThisMonth > 0) {
        setMealPlansCount(sumRes.data.kpis.mealPlansThisMonth);
      }
    } catch {
      setChildrenList([]);
      setRecordsList([]);
    }
  }

  useEffect(() => {
    let active = true;
    const storedToken = sessionStorage.getItem('nutricareToken');
    if (!storedToken) return undefined;

    apiFetch('/auth/me')
      .then(async response => ({ response, body: await response.json() }))
      .then(({ response, body }) => {
        if (!active) return;
        if (!response.ok) {
          sessionStorage.removeItem('nutricareToken');
          setAuthToken(null);
          return;
        }
        setCurrentUser(body.user);
        setAuthToken(storedToken);
        if (['admin', 'worker'].includes(body.user.role)) fetchAllData();
      })
      .catch(() => {
        if (!active) return;
        sessionStorage.removeItem('nutricareToken');
        setAuthToken(null);
        setAuthError('Unable to connect to the server. Please try again.');
      })
      .finally(() => {
        if (active) setAuthReady(true);
      });

    return () => { active = false; };
  }, []);

  useEffect(() => {
    const handleAuthExpired = () => {
      sessionStorage.removeItem('nutricareToken');
      setAuthToken(null);
      setCurrentUser(null);
      setChildrenList([]);
      setRecordsList([]);
      setAuthError('Your session expired. Please sign in again.');
    };
    window.addEventListener('nutricare-auth-expired', handleAuthExpired);
    return () => window.removeEventListener('nutricare-auth-expired', handleAuthExpired);
  }, []);

  const handleAuthSubmit = async (event) => {
    event.preventDefault();
    setAuthLoading(true);
    setAuthError('');
    try {
      const response = await apiFetch(`/auth/${authMode === 'register' ? 'register' : 'login'}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(authForm)
      });
      const body = await response.json();
      if (!response.ok) {
        setAuthError(body.message || 'Unable to authenticate');
        return;
      }
      if (!body.token || !body.user || !['admin', 'parent', 'worker'].includes(body.user.role)) {
        setAuthError('The server returned an invalid account response. Please try again.');
        return;
      }
      if (authMode === 'login') {
        const roleMatchesSelection = loginAudience === 'admin'
          ? body.user.role === 'admin'
          : ['parent', 'worker'].includes(body.user.role);
        if (!roleMatchesSelection) {
          setAuthError(loginAudience === 'admin'
            ? 'This account is not an Admin account. Select User to sign in.'
            : 'This account is an Admin account. Select Admin to sign in.');
          return;
        }
      }
      sessionStorage.setItem('nutricareToken', body.token);
      setAuthToken(body.token);
      setCurrentUser(body.user);
      setAuthForm({ name: '', email: '', password: '' });
      if (['admin', 'worker'].includes(body.user.role)) fetchAllData();
    } catch {
      setAuthError('Unable to connect to the server. Please try again.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem('nutricareToken');
    setAuthToken(null);
    setCurrentUser(null);
    setChildrenList([]);
    setRecordsList([]);
  };

  // Helper to translate any child name (including newly added names) into Kannada or Hindi
  const formatChildName = (name) => {
    if (!name) return '';
    if (CHILD_NAME_TRANSLATIONS[name]?.[language]) {
      return CHILD_NAME_TRANSLATIONS[name][language];
    }
    if (language === 'English') return name;

    // Phonetic word-level fallback for custom names entered by the user
    const parts = name.split(' ');
    return parts.map(part => {
      if (CHILD_NAME_TRANSLATIONS[part]?.[language]) {
        return CHILD_NAME_TRANSLATIONS[part][language];
      }
      return part;
    }).join(' ');
  };

  // Current active meal plan in selected language
  const currentPlanList = MEAL_DATABASE[ageGroup]?.[dietType] || MEAL_DATABASE['3-5 Years']['Vegetarian'];
  const currentPlanObj = currentPlanList[planIndex % currentPlanList.length];
  const localizedMealPlan = {
    breakfast: aiMealPlan?.breakfast || currentPlanObj.breakfast[language] || currentPlanObj.breakfast.English,
    lunch: aiMealPlan?.lunch || currentPlanObj.lunch[language] || currentPlanObj.lunch.English,
    eveningSnack: aiMealPlan?.evening_snack || currentPlanObj.eveningSnack[language] || currentPlanObj.eveningSnack.English,
    calories: aiMealPlan ? 'Not estimated' : currentPlanObj.calories,
    protein: aiMealPlan ? 'Not estimated' : currentPlanObj.protein
  };

  // Filtered Lists by Region & Search (supports searching in English, Kannada, or Hindi)
  const regionChildren = childrenList.filter(c => {
    const localizedName = formatChildName(c.name).toLowerCase();
    const q = searchQuery.toLowerCase();
    return (region === 'All' || c.region === region) && (c.name.toLowerCase().includes(q) || localizedName.includes(q));
  });

  const regionRecords = recordsList.filter(r => {
    const localizedName = formatChildName(r.child_name).toLowerCase();
    const q = searchQuery.toLowerCase();
    return (region === 'All' || !r.region || r.region === region) && (r.child_name.toLowerCase().includes(q) || localizedName.includes(q));
  });

  // Age Calculation & Distribution
  const calculateAge = (dob) => {
    const diff = Date.now() - new Date(dob).getTime();
    return Math.max(0, Math.floor(diff / (1000 * 60 * 60 * 24 * 365.25)));
  };

  const ageCounts = regionChildren.reduce(
    (acc, child) => {
      const age = calculateAge(child.date_of_birth);
      if (age <= 2) acc.zeroToTwo += 1;
      else if (age <= 5) acc.threeToFive += 1;
      else acc.sixPlus += 1;
      return acc;
    },
    { zeroToTwo: 0, threeToFive: 0, sixPlus: 0 }
  );

  // Food Preference Breakdown
  const dietCounts = regionChildren.reduce(
    (acc, child) => {
      if (child.food_preference === 'Non-Vegetarian') acc.nonVeg += 1;
      else if (child.food_preference === 'Allergic') acc.allergic += 1;
      else acc.veg += 1;
      return acc;
    },
    { veg: 0, nonVeg: 0, allergic: 0 }
  );

  // Selected Child for Growth Monitoring
  const monitoredChild = childrenList.find(c => String(c.id) === String(selectedChildId)) || childrenList[0];
  const monitoredRecord = recordsList.find(r => String(r.child_id) === String(monitoredChild?.id));

  // Health & Alert Metrics
  const healthyCount = regionRecords.filter(r => r.growth_status === 'Healthy').length;
  const alertCount = regionRecords.filter(r => r.growth_status === 'Underweight' || r.growth_status === 'Severe Malnutrition').length;
  const incompleteCount = Math.max(0, regionChildren.length - regionRecords.length);
  const healthPercentage = regionRecords.length > 0 ? Math.round((healthyCount / regionRecords.length) * 100) : 100;

  // Handlers
  const handleAddChild = async (e) => {
    e.preventDefault();
    if (!childForm.name || !childForm.date_of_birth) return;
    const newChild = { ...childForm, id: Date.now() };
    setChildrenList(prev => [newChild, ...prev]);

    try {
      await apiFetch('/children', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(childForm)
      });
      fetchAllData();
    } catch {}
    setChildForm({ name: '', date_of_birth: '', gender: 'Male', food_preference: 'Vegetarian', region: 'Bangalore' });
  };

  const handleDeleteChild = async (id) => {
    setChildrenList(prev => prev.filter(c => c.id !== id));
    setRecordsList(prev => prev.filter(r => r.child_id !== id));
    try {
      await apiFetch(`/children/${id}`, { method: 'DELETE' });
    } catch {}
  };

  const handleAddRecord = async (e) => {
    e.preventDefault();
    if (!recordForm.child_id || !recordForm.weight || !recordForm.height) return;
    const w = parseFloat(recordForm.weight);
    const h = parseFloat(recordForm.height);
    const bmi = parseFloat((w / ((h / 100) * (h / 100))).toFixed(2));
    let growth_status = 'Healthy';
    if (bmi < 13.5) growth_status = 'Severe Malnutrition';
    else if (bmi < 14.5) growth_status = 'Underweight';
    else if (bmi > 18.5) growth_status = 'Overweight';

    const childObj = childrenList.find(c => String(c.id) === String(recordForm.child_id));
    const localRecord = {
      id: Date.now(),
      child_id: Number(recordForm.child_id),
      child_name: childObj ? childObj.name : 'Aarav Rao',
      region: childObj ? childObj.region : 'Bangalore',
      weight: w,
      height: h,
      bmi,
      growth_status,
      date_recorded: new Date().toISOString()
    };
    setRecordsList(prev => [localRecord, ...prev]);

    try {
      await apiFetch('/nutrition', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(recordForm)
      });
      fetchAllData();
    } catch {}
    setRecordForm(prev => ({ ...prev, weight: '', height: '' }));
  };

  // Smart Meal Plan Generator
  const handleGeneratePlan = async () => {
    setLoadingPlan(true);
    setPlanError('');
    try {
      const response = await apiFetch('/meal-planner/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ageGroup, dietType })
      });
      const result = await response.json();
      if (!response.ok || !result.success || !result.data) {
        throw new Error(result.message || 'Unable to generate a meal plan');
      }

      setAiMealPlan(result.data);
      setMealPlanRefreshKey(current => current + 1);
      setMealPlansCount(prev => prev + 1);
      setPlanGeneratedBanner(true);
      setTimeout(() => setPlanGeneratedBanner(false), 2500);
    } catch (error) {
      setPlanError(error.message || 'Unable to connect to the server. Please try again.');
    } finally {
      setLoadingPlan(false);
    }
  };

  const exportCSV = () => {
    const headers = `${t.thName},${t.weightLabel} (${t.units.kg}),${t.heightLabel} (${t.units.cm}),${t.units.bmi},${t.thStatus},${t.thRecordedOn}\n`;
    const rows = regionRecords.map(r => `${formatChildName(r.child_name)},${r.weight},${r.height},${r.bmi},${t.statuses[r.growth_status] || r.growth_status},${new Date(r.date_recorded).toLocaleDateString()}`).join('\n');
    const blob = new Blob(['\uFEFF' + headers + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `NutriCare_${region}_Report.csv`;
    a.click();
  };

  const navItems = [
    { id: 'dashboard', label: t.dashboard, icon: Home },
    { id: 'children', label: t.childMgmt, icon: Users },
    { id: 'records', label: t.records, icon: FileText },
    { id: 'meals', label: t.mealPlanner, icon: Calendar },
    { id: 'awareness', label: t.awarenessCentre, icon: BookOpen },
    { id: 'reports', label: t.reports, icon: BarChart2 },
    { id: 'settings', label: t.settings, icon: Settings },
  ];

  const displayedWorkerName = workerProfile.name || t.workerDefaultName;
  const displayedDistrict = workerProfile.district || t.districtDefault;

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F5F6FA] text-gray-500">
        Checking your session…
      </div>
    );
  }

  if (!authToken || !currentUser) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F5F6FA] px-4 py-10">
        <div className="w-full max-w-md rounded-3xl bg-white p-8 shadow-xl">
          <div className="mb-7 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-green-50 text-green-600">
              <Sprout size={28} />
            </div>
            <h1 className="text-2xl font-bold text-[#231F3E]">NutriCare<span className="text-yellow-500">+</span></h1>
            <p className="mt-2 text-sm text-gray-500">
              {authMode === 'register' ? 'Create a parent account to get started' : 'Sign in to continue to your workspace'}
            </p>
          </div>

          <div className="mb-6 grid grid-cols-2 rounded-xl bg-gray-100 p-1">
            <button
              type="button"
              onClick={() => { setAuthMode('login'); setAuthError(''); }}
              className={`rounded-lg py-2 text-sm font-semibold ${authMode === 'login' ? 'bg-white text-[#231F3E] shadow-sm' : 'text-gray-500'}`}
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={() => { setAuthMode('register'); setAuthError(''); }}
              className={`rounded-lg py-2 text-sm font-semibold ${authMode === 'register' ? 'bg-white text-[#231F3E] shadow-sm' : 'text-gray-500'}`}
            >
              Create account
            </button>
          </div>

          {authMode === 'login' && (
            <fieldset className="mb-5">
              <legend className="mb-2 text-sm font-semibold text-gray-700">Login as</legend>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { id: 'user', label: 'User', Icon: Users },
                  { id: 'admin', label: 'Admin', Icon: ShieldCheck }
                ].map(({ id, label, Icon }) => (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={loginAudience === id}
                    disabled={authLoading}
                    onClick={() => { setLoginAudience(id); setAuthError(''); }}
                    className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition ${
                      loginAudience === id
                        ? 'border-green-500 bg-green-50 text-green-700 ring-2 ring-green-100'
                        : 'border-gray-200 bg-white text-gray-600 hover:border-green-300'
                    }`}
                  >
                    <Icon size={17} /> {label}
                  </button>
                ))}
              </div>
            </fieldset>
          )}

          <form onSubmit={handleAuthSubmit} className="space-y-4">
            {authMode === 'register' && (
              <label className="block text-sm font-medium text-gray-700">
                Name
                <input
                  type="text"
                  autoComplete="name"
                  required
                  maxLength={100}
                  value={authForm.name}
                  onChange={event => setAuthForm({ ...authForm, name: event.target.value })}
                  className="mt-1.5 w-full rounded-xl border border-gray-200 px-4 py-3 outline-none focus:border-green-500 focus:ring-2 focus:ring-green-100"
                />
              </label>
            )}
            <label className="block text-sm font-medium text-gray-700">
              Email
              <input
                type="email"
                autoComplete="email"
                required
                value={authForm.email}
                onChange={event => setAuthForm({ ...authForm, email: event.target.value })}
                className="mt-1.5 w-full rounded-xl border border-gray-200 px-4 py-3 outline-none focus:border-green-500 focus:ring-2 focus:ring-green-100"
              />
            </label>
            <label className="block text-sm font-medium text-gray-700">
              Password
              <input
                type="password"
                autoComplete={authMode === 'register' ? 'new-password' : 'current-password'}
                required
                minLength={8}
                value={authForm.password}
                onChange={event => setAuthForm({ ...authForm, password: event.target.value })}
                className="mt-1.5 w-full rounded-xl border border-gray-200 px-4 py-3 outline-none focus:border-green-500 focus:ring-2 focus:ring-green-100"
              />
            </label>
            {authError && (
              <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{authError}</p>
            )}
            <button
              type="submit"
              disabled={authLoading}
              className="w-full rounded-xl bg-[#231F3E] px-4 py-3 font-semibold text-white transition hover:bg-[#342e5a] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {authLoading ? 'Please wait…' : authMode === 'register' ? 'Create account' : 'Sign in'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  if (currentUser.role === 'parent') {
    return (
      <Suspense fallback={<div className="flex min-h-screen items-center justify-center bg-[#F5F6FA] text-sm text-gray-500">Loading your portal…</div>}>
        <ParentPortal user={currentUser} onLogout={handleLogout} />
      </Suspense>
    );
  }

  return (
    <div className="flex h-screen bg-[#F5F6FA] font-sans overflow-hidden text-gray-800">
      
      {/* LEFT SIDEBAR */}
      {sidebarOpen && (
        <aside className="w-60 bg-[#231F3E] text-white flex flex-col justify-between h-full shadow-xl z-20 shrink-0">
          <div>
            <div className="p-5 flex items-center justify-between border-b border-white/10">
              <div className="flex items-center gap-3">
                <div className="bg-green-500/20 p-2 rounded-xl border border-green-400/30">
                  <Sprout size={22} className="text-green-400" />
                </div>
                <div>
                  <h1 className="text-lg font-bold tracking-wide leading-none">
                    NutriCare<span className="text-yellow-400">+</span>
                  </h1>
                  <p className="text-[10px] text-gray-400 mt-1">{t.brandSub}</p>
                </div>
              </div>
            </div>
            
            <nav className="mt-4 px-3 space-y-1 text-sm">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setActiveTab(item.id)}
                    className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl font-medium transition cursor-pointer text-left ${
                      isActive 
                        ? 'bg-white/15 text-white border-l-4 border-yellow-400' 
                        : 'text-gray-300 hover:text-white hover:bg-white/5'
                    }`}
                  >
                    <Icon size={17} /> <span className="truncate">{item.label}</span>
                  </button>
                );
              })}

              <div className="pt-2">
                <button 
                  onClick={() => setLanguage(language === 'English' ? 'ಕನ್ನಡ' : language === 'ಕನ್ನಡ' ? 'हिन्दी' : 'English')}
                  className="w-full flex items-center justify-between px-4 py-2.5 bg-[#6C5CE7] hover:bg-[#5B4BC4] rounded-xl text-white font-medium shadow-md cursor-pointer"
                >
                  <span className="flex items-center gap-2"><Globe size={17} /> {language}</span>
                  <ChevronDown size={16} />
                </button>
              </div>
            </nav>
          </div>

          <div className="p-4">
            <div className="bg-gradient-to-b from-[#D4F5E9] to-[#F3E5AB] rounded-2xl p-4 text-center text-[#231F3E] shadow-inner">
              <div className="w-12 h-12 bg-white rounded-full mx-auto mb-2 flex items-center justify-center text-2xl shadow-sm">👧🏻</div>
              <p className="font-bold text-xs">{t.mascotTitle1}</p>
              <p className="font-bold text-xs">{t.mascotTitle2}</p>
              <p className="text-[10px] mt-1 text-gray-700">{t.mascotSub}</p>
            </div>
          </div>
        </aside>
      )}

      {/* MAIN CONTENT AREA */}
      <main className="flex-1 flex flex-col h-full overflow-y-auto">
        
        {/* TOP HEADER */}
        <header className="bg-white px-6 py-3 flex justify-between items-center border-b border-gray-100 sticky top-0 z-10">
          <div className="flex items-center gap-3">
            <button onClick={() => setSidebarOpen(!sidebarOpen)} className="p-2 hover:bg-gray-100 rounded-lg text-gray-600 cursor-pointer">
              {sidebarOpen ? <X size={18}/> : <Menu size={18}/>}
            </button>
            <div className="flex items-center bg-gray-100/80 rounded-full px-4 py-2 w-80 md:w-96 border border-gray-200/60">
              <Search size={16} className="text-gray-400 mr-2" />
              <input 
                type="text" 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.searchPlaceholder} 
                className="bg-transparent outline-none text-xs w-full text-gray-700" 
              />
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            <button onClick={() => setActiveTab('records')} className="relative p-2 text-gray-500 hover:bg-gray-100 rounded-full cursor-pointer">
              <Bell size={19} />
              {alertCount > 0 && <span className="w-2 h-2 bg-red-500 rounded-full absolute top-1.5 right-1.5"></span>}
            </button>
            <div onClick={() => setActiveTab('settings')} className="flex items-center gap-2.5 cursor-pointer">
              <div className="w-9 h-9 bg-amber-100 border border-amber-300 rounded-full flex justify-center items-center text-lg">👩🏽</div>
              <div className="text-xs leading-tight">
                <p className="font-bold text-gray-800 flex items-center gap-1">{currentUser.name || displayedWorkerName} <ChevronDown size={13} /></p>
                <p className="text-gray-400">{displayedDistrict}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-lg px-3 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-100"
            >
              Sign out
            </button>
          </div>
        </header>

        <div className="p-6 space-y-5 max-w-[1600px] w-full mx-auto flex-1">

          {/* ================= TAB 1: DASHBOARD ================= */}
          {activeTab === 'dashboard' && (
            <>
              {/* ROW 1: Hero Banner + Region/Language */}
              <div className="grid grid-cols-12 gap-5">
                <div className="col-span-9 bg-gradient-to-r from-[#E6F9E6] via-[#F2FBE4] to-[#FFF7D6] rounded-2xl p-6 flex justify-between items-center shadow-sm border border-green-100">
                  <div>
                    <h2 className="text-3xl font-extrabold text-gray-800 flex items-center gap-2.5">
                      <Sprout size={32} className="text-green-600" />
                      <span>NutriCare<span className="text-amber-500">+</span></span>
                    </h2>
                    <p className="text-sm text-gray-600 mt-1 font-medium">{t.subtitle}</p>
                  </div>
                  <div className="text-center italic font-bold text-gray-700 text-lg">{t.quote}</div>
                  <div className="flex items-end gap-3 text-4xl select-none">
                    <span>🍎</span><span>🥬</span><span>🥭</span><span>🍐</span>
                    <div className="w-16 h-16 bg-amber-200/60 rounded-full flex items-center justify-center text-5xl border-2 border-white shadow-sm">👧🏻</div>
                  </div>
                </div>

                <div className="col-span-3 bg-white rounded-2xl p-4 shadow-sm border border-gray-100 flex flex-col justify-between">
                  <div>
                    <label className="text-[11px] font-semibold text-gray-500 block mb-1">{t.selectRegion}</label>
                    <select value={region} onChange={(e) => setRegion(e.target.value)} className="w-full text-xs font-medium bg-gray-50 border border-gray-200 rounded-lg px-2.5 py-1.5 outline-none cursor-pointer">
                      <option value="All">{t.regions.All}</option>
                      <option value="Bangalore">{t.regions.Bangalore}</option>
                      <option value="Karkala">{t.regions.Karkala}</option>
                      <option value="Mysuru">{t.regions.Mysuru}</option>
                    </select>
                  </div>
                  <div className="mt-2.5">
                    <label className="text-[11px] font-semibold text-gray-500 block mb-1.5">{t.selectLanguage}</label>
                    <div className="grid grid-cols-3 gap-1.5">
                      {['English', 'ಕನ್ನಡ', 'हिन्दी'].map((lang) => (
                        <button key={lang} onClick={() => setLanguage(lang)} className={`py-1 rounded-full text-[11px] font-semibold cursor-pointer ${language === lang ? 'bg-[#6C5CE7] text-white' : 'bg-gray-100 text-gray-600'}`}>
                          {lang}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* ROW 2: 4 KPI Cards */}
              <div className="grid grid-cols-4 gap-5">
                <div onClick={() => setActiveTab('children')} className="bg-[#EDE7F6] p-4 rounded-2xl flex items-center gap-4 shadow-sm cursor-pointer hover:opacity-95">
                  <div className="text-3xl bg-white/70 p-2.5 rounded-xl">👦🏻👧🏻</div>
                  <div>
                    <p className="text-xs font-bold text-purple-950">{t.totalChildren}</p>
                    <h3 className="text-2xl font-extrabold text-purple-950 my-0.5">{regionChildren.length}</h3>
                    <p className="text-[11px] text-purple-700">{t.registeredChildren}</p>
                  </div>
                </div>
                <div onClick={() => setActiveTab('meals')} className="bg-[#E0F5EA] p-4 rounded-2xl flex items-center gap-4 shadow-sm cursor-pointer hover:opacity-95">
                  <div className="text-3xl bg-white/70 p-2.5 rounded-xl text-green-600 font-bold">🍴</div>
                  <div>
                    <p className="text-xs font-bold text-green-950">{t.mealPlans}</p>
                    <h3 className="text-2xl font-extrabold text-green-950 my-0.5">{mealPlansCount}</h3>
                    <p className="text-[11px] text-green-700">{t.thisMonth}</p>
                  </div>
                </div>
                <div onClick={() => setActiveTab('records')} className="bg-[#FCE8E8] p-4 rounded-2xl flex items-center gap-4 shadow-sm cursor-pointer hover:opacity-95">
                  <div className="bg-white p-2.5 rounded-xl text-red-500 shadow-sm"><AlertCircle size={24}/></div>
                  <div>
                    <p className="text-xs font-bold text-red-950">{t.nutritionHealth}</p>
                    <h3 className="text-2xl font-extrabold text-red-950 my-0.5">{healthPercentage}%</h3>
                    <p className="text-[11px] text-red-600">{healthyCount} {t.healthyGrowthCount}</p>
                  </div>
                </div>
                <div onClick={() => setActiveTab('awareness')} className="bg-[#E3F0FF] p-4 rounded-2xl flex items-center justify-between shadow-sm cursor-pointer hover:opacity-95">
                  <div className="flex items-center gap-3.5">
                    <div className="bg-white p-2.5 rounded-xl text-blue-600 shadow-sm"><BookOpen size={24}/></div>
                    <div>
                      <p className="text-xs font-bold text-blue-950">{t.awareness}</p>
                      <p className="text-[11px] text-blue-600 font-medium mt-1">{t.icdsGuidesCount}</p>
                    </div>
                  </div>
                  <button className="bg-blue-600 text-white p-2 rounded-full"><ArrowRight size={16}/></button>
                </div>
              </div>

              {/* ROW 3: Nutrition Overview + Age Group Distribution + Growth Monitoring */}
              <div className="grid grid-cols-3 gap-5">
                {/* Nutrition Overview */}
                <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100">
                  <div className="flex justify-between items-center mb-2">
                    <h3 className="font-bold text-sm flex items-center gap-2"><BarChart2 size={17} className="text-blue-600"/> {t.nutritionOverview}</h3>
                    <button onClick={() => setActiveTab('records')} className="text-[11px] text-blue-600 bg-blue-50 px-2.5 py-1 rounded-lg font-semibold cursor-pointer">{t.addRecordBtn}</button>
                  </div>
                  <div className="flex gap-4 text-[10px] text-gray-500 mb-3">
                    <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-blue-500"></span> {t.avgWeight}</span>
                    <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-purple-500"></span> {t.avgBmi}</span>
                  </div>
                  <div className="grid grid-cols-6 gap-2 items-end h-24 pt-2 px-2 bg-gray-50/70 rounded-xl border border-gray-100">
                    {SIX_MONTH_TREND.map((item) => (
                      <div key={item.monthKey} className="flex flex-col items-center gap-1">
                        <span className="text-[9px] font-bold text-blue-600">{item.weight}{t.units.kg}</span>
                        <div className="w-full bg-blue-500 rounded-t-md" style={{ height: `${item.weight * 3.5}px` }}></div>
                        <span className="text-[10px] text-gray-500">{t.months[item.monthKey]}</span>
                      </div>
                    ))}
                  </div>
                  <div className="mt-3 space-y-1.5">
                    {regionRecords.slice(0, 2).map(r => (
                      <div key={r.id} className="flex justify-between items-center text-[11px] bg-gray-50 px-3 py-1.5 rounded-lg">
                        <span className="font-bold text-gray-800">{formatChildName(r.child_name)}</span>
                        <span className="text-gray-500">{r.weight}{t.units.kg} • {r.height}{t.units.cm}</span>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${r.growth_status === 'Healthy' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                          {t.statuses[r.growth_status] || r.growth_status}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Age Group Distribution */}
                <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100">
                  <h3 className="font-bold text-sm flex items-center gap-2 mb-4"><PieChart size={17} className="text-purple-600"/> {t.ageGroupDist}</h3>
                  <div className="flex justify-center items-center h-44">
                    <div className="w-32 h-32 rounded-full border-[12px] border-purple-400 border-t-blue-400 border-r-green-400 flex items-center justify-center shadow-inner">
                      <div className="text-center">
                        <p className="font-extrabold text-2xl text-gray-800">{regionChildren.length}</p>
                        <p className="text-[11px] text-gray-500 font-medium">{t.childrenLabel}</p>
                      </div>
                    </div>
                    <div className="ml-6 space-y-3 text-xs font-medium text-gray-600">
                      <p className="flex items-center justify-between gap-5"><span className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-blue-500"></span> {t.ageGroups['0-2 Years']}</span> <b className="text-gray-900">{ageCounts.zeroToTwo}</b></p>
                      <p className="flex items-center justify-between gap-5"><span className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-purple-500"></span> {t.ageGroups['3-5 Years']}</span> <b className="text-gray-900">{ageCounts.threeToFive}</b></p>
                      <p className="flex items-center justify-between gap-5"><span className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-green-500"></span> {t.ageGroups['6+ Years']}</span> <b className="text-gray-900">{ageCounts.sixPlus}</b></p>
                    </div>
                  </div>
                </div>

                {/* Growth Monitoring */}
                <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100">
                  <div className="flex justify-between items-center mb-3">
                    <h3 className="font-bold text-sm flex items-center gap-2"><TrendingUp size={17} className="text-blue-600"/> {t.growthMonitoring}</h3>
                    <select 
                      value={selectedChildId} 
                      onChange={(e) => setSelectedChildId(e.target.value)}
                      className="text-xs bg-purple-50 text-purple-900 font-semibold border border-purple-200 rounded-lg px-2.5 py-1 outline-none cursor-pointer"
                    >
                      {childrenList.map(c => <option key={c.id} value={c.id}>{formatChildName(c.name)}</option>)}
                    </select>
                  </div>
                  {monitoredChild && (
                    <div className="bg-purple-50/70 p-4 rounded-xl border border-purple-100 space-y-3">
                      <div className="flex items-center gap-3">
                        <div className="w-11 h-11 bg-white rounded-full flex items-center justify-center text-purple-600 font-extrabold text-base shadow-sm">
                          {formatChildName(monitoredChild.name)[0]}
                        </div>
                        <div>
                          <p className="font-bold text-sm text-gray-800">{formatChildName(monitoredChild.name)}</p>
                          <p className="text-[11px] text-gray-500">
                            {t.ageLabel}: {calculateAge(monitoredChild.date_of_birth)} {t.units.yrs} • {t.genders[monitoredChild.gender]} • {t.regions[monitoredChild.region] || monitoredChild.region}
                          </p>
                        </div>
                      </div>
                      {monitoredRecord ? (
                        <div className="pt-2 border-t border-purple-200/60 space-y-2 text-xs">
                          <div className="flex justify-between">
                            <span className="text-gray-600">{t.weightLabel}: <b>{monitoredRecord.weight} {t.units.kg}</b></span>
                            <span className="text-gray-600">{t.heightLabel}: <b>{monitoredRecord.height} {t.units.cm}</b></span>
                            <span className="text-gray-600">{t.units.bmi}: <b>{monitoredRecord.bmi}</b></span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] text-gray-500">{t.whoStandard}</span>
                            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${monitoredRecord.growth_status === 'Healthy' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                              {t.statuses[monitoredRecord.growth_status] || monitoredRecord.growth_status}
                            </span>
                          </div>
                        </div>
                      ) : (
                        <div className="pt-2 border-t border-purple-200/60 flex justify-between items-center text-xs">
                          <span className="text-gray-500">{t.measurementPending}</span>
                          <button onClick={() => setActiveTab('records')} className="text-purple-700 font-bold underline cursor-pointer">{t.logNow}</button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* ROW 4: Smart Meal Planner + Nutrition Alerts + Awareness Centre */}
              <div className="grid grid-cols-3 gap-5">
                {/* Smart Meal Planner */}
                <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100">
                  <div className="flex justify-between items-center mb-3">
                    <h3 className="font-bold text-sm flex items-center gap-2"><Calendar size={17} className="text-indigo-600"/> {t.mealPlanner} <span className="text-[9px] rounded-full bg-purple-100 px-2 py-0.5 text-purple-700">Gemini AI</span></h3>
                    {planGeneratedBanner ? (
                      <span className="text-[11px] bg-green-100 text-green-800 font-bold px-2 py-0.5 rounded-full">{t.newPlanBanner}</span>
                    ) : (
                      <button onClick={() => setActiveTab('meals')} className="text-xs text-indigo-600 font-medium cursor-pointer">{t.openFull}</button>
                    )}
                  </div>
                  <div className="grid grid-cols-12 gap-3 items-center">
                    <div className="col-span-5 space-y-2">
                      <select 
                        value={ageGroup} 
                        onChange={(e) => {
                          setAgeGroup(e.target.value);
                          setPlanIndex(0);
                          setAiMealPlan(null);
                          setPlanError('');
                        }} 
                        className="w-full text-xs bg-gray-50 border border-gray-200 rounded-lg px-2 py-1.5 cursor-pointer"
                      >
                        <option value="0-2 Years">{t.ageGroups['0-2 Years']}</option>
                        <option value="3-5 Years">{t.ageGroups['3-5 Years']}</option>
                        <option value="6+ Years">{t.ageGroups['6+ Years']}</option>
                      </select>
                      <select 
                        value={dietType} 
                        onChange={(e) => {
                          setDietType(e.target.value);
                          setPlanIndex(0);
                          setAiMealPlan(null);
                          setPlanError('');
                        }} 
                        className="w-full text-xs bg-gray-50 border border-gray-200 rounded-lg px-2 py-1.5 cursor-pointer"
                      >
                        <option value="Vegetarian">{t.diets.Vegetarian}</option>
                        <option value="Non-Vegetarian">{t.diets['Non-Vegetarian']}</option>
                      </select>
                      <button onClick={handleGeneratePlan} disabled={loadingPlan} className="w-full bg-gradient-to-r from-purple-500 to-indigo-600 hover:opacity-95 text-white text-xs font-semibold py-2 rounded-lg cursor-pointer shadow-sm active:scale-95 transition">
                        {loadingPlan ? t.generatingBtn : t.generatePlanBtn}
                      </button>
                      {planError && <p role="alert" className="text-[10px] text-red-600">{planError}</p>}
                    </div>
                    <div className="col-span-7 grid grid-cols-3 gap-2 text-center">
                      <div className="bg-blue-50/90 p-2.5 rounded-xl border border-blue-100">
                        <div className="text-xl mb-1">🥣</div>
                        <p className="text-[10px] font-bold text-blue-950">{t.breakfast}</p>
                        <p className="text-[9px] text-gray-700 leading-tight mt-1 font-medium">{localizedMealPlan.breakfast}</p>
                      </div>
                      <div className="bg-amber-50/90 p-2.5 rounded-xl border border-amber-100">
                        <div className="text-xl mb-1">🍛</div>
                        <p className="text-[10px] font-bold text-amber-950">{t.lunch}</p>
                        <p className="text-[9px] text-gray-700 leading-tight mt-1 font-medium">{localizedMealPlan.lunch}</p>
                      </div>
                      <div className="bg-yellow-50/90 p-2.5 rounded-xl border border-yellow-100">
                        <div className="text-xl mb-1">🍌</div>
                        <p className="text-[10px] font-bold text-yellow-950">{t.snack}</p>
                        <p className="text-[9px] text-gray-700 leading-tight mt-1 font-medium">{localizedMealPlan.eveningSnack}</p>
                      </div>
                    </div>
                    {aiMealPlan?.safety_note && (
                      <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-[10px] text-amber-900">{aiMealPlan.safety_note}</p>
                    )}
                  </div>
                </div>

                {/* Nutrition Alerts */}
                <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100">
                  <div className="flex justify-between items-center mb-3">
                    <h3 className="font-bold text-sm flex items-center gap-2"><Bell size={17} className="text-amber-500"/> {t.nutritionAlerts}</h3>
                    <button onClick={() => setActiveTab('records')} className="text-xs text-blue-600 font-medium cursor-pointer">{t.viewAll}</button>
                  </div>
                  <div className="space-y-2.5 text-xs">
                    <div onClick={() => setActiveTab('records')} className="flex justify-between items-center bg-red-50 px-3.5 py-2.5 rounded-xl text-red-800 border border-red-100 cursor-pointer">
                      <span className="flex items-center gap-2 font-medium"><AlertCircle size={15} className="text-red-500"/> {t.lowWeightAlerts}</span>
                      <span className="bg-red-200 text-red-900 px-2 py-0.5 rounded-full text-[10px] font-bold">{alertCount} {t.childrenLabel}</span>
                    </div>
                    <div onClick={() => setActiveTab('children')} className="flex justify-between items-center bg-amber-50 px-3.5 py-2.5 rounded-xl text-amber-800 border border-amber-100 cursor-pointer">
                      <span className="flex items-center gap-2 font-medium"><Info size={15} className="text-amber-500"/> {t.childrenWithoutRecords}</span>
                      <span className="bg-amber-200 text-amber-900 px-2 py-0.5 rounded-full text-[10px] font-bold">{incompleteCount} {t.pendingLabel}</span>
                    </div>
                    <div onClick={() => setActiveTab('records')} className="flex justify-between items-center bg-green-50 px-3.5 py-2.5 rounded-xl text-green-800 border border-green-100 cursor-pointer">
                      <span className="flex items-center gap-2 font-medium"><CheckCircle2 size={15} className="text-green-600"/> {t.healthyGrowth}</span>
                      <span className="bg-green-200 text-green-900 px-2 py-0.5 rounded-full text-[10px] font-bold">{healthyCount} {t.childrenLabel}</span>
                    </div>
                  </div>
                </div>

                {/* Nutrition Awareness Centre */}
                <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100">
                  <div className="flex justify-between items-center mb-3">
                    <h3 className="font-bold text-sm flex items-center gap-2"><BookOpen size={17} className="text-blue-600"/> {t.awarenessCentre}</h3>
                    <button onClick={() => setActiveTab('awareness')} className="text-xs text-blue-600 font-medium cursor-pointer">{t.browseAll}</button>
                  </div>
                  <div onClick={() => setActiveTab('awareness')} className="grid grid-cols-3 gap-2.5 text-center cursor-pointer">
                    <div className="bg-green-50 p-3 rounded-xl border border-green-100 hover:shadow-sm">
                      <div className="text-2xl mb-1">🥗🍎</div>
                      <p className="text-[11px] font-bold text-gray-800">{t.healthyFoodTitle}</p>
                      <p className="text-[9px] text-green-700 mt-0.5">{t.healthyFoodSub}</p>
                    </div>
                    <div className="bg-pink-50 p-3 rounded-xl border border-pink-100 hover:shadow-sm">
                      <div className="text-2xl mb-1">🧼🙌</div>
                      <p className="text-[11px] font-bold text-gray-800">{t.hygieneTitle}</p>
                      <p className="text-[9px] text-pink-700 mt-0.5">{t.hygieneSub}</p>
                    </div>
                    <div className="bg-blue-50 p-3 rounded-xl border border-blue-100 hover:shadow-sm">
                      <div className="text-2xl mb-1">🏃🏻‍♂️⚽</div>
                      <p className="text-[11px] font-bold text-gray-800">{t.activeTitle}</p>
                      <p className="text-[9px] text-blue-700 mt-0.5">{t.activeSub}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* ROW 5: Food Preferences + Reports & Analytics + AI Insights + Quick Actions */}
              <div className="grid grid-cols-12 gap-5">
                {/* Food Preferences */}
                <div className="col-span-3 bg-white p-4 rounded-2xl shadow-sm border border-gray-100">
                  <h3 className="font-bold text-xs flex items-center gap-1.5 mb-3">
                    <PieChart size={15} className="text-indigo-600"/> {t.foodPreferences}
                  </h3>
                  <div className="flex items-center gap-4">
                    <div className="w-16 h-16 rounded-full border-[8px] border-green-400 border-r-amber-400 flex items-center justify-center text-xs font-bold shrink-0">
                      {regionChildren.length}
                    </div>
                    <div className="text-[11px] space-y-1 text-gray-600 w-full">
                      <p className="flex justify-between"><span>🟢 {t.diets.Vegetarian}</span> <b>{dietCounts.veg}</b></p>
                      <p className="flex justify-between"><span>🟠 {t.diets['Non-Vegetarian']}</span> <b>{dietCounts.nonVeg}</b></p>
                      <p className="flex justify-between"><span>🔴 {t.diets.Allergic}</span> <b>{dietCounts.allergic}</b></p>
                    </div>
                  </div>
                </div>

                {/* Reports & Analytics */}
                <div className="col-span-3 bg-white p-4 rounded-2xl shadow-sm border border-gray-100 flex flex-col justify-between">
                  <div className="flex justify-between items-center">
                    <h3 className="font-bold text-xs flex items-center gap-1.5">
                      <BarChart2 size={15} className="text-blue-600"/> {t.attendanceMeals}
                    </h3>
                    <span className="text-[10px] bg-blue-50 text-blue-700 font-semibold px-2 py-0.5 rounded">{t.thisWeek}</span>
                  </div>
                  <div className="grid grid-cols-7 gap-1.5 items-end h-16 pt-3 px-1">
                    {[
                      { d: 'Mon', h: 85 }, { d: 'Tue', h: 92 }, { d: 'Wed', h: 78 },
                      { d: 'Thu', h: 95 }, { d: 'Fri', h: 88 }, { d: 'Sat', h: 70 }, { d: 'Sun', h: 40 }
                    ].map(bar => (
                      <div key={bar.d} className="flex flex-col items-center gap-1">
                        <div className="w-full bg-indigo-400 rounded-t" style={{ height: `${bar.h * 0.4}px` }}></div>
                        <span className="text-[9px] text-gray-400">{t.days[bar.d]}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* AI Nutrition Insights */}
                <div className="col-span-3 bg-gradient-to-br from-purple-50 to-indigo-50 p-4 rounded-2xl shadow-sm border border-purple-100 flex justify-between items-center">
                  <div className="space-y-1">
                    <h3 className="font-bold text-xs text-purple-950 flex items-center gap-1">
                      {t.aiInsightsTitle} <Sparkles size={14} className="text-amber-500"/>
                    </h3>
                    <p className="text-[10px] text-purple-800">{t.aiInsight1(alertCount)}</p>
                    <p className="text-[10px] text-purple-800">{t.aiInsight2(healthyCount)}</p>
                    <button onClick={() => setActiveTab('reports')} className="mt-1 bg-[#6C5CE7] text-white text-[10px] font-semibold px-3 py-1 rounded-full shadow-sm cursor-pointer">
                      {t.viewAnalytics}
                    </button>
                  </div>
                  <div className="text-4xl">🤖</div>
                </div>

                {/* Quick Actions */}
                <div className="col-span-3 bg-white p-4 rounded-2xl shadow-sm border border-gray-100">
                  <h3 className="font-bold text-xs mb-2.5">{t.quickActions}</h3>
                  <div className="grid grid-cols-4 gap-2 text-center">
                    <button onClick={() => setActiveTab('children')} className="bg-blue-50 hover:bg-blue-100 p-2 rounded-xl flex flex-col items-center gap-1 text-blue-700 cursor-pointer">
                      <UserPlus size={16}/><span className="text-[9px] font-bold">{t.qaAddChild}</span>
                    </button>
                    <button onClick={() => setActiveTab('records')} className="bg-purple-50 hover:bg-purple-100 p-2 rounded-xl flex flex-col items-center gap-1 text-purple-700 cursor-pointer">
                      <Edit3 size={16}/><span className="text-[9px] font-bold">{t.qaUpdateBmi}</span>
                    </button>
                    <button onClick={exportCSV} className="bg-green-50 hover:bg-green-100 p-2 rounded-xl flex flex-col items-center gap-1 text-green-700 cursor-pointer">
                      <Download size={16}/><span className="text-[9px] font-bold">{t.qaExportCsv}</span>
                    </button>
                    <button onClick={() => setActiveTab('awareness')} className="bg-amber-50 hover:bg-amber-100 p-2 rounded-xl flex flex-col items-center gap-1 text-amber-700 cursor-pointer">
                      <PhoneCall size={16}/><span className="text-[9px] font-bold">{t.qaIcdsHelp}</span>
                    </button>
                  </div>
                </div>
              </div>
            </>
          )}

          {/* ================= TAB 2: CHILD MANAGEMENT ================= */}
          {activeTab === 'children' && (
            <div className="space-y-6">
              <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                <h2 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2"><UserPlus className="text-purple-600" size={20}/> {t.registerNewChild}</h2>
                <form onSubmit={handleAddChild} className="grid grid-cols-6 gap-3">
                  <input type="text" placeholder={t.childNamePlaceholder} required value={childForm.name} onChange={e => setChildForm({...childForm, name: e.target.value})} className="border border-gray-200 rounded-xl px-3 py-2 text-xs outline-none" />
                  <input type="date" required value={childForm.date_of_birth} onChange={e => setChildForm({...childForm, date_of_birth: e.target.value})} className="border border-gray-200 rounded-xl px-3 py-2 text-xs outline-none" />
                  <select value={childForm.gender} onChange={e => setChildForm({...childForm, gender: e.target.value})} className="border border-gray-200 rounded-xl px-3 py-2 text-xs outline-none">
                    <option value="Male">{t.genders.Male}</option>
                    <option value="Female">{t.genders.Female}</option>
                  </select>
                  <select value={childForm.food_preference} onChange={e => setChildForm({...childForm, food_preference: e.target.value})} className="border border-gray-200 rounded-xl px-3 py-2 text-xs outline-none">
                    <option value="Vegetarian">{t.diets.Vegetarian}</option>
                    <option value="Non-Vegetarian">{t.diets['Non-Vegetarian']}</option>
                    <option value="Allergic">{t.diets.Allergic}</option>
                  </select>
                  <select value={childForm.region} onChange={e => setChildForm({...childForm, region: e.target.value})} className="border border-gray-200 rounded-xl px-3 py-2 text-xs outline-none">
                    <option value="Bangalore">{t.regions.Bangalore}</option>
                    <option value="Karkala">{t.regions.Karkala}</option>
                    <option value="Mysuru">{t.regions.Mysuru}</option>
                  </select>
                  <button type="submit" className="bg-[#6C5CE7] hover:bg-[#5B4BC4] text-white font-bold text-xs rounded-xl py-2 px-4 flex items-center justify-center gap-1 cursor-pointer">
                    <Plus size={16}/> {t.saveChildBtn}
                  </button>
                </form>
              </div>

              {currentUser.role === 'admin' && <ParentAssociationPanel />}

              <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                <h3 className="text-base font-bold mb-4">{t.registeredListTitle} ({regionChildren.length})</h3>
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-gray-100 text-gray-500">
                      <th className="pb-3">{t.thId}</th>
                      <th className="pb-3">{t.thName}</th>
                      <th className="pb-3">{t.thAge}</th>
                      <th className="pb-3">{t.thGender}</th>
                      <th className="pb-3">{t.thDiet}</th>
                      <th className="pb-3">{t.thRegion}</th>
                      <th className="pb-3 text-right">{t.thAction}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {regionChildren.map(child => (
                      <tr key={child.id} className="hover:bg-gray-50">
                        <td className="py-3 font-semibold">#{child.id}</td>
                        <td className="py-3 font-bold text-gray-800">{formatChildName(child.name)}</td>
                        <td className="py-3">{calculateAge(child.date_of_birth)} {t.units.yrs}</td>
                        <td className="py-3">{t.genders[child.gender] || child.gender}</td>
                        <td className="py-3"><span className="bg-green-100 text-green-800 px-2.5 py-0.5 rounded-full text-[11px] font-semibold">{t.diets[child.food_preference] || child.food_preference}</span></td>
                        <td className="py-3">{t.regions[child.region] || child.region}</td>
                        <td className="py-3 text-right">
                          <button onClick={() => handleDeleteChild(child.id)} className="text-red-500 hover:bg-red-50 p-1.5 rounded-lg cursor-pointer"><Trash2 size={15}/></button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ================= TAB 3: NUTRITION RECORDS ================= */}
          {activeTab === 'records' && (
            <div className="space-y-6">
              <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                <h2 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2"><FileText className="text-blue-600" size={20}/> {t.logMeasurementTitle}</h2>
                <form onSubmit={handleAddRecord} className="grid grid-cols-4 gap-4">
                  <select value={recordForm.child_id} onChange={e => setRecordForm({...recordForm, child_id: e.target.value})} className="border border-gray-200 rounded-xl px-3 py-2 text-xs outline-none">
                    {childrenList.map(c => <option key={c.id} value={c.id}>{formatChildName(c.name)} (#{c.id})</option>)}
                  </select>
                  <input type="number" step="0.1" placeholder={t.weightPlaceholder} required value={recordForm.weight} onChange={e => setRecordForm({...recordForm, weight: e.target.value})} className="border border-gray-200 rounded-xl px-3 py-2 text-xs outline-none" />
                  <input type="number" step="0.1" placeholder={t.heightPlaceholder} required value={recordForm.height} onChange={e => setRecordForm({...recordForm, height: e.target.value})} className="border border-gray-200 rounded-xl px-3 py-2 text-xs outline-none" />
                  <button type="submit" className="bg-green-600 hover:bg-green-700 text-white font-bold text-xs rounded-xl py-2 px-4 cursor-pointer">{t.calcSaveBtn}</button>
                </form>
              </div>

              <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                <h3 className="text-base font-bold mb-4">{t.historyTitle} ({regionRecords.length})</h3>
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-gray-100 text-gray-500">
                      <th className="pb-3">{t.thName}</th>
                      <th className="pb-3">{t.weightLabel} ({t.units.kg})</th>
                      <th className="pb-3">{t.heightLabel} ({t.units.cm})</th>
                      <th className="pb-3">{t.units.bmi}</th>
                      <th className="pb-3">{t.thStatus}</th>
                      <th className="pb-3">{t.thRecordedOn}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {regionRecords.map(rec => (
                      <tr key={rec.id} className="hover:bg-gray-50">
                        <td className="py-3 font-bold">{formatChildName(rec.child_name)}</td>
                        <td className="py-3">{rec.weight} {t.units.kg}</td>
                        <td className="py-3">{rec.height} {t.units.cm}</td>
                        <td className="py-3 font-semibold">{rec.bmi}</td>
                        <td className="py-3">
                          <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${rec.growth_status === 'Healthy' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                            {t.statuses[rec.growth_status] || rec.growth_status}
                          </span>
                        </td>
                        <td className="py-3 text-gray-500">{new Date(rec.date_recorded).toLocaleDateString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ================= TAB 4: SMART MEAL PLANNER ================= */}
          {activeTab === 'meals' && (
            <div className="space-y-5">
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 space-y-6">
              <div className="flex justify-between items-center">
                <div>
                  <h2 className="text-lg font-bold">{t.icdsPlannerTitle}</h2>
                  <p className="text-xs text-gray-500">{t.icdsPlannerSub}</p>
                  <p className="mt-1 text-[10px] font-medium text-purple-700">Powered by Gemini AI</p>
                </div>
                <div className="flex gap-3 items-center">
                  {planGeneratedBanner && (
                    <span className="text-xs bg-green-100 text-green-800 font-bold px-3 py-1.5 rounded-xl">{t.newPlanBanner}</span>
                  )}
                  <select 
                    value={ageGroup} 
                    onChange={(e) => {
                      setAgeGroup(e.target.value);
                      setPlanIndex(0);
                      setAiMealPlan(null);
                      setPlanError('');
                    }} 
                    className="border border-gray-200 rounded-xl px-3 py-2 text-xs cursor-pointer"
                  >
                    <option value="0-2 Years">{t.ageGroups['0-2 Years']}</option>
                    <option value="3-5 Years">{t.ageGroups['3-5 Years']}</option>
                    <option value="6+ Years">{t.ageGroups['6+ Years']}</option>
                  </select>
                  <select 
                    value={dietType} 
                    onChange={(e) => {
                      setDietType(e.target.value);
                      setPlanIndex(0);
                      setAiMealPlan(null);
                      setPlanError('');
                    }} 
                    className="border border-gray-200 rounded-xl px-3 py-2 text-xs cursor-pointer"
                  >
                    <option value="Vegetarian">{t.diets.Vegetarian}</option>
                    <option value="Non-Vegetarian">{t.diets['Non-Vegetarian']}</option>
                  </select>
                  <button onClick={handleGeneratePlan} disabled={loadingPlan} className="bg-[#6C5CE7] hover:bg-[#5B4BC4] text-white px-4 py-2 rounded-xl text-xs font-bold cursor-pointer active:scale-95 transition disabled:cursor-not-allowed disabled:opacity-60">
                    {loadingPlan ? t.generatingBtn : t.generatePlanBtn}
                  </button>
                </div>
              </div>

              {planError && <p role="alert" className="rounded-lg bg-red-50 px-4 py-2 text-sm text-red-700">{planError}</p>}

              <div className="grid grid-cols-3 gap-6">
                <div className="bg-blue-50 p-6 rounded-2xl border border-blue-100 text-center">
                  <div className="text-4xl mb-2">🥣</div>
                  <h4 className="font-bold text-sm text-blue-950">{t.morningBreakfast}</h4>
                  <p className="text-sm text-gray-800 mt-2 font-semibold">{localizedMealPlan.breakfast}</p>
                </div>
                <div className="bg-amber-50 p-6 rounded-2xl border border-amber-100 text-center">
                  <div className="text-4xl mb-2">🍛</div>
                  <h4 className="font-bold text-sm text-amber-950">{t.midDayLunch}</h4>
                  <p className="text-sm text-gray-800 mt-2 font-semibold">{localizedMealPlan.lunch}</p>
                </div>
                <div className="bg-green-50 p-6 rounded-2xl border border-green-100 text-center">
                  <div className="text-4xl mb-2">🍌</div>
                  <h4 className="font-bold text-sm text-green-950">{t.eveningSnackTitle}</h4>
                  <p className="text-sm text-gray-800 mt-2 font-semibold">{localizedMealPlan.eveningSnack}</p>
                </div>
              </div>

              {aiMealPlan?.safety_note && (
                <p className="rounded-lg bg-amber-50 px-4 py-2 text-xs text-amber-900">{aiMealPlan.safety_note}</p>
              )}

              <div className="flex justify-between items-center bg-purple-50 px-5 py-3.5 rounded-xl border border-purple-100 text-xs">
                <span className="font-bold text-purple-950">{t.nutritionalTarget} ({t.ageGroups[ageGroup]} • {t.diets[dietType]}):</span>
                <div className="flex gap-6 font-semibold text-purple-900">
                  <span>{t.dailyEnergy} <b>{localizedMealPlan.calories}</b></span>
                  <span>{t.proteinAllowance} <b>{localizedMealPlan.protein}</b></span>
                  <span>{aiMealPlan ? 'Review age suitability and allergies' : t.poshanCompliant}</span>
                </div>
              </div>
            </div>
            {currentUser.role === 'admin' && <MealPlanReview refreshKey={mealPlanRefreshKey} />}
            </div>
          )}


          {/* ================= TAB 5: AWARENESS CENTRE ================= */}
          {activeTab === 'awareness' && (
            <div className="space-y-6">
              <div className="grid grid-cols-3 gap-6">
                {t.articles.map((art, i) => (
                  <div key={i} className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 space-y-3">
                    <div className="text-4xl">{art.emoji}</div>
                    <span className="inline-block bg-purple-100 text-purple-800 text-[10px] font-bold px-2.5 py-0.5 rounded-full">{art.tag}</span>
                    <h3 className="font-bold text-base text-gray-800">{art.title}</h3>
                    <p className="text-xs text-gray-600 leading-relaxed">{art.desc}</p>
                  </div>
                ))}
              </div>
              {currentUser.role === 'admin' && <AdminContentPanel />}
            </div>
          )}

          {/* ================= TAB 6: REPORTS & ANALYTICS ================= */}
          {activeTab === 'reports' && (
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 space-y-5">
              <div className="flex justify-between items-center">
                <div>
                  <h2 className="text-lg font-bold">{t.monthlyReportTitle}</h2>
                  <p className="text-xs text-gray-500">{t.monthlyReportSub}</p>
                </div>
                <button onClick={exportCSV} className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer">
                  <Download size={16}/> {t.downloadCsvBtn}
                </button>
              </div>
              <div className="grid grid-cols-3 gap-4 text-center">
                <div className="bg-purple-50 p-5 rounded-2xl"><p className="text-xs text-gray-500">{t.totalEnrolled}</p><p className="text-2xl font-extrabold text-purple-900 mt-1">{regionChildren.length}</p></div>
                <div className="bg-green-50 p-5 rounded-2xl"><p className="text-xs text-gray-500">{t.healthyGrowthRate}</p><p className="text-2xl font-extrabold text-green-900 mt-1">{healthPercentage}%</p></div>
                <div className="bg-red-50 p-5 rounded-2xl"><p className="text-xs text-gray-500">{t.malnutritionAlerts}</p><p className="text-2xl font-extrabold text-red-900 mt-1">{alertCount}</p></div>
              </div>
            </div>
          )}

          {/* ================= TAB 7: SETTINGS ================= */}
          {activeTab === 'settings' && (
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 max-w-xl space-y-4">
              <h2 className="text-lg font-bold">{t.settingsTitle}</h2>
              <div className="space-y-3 text-xs">
                <div>
                  <label className="font-bold text-gray-600 block mb-1">{t.workerNameLabel}</label>
                  <input type="text" value={displayedWorkerName} onChange={e => setWorkerProfile({...workerProfile, name: e.target.value})} className="w-full border border-gray-200 rounded-xl px-3 py-2" />
                </div>
                <div>
                  <label className="font-bold text-gray-600 block mb-1">{t.centerCodeLabel}</label>
                  <input type="text" value={workerProfile.centerCode} onChange={e => setWorkerProfile({...workerProfile, centerCode: e.target.value})} className="w-full border border-gray-200 rounded-xl px-3 py-2" />
                </div>
                <div>
                  <label className="font-bold text-gray-600 block mb-1">{t.districtStateLabel}</label>
                  <input type="text" value={displayedDistrict} onChange={e => setWorkerProfile({...workerProfile, district: e.target.value})} className="w-full border border-gray-200 rounded-xl px-3 py-2" />
                </div>
                <button onClick={() => { setSavedNotice(true); setTimeout(() => setSavedNotice(false), 2500); }} className="bg-[#6C5CE7] text-white px-5 py-2.5 rounded-xl font-bold cursor-pointer">
                  {t.saveSettingsBtn}
                </button>
                {savedNotice && <p className="text-green-600 font-bold">{t.settingsSavedMsg}</p>}
              </div>
            </div>
          )}

          {/* NUTRICARE AI CHATBOT */}
          <div className="fixed bottom-5 right-5 z-50">
            {chatOpen ? (
              <div className="w-[min(24rem,calc(100vw-2rem))] h-[min(34rem,calc(100vh-7rem))] bg-white rounded-2xl shadow-2xl border border-purple-100 flex flex-col overflow-hidden">
                <div className="bg-gradient-to-r from-purple-600 to-indigo-600 text-white p-4 flex justify-between items-center">
                  <div>
                    <h3 className="font-bold flex items-center gap-2">
                      <Sparkles size={18} /> NutriCare AI
                    </h3>
                    <p className="text-xs text-purple-100">Your child nutrition assistant</p>
                  </div>
                  <button type="button" onClick={() => setChatOpen(false)} aria-label="Close NutriCare AI chat" className="hover:bg-white/20 rounded-lg p-1">
                    <X size={20} />
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto p-3 space-y-3 bg-gray-50" aria-live="polite">
                  {aiMessages.length === 0 && (
                    <div className="text-center mt-12 px-3">
                      <div className="text-4xl mb-3">🤖</div>
                      <h3 className="font-bold text-gray-800">Hello! I'm NutriCare AI</h3>
                      <p className="text-sm text-gray-500 mt-2">Ask me about child nutrition and healthy meals.</p>
                    </div>
                  )}

                  {aiMessages.map((message, index) => (
                    <div key={`${message.role}-${index}`} className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-[85%] p-3 rounded-2xl text-sm whitespace-pre-wrap break-words ${message.role === 'user' ? 'bg-purple-600 text-white rounded-br-sm' : 'bg-white text-gray-800 shadow-sm border rounded-bl-sm'}`}>
                        {message.text}
                      </div>
                    </div>
                  ))}

                  {aiLoading && <p className="text-xs text-purple-600 animate-pulse">NutriCare AI is thinking...</p>}
                  {aiError && <p role="alert" className="text-xs text-red-600">{aiError}</p>}
                </div>

                <form onSubmit={handleAskAI} className="p-3 border-t flex gap-2 bg-white">
                  <input
                    type="text"
                    value={aiQuestion}
                    onChange={event => setAiQuestion(event.target.value)}
                    placeholder="Ask about child nutrition..."
                    aria-label="Your question for NutriCare AI"
                    className="flex-1 min-w-0 border rounded-xl px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-purple-400"
                  />
                  <button type="submit" disabled={aiLoading || !aiQuestion.trim()} aria-label="Send question" className="bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white p-3 rounded-xl">
                    <ArrowRight size={18} />
                  </button>
                </form>
              </div>
            ) : (
              <button type="button" onClick={() => setChatOpen(true)} aria-label="Open NutriCare AI chat" title="Chat with NutriCare AI" className="bg-gradient-to-r from-purple-600 to-indigo-600 hover:scale-105 text-white p-4 rounded-full shadow-xl transition-transform">
                <Sparkles size={26} />
              </button>
            )}
          </div>

          {/* FOOTER */}
          <footer className="pt-2 pb-4 flex justify-between items-center text-[11px] text-gray-500 border-t border-gray-200/70">
            <p><strong className="text-gray-800">NutriCare+</strong> | {t.footerDept}</p>
            <p className="text-green-700 font-medium">{t.footerTagline}</p>
          </footer>

        </div>
      </main>
    </div>
  );
}