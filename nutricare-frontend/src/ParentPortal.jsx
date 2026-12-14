import { useEffect, useMemo, useState } from 'react';
import {
  Bell, BookOpen, Calendar, CheckCircle2, Clock3, Home, Menu,
  Sprout, TrendingUp, UserRound, Weight, Ruler, Utensils, X
} from 'lucide-react';
import {
  CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis
} from 'recharts';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';
const LANGUAGE_CODES = { English: 'en', ಕನ್ನಡ: 'kn', हिन्दी: 'hi' };

const COPY = {
  English: {
    dashboard: 'Dashboard', profile: 'My Child', growth: 'Growth Tracker', meals: 'My Diet Plan',
    recipes: 'Healthy Recipes', awareness: 'Awareness Centre', notifications: 'Notifications',
    progress: 'My Child’s Progress', welcome: 'Your child’s health and nutrition',
    weight: 'Latest weight', height: 'Latest height', todayMeals: 'Today’s meal plan',
    reminder: 'Next growth measurement', noChildren: 'No child profile is linked to this account yet.',
    noRecord: 'No measurement recorded yet', unavailable: 'Not available in the published record',
    empty: 'No published information is available yet.', loading: 'Loading your information…',
    retry: 'Try again', signOut: 'Sign out', profileTitle: 'Child profile',
    dob: 'Date of birth', age: 'Age', gender: 'Gender', centre: 'Anganwadi centre',
    guardian: 'Parent / guardian', photo: 'Profile photograph', measurements: 'Growth history',
    weightHistory: 'Weight history (kg)', heightHistory: 'Height history (cm)',
    reference: 'Growth reference', date: 'Date', plan: 'Published meal plans',
    from: 'From', to: 'To', breakfast: 'Breakfast', lunch: 'Lunch',
    snack: 'Evening Snack', dinner: 'Dinner', ingredients: 'Ingredients',
    nutrition: 'Nutritional information', preparation: 'Preparation instructions',
    recommendation: 'Age-appropriate recommendation', completed: 'Completed',
    markComplete: 'Mark as completed', saving: 'Saving…', completedOn: 'Completed on',
    search: 'Search', category: 'Category', preparationTime: 'Preparation time',
    benefits: 'Nutritional benefits', suitableAge: 'Suitable age group',
    markRead: 'Mark as read', read: 'Read', unread: 'Unread',
    noReminder: 'No upcoming measurement reminder is available.',
    noMeasurements: 'No growth measurements are available yet.',
    mealHistory: 'Meal completion history', recentUpdates: 'Recent updates',
    seeProfile: 'View profile', noErrors: 'Unable to load information. Please try again.',
    selectChild: 'Select child', notProvided: 'Not provided',
    medicalNote: 'Growth references are informational only and are not a medical diagnosis.',
    noPlanToday: 'No meal plan published for today.',
    samplePlan: 'Sample meal plan', publishedPlan: 'Published by Admin',
    sampleNotice: 'Sample menu only. Calorie and protein values are approximate; check age suitability, allergies, and portion sizes.',
    suggestedTime: 'Suggested time', calories: 'Approx. calories', protein: 'Approx. protein',
    confirmedPlanNeeded: 'A suitable plan has not been published yet. Please check with your Anganwadi worker.',
    infantFeeding: 'For infants under 6 months, follow feeding guidance from your healthcare professional.'
  },
  ಕನ್ನಡ: {
    dashboard: 'ಡ್ಯಾಶ್‌ಬೋರ್ಡ್', profile: 'ನನ್ನ ಮಗು', growth: 'ಬೆಳವಣಿಗೆ ಟ್ರ್ಯಾಕರ್',
    meals: 'ನನ್ನ ಆಹಾರ ಯೋಜನೆ', recipes: 'ಆರೋಗ್ಯಕರ ಪಾಕವಿಧಾನಗಳು',
    awareness: 'ಜಾಗೃತಿ ಕೇಂದ್ರ', notifications: 'ಅಧಿಸೂಚನೆಗಳು',
    progress: 'ನನ್ನ ಮಗುವಿನ ಪ್ರಗತಿ', welcome: 'ನಿಮ್ಮ ಮಗುವಿನ ಆರೋಗ್ಯ ಮತ್ತು ಪೋಷಣೆ',
    weight: 'ಇತ್ತೀಚಿನ ತೂಕ', height: 'ಇತ್ತೀಚಿನ ಎತ್ತರ', todayMeals: 'ಇಂದಿನ ಆಹಾರ ಯೋಜನೆ',
    reminder: 'ಮುಂದಿನ ಬೆಳವಣಿಗೆ ಅಳತೆ', noChildren: 'ಈ ಖಾತೆಗೆ ಯಾವುದೇ ಮಗುವಿನ ಪ್ರೊಫೈಲ್ ಲಿಂಕ್ ಆಗಿಲ್ಲ.',
    noRecord: 'ಇನ್ನೂ ಯಾವುದೇ ಅಳತೆ ದಾಖಲಾಗಿಲ್ಲ', unavailable: 'ಪ್ರಕಟಿತ ದಾಖಲೆಯಲ್ಲಿ ಲಭ್ಯವಿಲ್ಲ',
    empty: 'ಪ್ರಕಟಿತ ಮಾಹಿತಿ ಇನ್ನೂ ಲಭ್ಯವಿಲ್ಲ.', loading: 'ನಿಮ್ಮ ಮಾಹಿತಿಯನ್ನು ಲೋಡ್ ಮಾಡಲಾಗುತ್ತಿದೆ…',
    retry: 'ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ', signOut: 'ಸೈನ್ ಔಟ್', profileTitle: 'ಮಗುವಿನ ಪ್ರೊಫೈಲ್',
    dob: 'ಜನ್ಮ ದಿನಾಂಕ', age: 'ವಯಸ್ಸು', gender: 'ಲಿಂಗ', centre: 'ಅಂಗನವಾಡಿ ಕೇಂದ್ರ',
    guardian: 'ಪೋಷಕರು / ಪಾಲಕರು', photo: 'ಪ್ರೊಫೈಲ್ ಫೋಟೋ', measurements: 'ಬೆಳವಣಿಗೆ ಇತಿಹಾಸ',
    weightHistory: 'ತೂಕ ಇತಿಹಾಸ (ಕೆ.ಜಿ)', heightHistory: 'ಎತ್ತರ ಇತಿಹಾಸ (ಸೆಂ.ಮೀ)',
    reference: 'ಬೆಳವಣಿಗೆ ಉಲ್ಲೇಖ', date: 'ದಿನಾಂಕ', plan: 'ಪ್ರಕಟಿತ ಆಹಾರ ಯೋಜನೆಗಳು',
    from: 'ಇಂದಿನಿಂದ', to: 'ಇಲ್ಲಿಯವರೆಗೆ', breakfast: 'ಉಪಾಹಾರ', lunch: 'ಮಧ್ಯಾಹ್ನದ ಊಟ',
    snack: 'ಸಂಜೆಯ ತಿಂಡಿ', dinner: 'ರಾತ್ರಿ ಊಟ', ingredients: 'ಪದಾರ್ಥಗಳು',
    nutrition: 'ಪೌಷ್ಟಿಕ ಮಾಹಿತಿ', preparation: 'ತಯಾರಿಸುವ ವಿಧಾನ',
    recommendation: 'ವಯಸ್ಸಿಗೆ ತಕ್ಕ ಶಿಫಾರಸು', completed: 'ಪೂರ್ಣಗೊಂಡಿದೆ',
    markComplete: 'ಪೂರ್ಣಗೊಂಡಿದೆ ಎಂದು ಗುರುತಿಸಿ', saving: 'ಉಳಿಸಲಾಗುತ್ತಿದೆ…',
    completedOn: 'ಪೂರ್ಣಗೊಂಡ ದಿನಾಂಕ', search: 'ಹುಡುಕಿ', category: 'ವರ್ಗ',
    preparationTime: 'ತಯಾರಿ ಸಮಯ', benefits: 'ಪೌಷ್ಟಿಕ ಪ್ರಯೋಜನಗಳು',
    suitableAge: 'ಸೂಕ್ತ ವಯೋಮಿತಿ', markRead: 'ಓದಿದಂತೆ ಗುರುತಿಸಿ', read: 'ಓದಿದೆ',
    unread: 'ಓದಿಲ್ಲ', noReminder: 'ಮುಂದಿನ ಅಳತೆ ಜ್ಞಾಪನೆ ಲಭ್ಯವಿಲ್ಲ.',
    noMeasurements: 'ಬೆಳವಣಿಗೆ ಅಳತೆಗಳು ಇನ್ನೂ ಲಭ್ಯವಿಲ್ಲ.',
    mealHistory: 'ಆಹಾರ ಪೂರ್ಣಗೊಳಿಸಿದ ಇತಿಹಾಸ', recentUpdates: 'ಇತ್ತೀಚಿನ ನವೀಕರಣಗಳು',
    seeProfile: 'ಪ್ರೊಫೈಲ್ ನೋಡಿ', noErrors: 'ಮಾಹಿತಿ ಲೋಡ್ ಆಗಲಿಲ್ಲ. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.',
    selectChild: 'ಮಗುವನ್ನು ಆಯ್ಕೆಮಾಡಿ', notProvided: 'ಒದಗಿಸಿಲ್ಲ',
    medicalNote: 'ಬೆಳವಣಿಗೆ ಉಲ್ಲೇಖ ಮಾಹಿತಿ ಮಾತ್ರ; ಇದು ವೈದ್ಯಕೀಯ ರೋಗನಿರ್ಣಯವಲ್ಲ.',
    noPlanToday: 'ಇಂದು ಯಾವುದೇ ಆಹಾರ ಯೋಜನೆ ಪ್ರಕಟಿಸಿಲ್ಲ.',
    samplePlan: 'ಮಾದರಿ ಆಹಾರ ಯೋಜನೆ', publishedPlan: 'ನಿರ್ವಾಹಕರಿಂದ ಪ್ರಕಟಿಸಲಾಗಿದೆ',
    sampleNotice: 'ಇದು ಮಾದರಿ ಮೆನು ಮಾತ್ರ. ಕ್ಯಾಲೊರಿ ಮತ್ತು ಪ್ರೋಟೀನ್ ಅಂದಾಜು; ವಯಸ್ಸು, ಅಲರ್ಜಿ ಮತ್ತು ಪ್ರಮಾಣವನ್ನು ಪರಿಶೀಲಿಸಿ.',
    suggestedTime: 'ಸೂಚಿತ ಸಮಯ', calories: 'ಅಂದಾಜು ಕ್ಯಾಲೊರಿ', protein: 'ಅಂದಾಜು ಪ್ರೋಟೀನ್',
    confirmedPlanNeeded: 'ಸೂಕ್ತ ಯೋಜನೆ ಇನ್ನೂ ಪ್ರಕಟವಾಗಿಲ್ಲ. ಅಂಗನವಾಡಿ ಕಾರ್ಯಕರ್ತರನ್ನು ಸಂಪರ್ಕಿಸಿ.',
    infantFeeding: '6 ತಿಂಗಳಿಗಿಂತ ಕಡಿಮೆ ವಯಸ್ಸಿನ ಶಿಶುಗಳಿಗೆ ಆರೋಗ್ಯ ವೃತ್ತಿಪರರ ಆಹಾರ ಸಲಹೆಯನ್ನು ಅನುಸರಿಸಿ.'
  },
  हिन्दी: {
    dashboard: 'डैशबोर्ड', profile: 'मेरा बच्चा', growth: 'विकास ट्रैकर',
    meals: 'मेरी भोजन योजना', recipes: 'स्वस्थ व्यंजन',
    awareness: 'जागरूकता केंद्र', notifications: 'सूचनाएं',
    progress: 'मेरे बच्चे की प्रगति', welcome: 'आपके बच्चे का स्वास्थ्य और पोषण',
    weight: 'नवीनतम वज़न', height: 'नवीनतम लंबाई', todayMeals: 'आज की भोजन योजना',
    reminder: 'अगला विकास माप', noChildren: 'इस खाते से कोई बाल प्रोफ़ाइल लिंक नहीं है।',
    noRecord: 'अभी तक कोई माप दर्ज नहीं है', unavailable: 'प्रकाशित रिकॉर्ड में उपलब्ध नहीं',
    empty: 'अभी कोई प्रकाशित जानकारी उपलब्ध नहीं है।', loading: 'आपकी जानकारी लोड हो रही है…',
    retry: 'फिर कोशिश करें', signOut: 'साइन आउट', profileTitle: 'बच्चे की प्रोफ़ाइल',
    dob: 'जन्म तिथि', age: 'आयु', gender: 'लिंग', centre: 'आंगनवाड़ी केंद्र',
    guardian: 'माता-पिता / अभिभावक', photo: 'प्रोफ़ाइल फ़ोटो', measurements: 'विकास इतिहास',
    weightHistory: 'वज़न इतिहास (किग्रा)', heightHistory: 'लंबाई इतिहास (सेमी)',
    reference: 'विकास संदर्भ', date: 'तारीख', plan: 'प्रकाशित भोजन योजनाएं',
    from: 'से', to: 'तक', breakfast: 'नाश्ता', lunch: 'दोपहर का भोजन',
    snack: 'शाम का नाश्ता', dinner: 'रात का खाना', ingredients: 'सामग्री',
    nutrition: 'पोषण संबंधी जानकारी', preparation: 'बनाने की विधि',
    recommendation: 'आयु-उपयुक्त सुझाव', completed: 'पूरा हुआ',
    markComplete: 'पूरा हुआ चिह्नित करें', saving: 'सहेजा जा रहा है…',
    completedOn: 'पूरा होने की तारीख', search: 'खोजें', category: 'श्रेणी',
    preparationTime: 'तैयारी का समय', benefits: 'पोषण संबंधी लाभ',
    suitableAge: 'उपयुक्त आयु वर्ग', markRead: 'पढ़ा हुआ चिह्नित करें', read: 'पढ़ा हुआ',
    unread: 'अपठित', noReminder: 'आगामी माप अनुस्मारक उपलब्ध नहीं है।',
    noMeasurements: 'अभी कोई विकास माप उपलब्ध नहीं है।',
    mealHistory: 'भोजन पूरा करने का इतिहास', recentUpdates: 'हाल के अपडेट',
    seeProfile: 'प्रोफ़ाइल देखें', noErrors: 'जानकारी लोड नहीं हुई। फिर कोशिश करें।',
    selectChild: 'बच्चा चुनें', notProvided: 'उपलब्ध नहीं',
    medicalNote: 'विकास संदर्भ केवल जानकारी के लिए है, यह चिकित्सीय निदान नहीं है।',
    noPlanToday: 'आज के लिए कोई भोजन योजना प्रकाशित नहीं है।',
    samplePlan: 'नमूना भोजन योजना', publishedPlan: 'एडमिन द्वारा प्रकाशित',
    sampleNotice: 'केवल नमूना मेनू। कैलोरी और प्रोटीन अनुमानित हैं; आयु, एलर्जी और मात्रा की पुष्टि करें।',
    suggestedTime: 'सुझाया गया समय', calories: 'अनुमानित कैलोरी', protein: 'अनुमानित प्रोटीन',
    confirmedPlanNeeded: 'उपयुक्त योजना अभी प्रकाशित नहीं हुई है। कृपया आंगनवाड़ी कार्यकर्ता से संपर्क करें।',
    infantFeeding: '6 महीने से कम उम्र के शिशुओं के लिए स्वास्थ्य पेशेवर की सलाह का पालन करें।'
  }
};

