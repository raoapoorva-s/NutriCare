# NutriCare+

## Run locally

1. Keep your existing `.env` and MySQL settings. Add `JWT_SECRET` with a unique random value of at least 32 bytes. For example, in PowerShell:

   ```powershell
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```

   Add the generated value as `JWT_SECRET` in `.env`. Use `.env.example` as a reference only; do not overwrite existing database credentials.
2. Start the API from the project root:

   ```powershell
   npm start
   ```

   The API initializes its tables on startup. It requires the configured MySQL database to be available.
3. Start the frontend in a second terminal:

   ```powershell
   cd nutricare-frontend
   npm run dev
   ```

   The frontend uses `http://localhost:5000/api` by default. Set `VITE_API_BASE_URL` when using a different API URL.

## Authentication

The sign-in screen offers **User** and **Admin** choices. User accepts Parent / Guardian and Anganwadi Worker accounts; Admin accepts only Admin accounts. The selected choice is a user-facing check, while the API and protected routes verify the actual role from the database. A mismatch is rejected before the frontend stores the JWT. New registrations create Parent / Guardian accounts only, with a name, email, and a password of at least 8 characters. Passwords are hashed before storage; successful sign-in returns a short-lived JWT that the frontend sends as a bearer token. Sign out or an expired token returns the website to sign-in.

Existing accounts keep their existing Admin role and current staff dashboard access. The database startup migration adds the Worker enum value without changing existing role assignments. Admin accounts must be provisioned by a trusted operator; public registration cannot choose an Admin or Worker role. An authenticated Admin can provision a Worker using `POST /api/admin/workers`. Admin-only API routes and Parent API routes enforce their respective roles on the server; Workers use the existing staff dashboard and day-to-day staff APIs, but cannot manage parent-child associations, publish meal plans, or manage nutrition content and announcements.

Parents only receive children whose `children.user_id` matches their authenticated account. Admins can use **Child Management → Parent-child associations** to link a registered child to one parent account. A child already linked to a different parent must first be unlinked; only an Admin can change ownership. Parents cannot change ownership or edit official records.

Admin-only child lists, centre dashboards, and nutrition records remain centre-wide after a child is linked to a parent.

The frontend keeps the JWT in session storage, so closing the browser tab signs the user out. For production deployment, use HTTPS and configure secrets through the deployment environment rather than committing `.env`.

## Parent portal API

All `/api/parent` endpoints require a valid Parent / Guardian session:

- `GET /api/parent/profile`, `GET /api/parent/dashboard`, `GET /api/parent/children`
- `GET /api/parent/children/:id/growth`
- `GET /api/parent/meal-plans?childId=<id>&from=YYYY-MM-DD&to=YYYY-MM-DD`
- `GET` and `POST /api/parent/meal-completions`
- `GET /api/parent/recipes?language=en|kn|hi`
- `GET /api/parent/awareness?language=en|kn|hi`
- `GET /api/parent/notifications`, `PATCH /api/parent/notifications/:id/read`
- `GET /api/parent/progress`

Meal plans are read from the existing `meal_plans` table and matched to the linked child's age group and diet preference. Existing plans are moved to drafts once for Admin review; newly generated plans are drafts by default. In **Smart Meal Planner → Review meal plans**, Admins can publish or unpublish plans. Only published plans are visible to parents, and publication creates meal-plan notifications for matching linked children. Optional meal details and meal completion history are stored in the database. Measurement reminders are derived from the latest stored measurement and appear in parent notifications.

Recipes, awareness articles, and announcements use database tables created at startup. The Awareness Centre includes sample published recipes and nutrition articles for demonstration. Admins can add, edit, publish, unpublish, or delete content in **Awareness Centre → Nutrition content and announcements**. Draft recipes and articles are hidden from parents; `translation_key` associates available English, Kannada, and Hindi versions. Announcements can target all parents, one parent account, or parents linked to a specific centre, and appear in the intended parents' notifications only. Missing meal details are shown as unavailable rather than estimated.

## Parent portal demo seed

After the API has initialized its MySQL tables, run this from the project root:

```powershell
node seed-apoorva-demo.js
```

The script finds the unique Parent account and linked child by name, fills a missing centre name only, seeds five illustrative growth records, publishes a current-day vegetarian plan, and creates four parent-targeted demo announcements and notifications. It uses existing database tables and can be rerun without duplicating those sample records. Growth values and announcement schedules are demonstration data, not medical advice or confirmed centre events. The meal-plan schema has no separate mid-morning slot, so the banana snack is included in the snack details and preparation instructions.

## Admin content APIs

These endpoints require an Admin session:

- `GET /api/children/associations`, `GET /api/children/parents`
- `PATCH /api/children/:id/parent` — `{ "parent_id": <parentId> }` or `{ "parent_id": null }` to unlink
- `GET /api/meal-planner`
- `PATCH /api/meal-planner/:id/publication` — `{ "published": true|false }`
- `GET /api/content/options`
- `GET`, `POST /api/content/recipes|awareness|announcements`
- `PUT`, `DELETE /api/content/recipes|awareness|announcements/:id`

Announcement audiences are `all_parents`, `parent` (requires `target_user_id`), or `center` (requires a registered `target_center_name`). Parent notifications re-check the published state and audience when retrieved.

Run the backend's focused authorization and ownership tests with `npm test`.

## Gemini AI meal planner

The meal planner calls Gemini through the authenticated API; the API key is never sent to the browser. Create a key in [Google AI Studio](https://aistudio.google.com/apikey) and add it to the existing `.env` as `GEMINI_API_KEY`. The default model is `gemini-4-hydrogen`; set `GEMINI_MODEL` if you want to use another model available to your API key. Restart the API after changing `.env`.

AI-generated menus are general ideas, not medical advice or verified nutrition targets. Review ingredients for allergies and age suitability. Gemini does not return calorie or protein estimates.

## Authentication endpoints

- `POST /api/auth/register` — `{ "name", "email", "password" }`
- `POST /api/auth/login` — `{ "email", "password" }`
- `GET /api/auth/me` — requires `Authorization: Bearer <token>`
- `POST /api/admin/workers` — Admin-only; `{ "name", "email", "password" }`; creates a Worker account without allowing the caller to assign another role
