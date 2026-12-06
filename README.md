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

The website opens on a sign-in screen. New users can create an account with their name, email, and a password of at least 8 characters. Passwords are hashed before storage; successful sign-in returns a short-lived JWT that the frontend sends as a bearer token. Sign out or an expired token returns the website to sign-in.

All dashboard, child, nutrition, and meal-planner API routes require authentication. Child and nutrition records are scoped to the account that owns the child. Existing child rows without an owner (including sample rows) are deliberately not visible to new accounts; they are not automatically assigned to the first user.

On the first load of an account's children list, the API adds fictional sample profiles as needed to bring that account's list to 20 children. Sample records are private to that account and are seeded only once; deleting one will not cause it to be recreated.

The frontend keeps the JWT in session storage, so closing the browser tab signs the user out. For production deployment, use HTTPS and configure secrets through the deployment environment rather than committing `.env`.

## Gemini AI meal planner

The meal planner calls Gemini through the authenticated API; the API key is never sent to the browser. Create a key in [Google AI Studio](https://aistudio.google.com/apikey) and add it to the existing `.env` as `GEMINI_API_KEY`. The default model is `gemini-4-hydrogen`; set `GEMINI_MODEL` if you want to use another model available to your API key. Restart the API after changing `.env`.

AI-generated menus are general ideas, not medical advice or verified nutrition targets. Review ingredients for allergies and age suitability. Gemini does not return calorie or protein estimates.

## Authentication endpoints

- `POST /api/auth/register` — `{ "name", "email", "password" }`
- `POST /api/auth/login` — `{ "email", "password" }`
- `GET /api/auth/me` — requires `Authorization: Bearer <token>`