async function request(path, options = {}) {
  const token = sessionStorage.getItem('nutricareToken');
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers,
      Authorization: `Bearer ${token}`
    }
  });
  if (response.status === 401) window.dispatchEvent(new Event('nutricare-auth-expired'));
  const body = await response.json();
  if (!response.ok || !body.success) {
    throw new Error(body.message || 'Unable to load information.');
  }
  return body.data;
}

function ageFromDob(value) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  const now = new Date();
  let age = now.getFullYear() - date.getFullYear();
  if (now.getMonth() < date.getMonth() ||
      (now.getMonth() === date.getMonth() && now.getDate() < date.getDate())) age -= 1;
  return Math.max(0, age);
}

function ageInMonths(value) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  const now = new Date();
  let months = (now.getFullYear() - date.getFullYear()) * 12 + now.getMonth() - date.getMonth();
  if (now.getDate() < date.getDate()) months -= 1;
  return months < 0 ? null : months;
}

const MEAL_SCHEDULE = [
  { type: 'breakfast', time: '8:00–9:00 AM', icon: '🥣', tone: 'bg-amber-50 border-amber-100' },
  { type: 'lunch', time: '12:30–1:30 PM', icon: '🍛', tone: 'bg-green-50 border-green-100' },
  { type: 'evening_snack', time: '4:00–5:00 PM', icon: '🍌', tone: 'bg-orange-50 border-orange-100' },
  { type: 'dinner', time: '7:00–8:00 PM', icon: '🍲', tone: 'bg-violet-50 border-violet-100' }
];

