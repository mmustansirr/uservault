# UserVault

[![CI](https://github.com/mustansir/UserVault/actions/workflows/ci.yml/badge.svg)](https://github.com/mustansir/UserVault/actions/workflows/ci.yml)

**UserVault** is a full-stack team member management application with role-based access control (RBAC). Built with React 18 for a fast, responsive UI, Node/Express for a secure backend, and Supabase for authentication and data persistence. The project demonstrates modern full-stack development practices: component-driven UI with context-based state management, JWT-secured API routes with middleware, Row-Level Security policies in PostgreSQL, and automated CI/CD via GitHub Actions with zero-downtime deployments to Vercel.

---

## Tech Stack

- **Frontend:** React 18, Vite, React Router v6, TailwindCSS-like utility styling
- **Backend:** Node.js, Express, JWT verification middleware
- **Database & Auth:** Supabase (PostgreSQL + Auth + Row-Level Security)
- **Deployment:** Vercel (frontend + API routes), GitHub Actions (CI/CD)
- **Testing:** Vitest, React Testing Library

---

## Architecture

The app implements a secure JWT-based auth flow: users authenticate with Supabase, which returns a JWT token stored securely. All API requests include the token in the Authorization header. Our Express backend middleware verifies the token without ever connecting directly to Supabase—it decodes and validates the JWT using Supabase's public key. This keeps the backend stateless and scalable, while Row-Level Security policies on the database ensure users can only access their own data. The frontend never communicates directly with Supabase; all database operations flow through our API.

---

## Local Setup

1. **Clone and install:**
   ```bash
   git clone https://github.com/mustansir/UserVault.git
   cd UserVault
   npm install
   ```

2. **Configure environment:**
   ```bash
   cp .env.example .env
   ```
   Fill in your Supabase project credentials in `.env`:
   ```
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-key
   ```

3. **Start development servers:**
   ```bash
   npm run dev
   ```
   - Frontend: http://localhost:5173
   - API: http://localhost:3001

4. **Run tests:**
   ```bash
   npm test          # Unit & component tests
   npm run lint      # ESLint
   ```

---

## Demo Credentials

Use these credentials to test the app:

- **Email:** `user@example.com`
- **Password:** `demo1234`

---

## Deployment

### Vercel Setup

1. Push to GitHub
2. Connect your repository on [Vercel](https://vercel.com)
3. Set environment variables in Vercel project settings:
   ```
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-key
   SUPABASE_JWT_SECRET=your-jwt-secret
   ```
4. Deploy automatically on every push to `main`

### CI/CD

GitHub Actions automatically runs linting, tests, and builds on every push and pull request to `main`. The workflow is defined in `.github/workflows/ci.yml`.