function sampleMealPlan(child) {
  const ageMonths = ageInMonths(child?.date_of_birth);
  if (ageMonths === null || ageMonths < 6 || !['Vegetarian', 'Non-Vegetarian'].includes(child.food_preference)) return null;

  const toddler = ageMonths < 36;
  const nonVegetarian = child.food_preference === 'Non-Vegetarian';
  const meals = toddler
    ? (nonVegetarian
      ? [
          ['breakfast', 'Soft egg and idli mash', 220, 9],
          ['lunch', 'Soft rice, dal and shredded chicken', 300, 14],
          ['evening_snack', 'Mashed banana', 110, 1],
          ['dinner', 'Soft vegetable and egg khichdi', 270, 10]
        ]
      : [
          ['breakfast', 'Soft ragi porridge', 200, 6],
          ['lunch', 'Soft rice and moong dal khichdi', 290, 10],
          ['evening_snack', 'Mashed banana', 110, 1],
          ['dinner', 'Soft vegetable and dal khichdi', 260, 9]
        ])
    : (nonVegetarian
      ? [
          ['breakfast', 'Egg dosa with mild chutney', 310, 13],
          ['lunch', 'Rice, dal and chicken curry', 470, 22],
          ['evening_snack', 'Banana and plain yogurt', 180, 6],
          ['dinner', 'Chapati with egg curry', 400, 18]
        ]
      : [
          ['breakfast', 'Ragi dosa with plain yogurt', 280, 9],
          ['lunch', 'Rice, dal and mixed vegetables', 430, 14],
          ['evening_snack', 'Seasonal fruit and roasted chana', 170, 6],
          ['dinner', 'Chapati with vegetable curry', 370, 11]
        ]);

  return {
    id: 'sample',
    is_sample: true,
    meals: meals.map(([type, name, calories, protein]) => ({ type, name, calories, protein }))
  };
}

function shortDate(value, language) {
  if (!value) return '';
  return new Date(value).toLocaleDateString(language === 'ಕನ್ನಡ' ? 'kn-IN' : language === 'हिन्दी' ? 'hi-IN' : 'en-IN');
}

function localDateValue(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function EmptyState({ children }) {
  return <div className="rounded-xl border border-dashed border-gray-200 bg-gray-50 px-5 py-8 text-center text-sm text-gray-500">{children}</div>;
}

function InfoCard({ title, value, icon: Icon, tone, onClick }) {
  const Container = onClick ? 'button' : 'div';
  return (
    <Container {...(onClick ? { type: 'button', onClick } : {})} className={`${tone} flex w-full items-center gap-4 rounded-2xl p-4 text-left shadow-sm`}>
      <span className="rounded-xl bg-white/80 p-2.5"><Icon size={22} /></span>
      <span className="min-w-0">
        <span className="block text-xs font-bold">{title}</span>
        <span className="mt-1 block truncate text-lg font-extrabold">{value}</span>
      </span>
    </Container>
  );
}

export default function ParentPortal({ user, onLogout }) {
  const [language, setLanguage] = useState('English');
  const [activeTab, setActiveTab] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [loading, setLoading] = useState(true);
  const [reloadCount, setReloadCount] = useState(0);
  const [savingId, setSavingId] = useState('');
  const [error, setError] = useState('');
  const [portalData, setPortalData] = useState({
    profile: null, dashboard: null, progress: [], notifications: [], recipes: [], awareness: []
  });
  const [selectedChildId, setSelectedChildId] = useState('');
  const [mealPlans, setMealPlans] = useState([]);
  const [todayMealPlan, setTodayMealPlan] = useState(null);
  const [todayPlanReady, setTodayPlanReady] = useState(false);
  const [todayPlanChildId, setTodayPlanChildId] = useState('');
  const [growthData, setGrowthData] = useState(null);
  const [mealCompletions, setMealCompletions] = useState([]);
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [recipeSearch, setRecipeSearch] = useState('');
  const [recipeCategory, setRecipeCategory] = useState('All');
  const [articleSearch, setArticleSearch] = useState('');
  const t = COPY[language];
  const languageCode = LANGUAGE_CODES[language];
  const children = portalData.profile?.children || [];
  const selectedChild = children.find(child => String(child.id) === String(selectedChildId)) || children[0];
  const planLoadedForChild = String(todayPlanChildId) === String(selectedChild?.id);
  const displayedTodayMealPlan = planLoadedForChild
    ? todayMealPlan || (todayPlanReady ? sampleMealPlan(selectedChild) : null)
    : null;
  const selectedChildAgeMonths = ageInMonths(selectedChild?.date_of_birth);
  const planUnavailableMessage = selectedChildAgeMonths !== null && selectedChildAgeMonths < 6
    ? t.infantFeeding
    : t.confirmedPlanNeeded;
  const selectedChildIdForGrowth = selectedChild?.id;
  const selectedProgress = portalData.progress.find(item => String(item.child.id) === String(selectedChild?.id));
  const dashboardChild = portalData.dashboard?.children?.find(child => String(child.id) === String(selectedChild?.id));
  const currentGrowthData = String(growthData?.child?.id) === String(selectedChild?.id) ? growthData : null;
  const latestMeasurement = currentGrowthData?.latest || selectedProgress?.records?.[0] || dashboardChild?.latest_measurement || null;
  const navItems = [
    { id: 'dashboard', label: t.dashboard, icon: Home },
    { id: 'profile', label: t.profile, icon: UserRound },
    { id: 'growth', label: t.growth, icon: TrendingUp },
    { id: 'meals', label: t.meals, icon: Calendar },
    { id: 'recipes', label: t.recipes, icon: Utensils },
    { id: 'awareness', label: t.awareness, icon: BookOpen },
    { id: 'notifications', label: t.notifications, icon: Bell },
    { id: 'progress', label: t.progress, icon: CheckCircle2 }
  ];

  useEffect(() => {
    let active = true;
    async function fetchPortal() {
      try {
        const [profile, dashboard, progress, notifications, recipes, awareness] = await Promise.all([
          request('/parent/profile'),
          request('/parent/dashboard'),
          request('/parent/progress'),
          request('/parent/notifications'),
          request(`/parent/recipes?language=${languageCode}`),
          request(`/parent/awareness?language=${languageCode}`)
        ]);
        if (!active) return;
        setError('');
        setPortalData({ profile, dashboard, progress, notifications, recipes, awareness });
        setSelectedChildId(current => {
          if (profile.children.some(child => String(child.id) === String(current))) return current;
          return profile.children.length ? String(profile.children[0].id) : '';
        });
      } catch (loadError) {
        if (active) setError(loadError.message || t.noErrors);
      } finally {
        if (active) setLoading(false);
      }
    }
    fetchPortal();
    return () => { active = false; };
  }, [languageCode, reloadCount, t.noErrors]);

  useEffect(() => {
    let active = true;
    if (!selectedChildIdForGrowth) return undefined;
    request(`/parent/children/${selectedChildIdForGrowth}/growth`)
      .then(data => {
        if (active) setGrowthData(data);
      })
      .catch(loadError => {
        if (active) setError(loadError.message || t.noErrors);
      });
    return () => { active = false; };
  }, [selectedChildIdForGrowth, t.noErrors]);

  useEffect(() => {
    let active = true;
    async function loadMeals() {
      if (!selectedChild) {
        return;
      }
      const params = new URLSearchParams({ childId: String(selectedChild.id) });
      if (fromDate) params.set('from', fromDate);
      if (toDate) params.set('to', toDate);
      try {
        const [plans, completions] = await Promise.all([
          request(`/parent/meal-plans?${params}`),
          request('/parent/meal-completions')
        ]);
        if (active) {
          setMealPlans(plans);
          setMealCompletions(completions.filter(item => String(item.child_id) === String(selectedChild.id)));
        }
      } catch (loadError) {
        if (active) setError(loadError.message || t.noErrors);
      }
    }
    loadMeals();
    return () => { active = false; };
  }, [selectedChild, fromDate, toDate, t.noErrors]);

  useEffect(() => {
    let active = true;
    if (!selectedChild) return undefined;

    setTodayMealPlan(null);
    setTodayPlanReady(false);
    const refreshTodayPlan = async () => {
      try {
        const plans = await request(`/parent/meal-plans?childId=${encodeURIComponent(selectedChild.id)}`);
        if (active) {
          setTodayMealPlan(plans[0] || null);
          setTodayPlanChildId(String(selectedChild.id));
          setTodayPlanReady(true);
        }
      } catch (loadError) {
        if (active) setError(loadError.message || t.noErrors);
      }
    };

    refreshTodayPlan();
    const intervalId = window.setInterval(refreshTodayPlan, 60_000);
    return () => {
      active = false;
      window.clearInterval(intervalId);
    };
  }, [selectedChild, t.noErrors]);

  const markMealComplete = async (plan, mealType) => {
    const mealDate = localDateValue();
    const key = `${plan.id}-${mealType}`;
    setSavingId(key);
    setError('');
    try {
      await request('/parent/meal-completions', {
        method: 'POST',
        body: JSON.stringify({
          child_id: selectedChild.id,
          meal_plan_id: plan.id,
          meal_type: mealType,
          meal_date: mealDate
        })
      });
      const completions = await request('/parent/meal-completions');
      setMealCompletions(completions.filter(item => String(item.child_id) === String(selectedChild.id)));
      const progress = await request('/parent/progress');
      setPortalData(current => ({ ...current, progress }));
    } catch (saveError) {
      setError(saveError.message || t.noErrors);
    } finally {
      setSavingId('');
    }
  };

  const markNotificationRead = async (notificationId) => {
    setError('');
    try {
      await request(`/parent/notifications/${notificationId}/read`, { method: 'PATCH' });
      setPortalData(current => ({
        ...current,
        notifications: current.notifications.map(item =>
          item.id === notificationId ? { ...item, read_at: item.read_at || new Date().toISOString() } : item
        )
      }));
    } catch (readError) {
      setError(readError.message || t.noErrors);
    }
  };

  const filteredRecipes = useMemo(() => portalData.recipes.filter(recipe => {
    const query = recipeSearch.trim().toLowerCase();
    const matchesText = !query || `${recipe.name} ${recipe.category || ''} ${recipe.nutritional_benefits || ''}`.toLowerCase().includes(query);
    return matchesText && (recipeCategory === 'All' || recipe.category === recipeCategory);
  }), [portalData.recipes, recipeSearch, recipeCategory]);

  const filteredArticles = useMemo(() => portalData.awareness.filter(article =>
    `${article.title} ${article.category || ''} ${article.content}`.toLowerCase().includes(articleSearch.trim().toLowerCase())
  ), [portalData.awareness, articleSearch]);

  const chartData = (currentGrowthData?.records || selectedProgress?.records || []).slice().reverse().map(record => ({
    ...record,
    label: shortDate(record.date_recorded, language)
  }));

  const measurementReminder = currentGrowthData?.next_measurement_date || selectedProgress?.next_measurement_date || dashboardChild?.next_measurement_date;
  if (loading) {
    return <div className="flex min-h-screen items-center justify-center bg-[#F5F6FA] text-sm text-gray-500">{t.loading}</div>;
  }

  return (
    <div className="flex h-screen overflow-hidden bg-[#F5F6FA] font-sans text-gray-800">
      {sidebarOpen && (
        <aside className="z-20 flex h-full w-60 shrink-0 flex-col justify-between bg-[#231F3E] text-white shadow-xl">
          <div>
            <div className="flex items-center justify-between border-b border-white/10 p-5">
              <div className="flex items-center gap-3">
                <div className="rounded-xl border border-green-400/30 bg-green-500/20 p-2"><Sprout size={22} className="text-green-400" /></div>
                <div><h1 className="text-lg font-bold tracking-wide">NutriCare<span className="text-yellow-400">+</span></h1><p className="mt-1 text-[10px] text-gray-400">Nourish • Grow • Thrive</p></div>
              </div>
            </div>
            <nav className="mt-4 space-y-1 px-3 text-sm">
              {navItems.map(item => {
                const Icon = item.icon;
                return (
                  <button key={item.id} type="button" onClick={() => setActiveTab(item.id)} className={`flex w-full items-center gap-3 rounded-xl px-4 py-2.5 text-left font-medium transition ${activeTab === item.id ? 'border-l-4 border-yellow-400 bg-white/15 text-white' : 'text-gray-300 hover:bg-white/5 hover:text-white'}`}>
                    <Icon size={17} /><span className="truncate">{item.label}</span>
                  </button>
                );
              })}
              <div className="pt-2">
                <label className="sr-only" htmlFor="parent-language">Language</label>
                <select id="parent-language" value={language} onChange={event => setLanguage(event.target.value)} className="w-full cursor-pointer rounded-xl bg-[#6C5CE7] px-4 py-2.5 text-sm font-medium text-white">
                  {Object.keys(LANGUAGE_CODES).map(value => <option key={value} value={value}>{value}</option>)}
                </select>
              </div>
            </nav>
          </div>
          <div className="p-4"><div className="rounded-2xl bg-gradient-to-b from-[#D4F5E9] to-[#F3E5AB] p-4 text-center text-[#231F3E] shadow-inner"><div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-white text-2xl shadow-sm">👧🏻</div><p className="text-xs font-bold">Healthy Children ❤️</p><p className="text-xs font-bold">Happy India</p><p className="mt-1 text-[10px] text-gray-700">Every little step matters.</p></div></div>
        </aside>
      )}

      <main className="flex h-full flex-1 flex-col overflow-y-auto">
        <header className="sticky top-0 z-10 flex items-center justify-between border-b border-gray-100 bg-white px-6 py-3">
          <div className="flex items-center gap-3">
            <button type="button" aria-label="Toggle navigation" onClick={() => setSidebarOpen(value => !value)} className="cursor-pointer rounded-lg p-2 text-gray-600 hover:bg-gray-100">{sidebarOpen ? <X size={18} /> : <Menu size={18} />}</button>
            <div><p className="text-sm font-bold">{t.welcome}</p><p className="text-xs text-gray-500">{selectedChild?.name || user.name}</p></div>
          </div>
          <div className="flex items-center gap-4">
            <button type="button" aria-label={t.notifications} onClick={() => setActiveTab('notifications')} className="relative cursor-pointer rounded-full p-2 text-gray-500 hover:bg-gray-100"><Bell size={19} />{portalData.notifications.some(item => !item.read_at) && <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-red-500" />}</button>
            <div className="hidden items-center gap-2.5 sm:flex"><div className="flex h-9 w-9 items-center justify-center rounded-full border border-amber-300 bg-amber-100 text-lg">👩🏽</div><div className="text-xs"><p className="font-bold">{user.name}</p><p className="text-gray-400">Parent / Guardian</p></div></div>
            <button type="button" onClick={onLogout} className="rounded-lg px-3 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-100">{t.signOut}</button>
          </div>
        </header>

        <div className="mx-auto w-full max-w-[1600px] flex-1 space-y-5 p-6">
          {error && <div role="alert" className="flex items-center justify-between rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700"><span>{error}</span>                    <button type="button" onClick={() => { setError(''); setLoading(true); setReloadCount(count => count + 1); }} className="font-semibold underline">{t.retry}</button></div>}
          {children.length === 0 && !['recipes', 'awareness', 'notifications'].includes(activeTab) ? (
            <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm"><h2 className="mb-3 text-lg font-bold">{t.profileTitle}</h2><EmptyState>{t.noChildren}</EmptyState></section>
          ) : (
            <>
              {children.length > 1 && <div className="flex items-center gap-3 rounded-2xl border border-gray-100 bg-white p-4 shadow-sm"><label htmlFor="parent-child" className="text-xs font-semibold text-gray-600">{t.selectChild}</label><select id="parent-child" value={selectedChild?.id || ''} onChange={event => setSelectedChildId(event.target.value)} className="rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-xs">{children.map(child => <option key={child.id} value={child.id}>{child.name}</option>)}</select></div>}

              {activeTab === 'dashboard' && (
                <div className="space-y-5">
                  <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-green-100 bg-gradient-to-r from-[#E6F9E6] via-[#F2FBE4] to-[#FFF7D6] p-6 shadow-sm">
                    <div><h2 className="flex items-center gap-2 text-2xl font-extrabold"><Sprout className="text-green-600" />NutriCare<span className="text-amber-500">+</span></h2><p className="mt-1 text-sm font-medium text-gray-600">{t.welcome}, {user.name}</p></div>
                    <p className="text-2xl">🍎 🥬 🥭</p>
                  </section>
                  <section className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
                    <InfoCard title={t.weight} value={latestMeasurement ? `${latestMeasurement.weight} kg` : t.noRecord} icon={Weight} tone="bg-[#EDE7F6] text-purple-950" onClick={() => setActiveTab('growth')} />
                    <InfoCard title={t.height} value={latestMeasurement ? `${latestMeasurement.height} cm` : t.noRecord} icon={Ruler} tone="bg-[#E0F5EA] text-green-950" onClick={() => setActiveTab('growth')} />
                    <InfoCard title={t.todayMeals} value={todayMealPlan && planLoadedForChild ? t.publishedPlan : displayedTodayMealPlan ? t.samplePlan : todayPlanReady && planLoadedForChild ? planUnavailableMessage : t.loading} icon={Utensils} tone="bg-[#E3F0FF] text-blue-950" onClick={() => setActiveTab('meals')} />
                    <InfoCard title={t.reminder} value={measurementReminder ? shortDate(measurementReminder, language) : t.noReminder} icon={Clock3} tone="bg-[#FFF3DB] text-amber-950" onClick={() => setActiveTab('progress')} />
                  </section>
                  <section className="grid gap-5 lg:grid-cols-2">
                    <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm"><div className="mb-4 flex items-center justify-between"><h3 className="flex items-center gap-2 text-sm font-bold"><UserRound size={17} className="text-purple-600" />{t.profileTitle}</h3><button type="button" onClick={() => setActiveTab('profile')} className="text-xs font-semibold text-blue-600">{t.seeProfile}</button></div><p className="text-base font-bold">{selectedChild.name}</p><p className="mt-1 text-xs text-gray-500">{t.age}: {ageFromDob(selectedChild.date_of_birth) ?? t.notProvided} • {selectedChild.gender || t.notProvided}</p><p className="mt-1 text-xs text-gray-500">{selectedChild.center_name || t.notProvided}</p></div>
                    <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
                      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                        <h3 className="flex items-center gap-2 text-sm font-bold"><Calendar size={17} className="text-indigo-600" />{t.todayMeals}</h3>
                        {displayedTodayMealPlan && <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${todayMealPlan ? 'bg-green-100 text-green-800' : 'bg-amber-100 text-amber-800'}`}>{todayMealPlan ? t.publishedPlan : t.samplePlan}</span>}
                      </div>
                      {displayedTodayMealPlan ? (
                        <>
                          <div className="grid gap-3 sm:grid-cols-2">
                            {MEAL_SCHEDULE.map(mealSlot => {
                              const meal = displayedTodayMealPlan.meals.find(item => item.type === mealSlot.type);
                              return (
                                <article key={mealSlot.type} className={`rounded-xl border p-3 ${mealSlot.tone}`}>
                                  <div className="flex items-start gap-3">
                                    <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-2xl shadow-sm">{mealSlot.icon}</span>
                                    <div className="min-w-0">
                                      <h4 className="text-xs font-bold">{t[mealSlot.type === 'evening_snack' ? 'snack' : mealSlot.type]}</h4>
                                      <p className="mt-1 text-sm font-semibold text-gray-800">{meal?.name || t.unavailable}</p>
                                    </div>
                                  </div>
                                  <p className="mt-3 flex items-center gap-1.5 text-[11px] text-gray-600"><Clock3 size={13} />{t.suggestedTime}: {mealSlot.time}</p>
                                  {meal?.calories && <p className="mt-1 text-[11px] text-gray-600">{t.calories}: ~{meal.calories} kcal</p>}
                                  {meal?.protein && <p className="mt-1 text-[11px] text-gray-600">{t.protein}: ~{meal.protein} g</p>}
                                </article>
                              );
                            })}
                          </div>
                          {todayMealPlan?.nutrition_info && <p className="mt-4 rounded-xl bg-blue-50 px-4 py-3 text-xs leading-relaxed text-blue-950"><span className="font-bold">{t.nutrition}: </span>{todayMealPlan.nutrition_info}</p>}
                          {displayedTodayMealPlan.is_sample && <p className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-900">{t.sampleNotice}</p>}
                        </>
                      ) : (
                        <EmptyState>{todayPlanReady ? planUnavailableMessage : t.loading}</EmptyState>
                      )}
                    </div>
                  </section>
                </div>
              )}

              {activeTab === 'profile' && (
                <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
                  <h2 className="mb-5 text-lg font-bold">{t.profileTitle}</h2>
                  <div className="flex flex-col gap-6 sm:flex-row">
                    <div className="flex h-32 w-32 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-purple-50 text-4xl text-purple-700">{selectedChild.profile_photo_url ? <img src={selectedChild.profile_photo_url} alt={selectedChild.name} className="h-full w-full object-cover" /> : <UserRound size={40} />}</div>
                    <dl className="grid flex-1 gap-4 sm:grid-cols-2">
                      {[[t.profileTitle, selectedChild.name], [t.dob, shortDate(selectedChild.date_of_birth, language)], [t.age, `${ageFromDob(selectedChild.date_of_birth) ?? t.notProvided}`], [t.gender, selectedChild.gender || t.notProvided], [t.centre, selectedChild.center_name || t.notProvided], [t.guardian, selectedChild.guardian?.name || user.name], ['Email', selectedChild.guardian?.email || user.email], ['Phone', selectedChild.guardian?.phone || t.notProvided]].map(([label, value]) => <div key={label} className="rounded-xl bg-gray-50 p-3"><dt className="text-[11px] font-semibold text-gray-500">{label}</dt><dd className="mt-1 text-sm font-semibold text-gray-800">{value || t.notProvided}</dd></div>)}
                    </dl>
                  </div>
                </section>
              )}

              {activeTab === 'growth' && (
                <section className="space-y-5">
                  <div className="grid gap-5 sm:grid-cols-2">
                    <InfoCard title={t.weight} value={latestMeasurement ? `${latestMeasurement.weight} kg` : t.noRecord} icon={Weight} tone="bg-[#EDE7F6] text-purple-950" />
                    <InfoCard title={t.height} value={latestMeasurement ? `${latestMeasurement.height} cm` : t.noRecord} icon={Ruler} tone="bg-[#E0F5EA] text-green-950" />
                  </div>
                  {chartData.length ? (
                    <div className="grid gap-5 lg:grid-cols-2">
                      {[[t.weightHistory, 'weight', '#6C5CE7'], [t.heightHistory, 'height', '#16A34A']].map(([title, key, color]) => <div key={key} className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm"><h3 className="mb-4 text-sm font-bold">{title}</h3><div className="h-72 w-full"><ResponsiveContainer width="100%" height="100%"><LineChart data={chartData}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="label" /><YAxis /><Tooltip /><Legend /><Line type="monotone" dataKey={key} name={title} stroke={color} strokeWidth={2} activeDot={{ r: 6 }} /></LineChart></ResponsiveContainer></div></div>)}
                    </div>
                  ) : <EmptyState>{t.noMeasurements}</EmptyState>}
                  <div className="rounded-2xl border border-blue-100 bg-blue-50 p-5"><h3 className="mb-2 text-sm font-bold">{t.reference}: {currentGrowthData?.reference?.source || t.unavailable}</h3><p className="text-xs text-gray-700">{currentGrowthData?.reference?.note || t.medicalNote}</p>{currentGrowthData?.reference?.url && <a className="mt-2 inline-block text-xs font-semibold text-blue-700 underline" href={currentGrowthData.reference.url} target="_blank" rel="noreferrer">{currentGrowthData.reference.source}</a>}<p className="mt-2 text-xs text-gray-500">{currentGrowthData?.reference?.age_group ? `${t.age}: ${currentGrowthData.reference.age_group}` : t.notProvided}</p></div>
                </section>
              )}

              {activeTab === 'meals' && (
                <section className="space-y-5">
                  <div className="flex flex-wrap items-end justify-between gap-4 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm"><div><h2 className="text-lg font-bold">{t.plan}</h2><p className="mt-1 text-xs text-gray-500">{selectedChild.name} • {selectedChild.food_preference}</p></div><div className="flex gap-3"><label className="text-xs text-gray-500">{t.from}<input type="date" value={fromDate} onChange={event => setFromDate(event.target.value)} className="mt-1 block rounded-lg border border-gray-200 px-2 py-1.5" /></label><label className="text-xs text-gray-500">{t.to}<input type="date" value={toDate} onChange={event => setToDate(event.target.value)} className="mt-1 block rounded-lg border border-gray-200 px-2 py-1.5" /></label></div></div>
                  {mealPlans.length ? mealPlans.map(plan => <article key={plan.id} className="space-y-4 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm"><div className="flex flex-wrap justify-between gap-2"><h3 className="font-bold">{t.plan} • {plan.age_group}</h3><span className="text-xs text-gray-500">{shortDate(plan.created_at, language)}</span></div><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{['breakfast', 'lunch', 'evening_snack', 'dinner'].map((type, index) => {
                    const meal = plan.meals.find(item => item.type === type);
                    if (!meal) return <div key={type} className="rounded-xl bg-gray-50 p-4"><h4 className="text-xs font-bold">{t[type === 'evening_snack' ? 'snack' : type]}</h4><p className="mt-2 text-xs text-gray-500">{t.unavailable}</p></div>;
                    const complete = mealCompletions.some(item => item.meal_plan_id === plan.id && item.meal_type === type && String(item.meal_date).slice(0, 10) === new Date().toISOString().slice(0, 10));
                    const tones = ['bg-blue-50', 'bg-amber-50', 'bg-green-50', 'bg-purple-50'];
                    return <div key={type} className={`${tones[index]} rounded-xl p-4`}><h4 className="text-xs font-bold">{t[type === 'evening_snack' ? 'snack' : type]}</h4><p className="mt-2 text-sm font-semibold">{meal.name || t.unavailable}</p><button type="button" disabled={complete || savingId === `${plan.id}-${type}`} onClick={() => markMealComplete(plan, type)} className="mt-3 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 shadow-sm disabled:cursor-not-allowed disabled:opacity-60">{savingId === `${plan.id}-${type}` ? t.saving : complete ? t.completed : t.markComplete}</button></div>;
                  })}</div><div className="grid gap-3 text-xs sm:grid-cols-3"><div><h4 className="font-bold">{t.ingredients}</h4><p className="mt-1 text-gray-600">{plan.ingredients.length ? plan.ingredients.join(', ') : t.unavailable}</p></div><div><h4 className="font-bold">{t.nutrition}</h4><p className="mt-1 text-gray-600">{plan.nutrition_info || t.unavailable}</p></div><div><h4 className="font-bold">{t.preparation}</h4><p className="mt-1 text-gray-600">{plan.preparation_instructions || t.unavailable}</p></div></div><p className="text-xs text-gray-500">{t.recommendation}: {plan.age_group || t.unavailable}</p></article>) : <EmptyState>{t.empty}</EmptyState>}
                </section>
              )}

              {activeTab === 'recipes' && (
                <section className="space-y-5">
                  <div className="flex flex-wrap gap-3 rounded-2xl border border-gray-100 bg-white p-4 shadow-sm"><input aria-label={t.search} placeholder={t.search} value={recipeSearch} onChange={event => setRecipeSearch(event.target.value)} className="min-w-48 flex-1 rounded-lg border border-gray-200 px-3 py-2 text-sm" /><label className="flex items-center gap-2 text-xs text-gray-500">{t.category}<select value={recipeCategory} onChange={event => setRecipeCategory(event.target.value)} className="rounded-lg border border-gray-200 px-3 py-2">{['All', ...new Set(portalData.recipes.map(recipe => recipe.category).filter(Boolean))].map(category => <option key={category}>{category}</option>)}</select></label></div>
                  {filteredRecipes.length ? <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">{filteredRecipes.map(recipe => <article key={recipe.id} className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">{recipe.photo_url ? <img src={recipe.photo_url} alt={recipe.name} className="h-44 w-full object-cover" /> : <div className="flex h-44 items-center justify-center bg-green-50 text-5xl">🥗</div>}<div className="space-y-3 p-5"><div><h3 className="font-bold">{recipe.name}</h3><p className="text-xs text-purple-700">{recipe.category || t.notProvided}</p></div><p className="text-xs text-gray-500">{t.preparationTime}: {recipe.preparation_time_minutes ? `${recipe.preparation_time_minutes} min` : t.notProvided}</p><p className="text-xs"><b>{t.suitableAge}:</b> {recipe.suitable_age_group || t.notProvided}</p><div><h4 className="text-xs font-bold">{t.ingredients}</h4><p className="mt-1 text-xs text-gray-600">{recipe.ingredients.length ? recipe.ingredients.join(', ') : t.unavailable}</p></div><div><h4 className="text-xs font-bold">{t.preparation}</h4><ol className="mt-1 list-inside list-decimal space-y-1 text-xs text-gray-600">{recipe.preparation_steps.map((step, index) => <li key={`${recipe.id}-${index}`}>{step}</li>)}</ol></div><p className="text-xs"><b>{t.benefits}:</b> {recipe.nutritional_benefits || t.unavailable}</p></div></article>)}</div> : <EmptyState>{t.empty}</EmptyState>}
                </section>
              )}

              {activeTab === 'awareness' && (
                <section className="space-y-5">
                  <div className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm"><input aria-label={t.search} placeholder={t.search} value={articleSearch} onChange={event => setArticleSearch(event.target.value)} className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm" /></div>
                  {filteredArticles.length ? <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">{filteredArticles.map(article => <article key={article.id} className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">{article.image_url ? <img src={article.image_url} alt="" className="h-40 w-full object-cover" /> : null}<div className="space-y-3 p-5"><span className="inline-block rounded-full bg-purple-100 px-2.5 py-0.5 text-[10px] font-bold text-purple-800">{article.category || t.awareness}</span><h3 className="font-bold">{article.title}</h3><p className="whitespace-pre-line text-xs leading-relaxed text-gray-600">{article.content}</p><p className="text-[10px] text-gray-400">{shortDate(article.published_at, language)}</p></div></article>)}</div> : <EmptyState>{t.empty}</EmptyState>}
                </section>
              )}

              {activeTab === 'notifications' && (
                <section className="space-y-3">
                  <h2 className="text-lg font-bold">{t.notifications}</h2>
                  {portalData.notifications.length ? portalData.notifications.map(item => <article key={item.id} className={`rounded-2xl border bg-white p-5 shadow-sm ${item.read_at ? 'border-gray-100' : 'border-blue-200'}`}><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-[10px] font-bold uppercase text-purple-700">{item.type}</p><h3 className="mt-1 font-bold">{item.title}</h3><p className="mt-2 text-sm text-gray-600">{item.message}</p><p className="mt-2 text-xs text-gray-400">{shortDate(item.created_at, language)} • {item.read_at ? t.read : t.unread}</p></div>{!item.read_at && <button type="button" onClick={() => markNotificationRead(item.id)} className="rounded-lg bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700">{t.markRead}</button>}</div></article>) : <EmptyState>{t.empty}</EmptyState>}
                </section>
              )}

              {activeTab === 'progress' && (
                <section className="space-y-5">
                  <article className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm"><h2 className="mb-4 text-lg font-bold">{t.progress}</h2><div className="grid gap-3 sm:grid-cols-2"><div className="rounded-xl bg-purple-50 p-4"><p className="text-xs font-semibold">{t.reminder}</p><p className="mt-2 text-sm">{measurementReminder ? shortDate(measurementReminder, language) : t.noReminder}</p></div><div className="rounded-xl bg-green-50 p-4"><p className="text-xs font-semibold">{t.latestUpdates || t.recentUpdates}</p><p className="mt-2 text-sm">{latestMeasurement ? `${t.measurements}: ${shortDate(latestMeasurement.date_recorded, language)}` : t.noMeasurements}</p></div></div></article>
                  <article className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm"><h3 className="mb-3 font-bold">{t.measurements}</h3>{selectedProgress?.records?.length ? <div className="overflow-x-auto"><table className="w-full text-left text-xs"><thead><tr className="border-b text-gray-500"><th className="py-2">{t.date}</th><th>{t.weight}</th><th>{t.height}</th></tr></thead><tbody>{selectedProgress.records.map(record => <tr key={record.id} className="border-b border-gray-50"><td className="py-3">{shortDate(record.date_recorded, language)}</td><td>{record.weight} kg</td><td>{record.height} cm</td></tr>)}</tbody></table></div> : <EmptyState>{t.noMeasurements}</EmptyState>}</article>
                  <article className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm"><h3 className="mb-3 font-bold">{t.mealHistory}</h3>{selectedProgress?.meal_completions?.length ? <div className="space-y-2">{selectedProgress.meal_completions.map(item => <div key={item.id || `${item.meal_plan_id}-${item.meal_type}-${item.meal_date}`} className="flex justify-between rounded-lg bg-gray-50 px-3 py-2 text-xs"><span>{t[item.meal_type === 'evening_snack' ? 'snack' : item.meal_type]} • {t.completed}</span><span>{shortDate(item.meal_date, language)}</span></div>)}</div> : <EmptyState>{t.empty}</EmptyState>}</article>
                </section>
              )}
            </>
          )}
          <footer className="flex flex-wrap justify-between gap-2 border-t border-gray-200/70 pt-4 pb-2 text-[11px] text-gray-500"><p><strong className="text-gray-800">NutriCare+</strong> | Department of Women & Child Development</p><p className="font-medium text-green-700">🌱 Together for a Healthier Generation</p></footer>
        </div>
      </main>
    </div>
  );
}
