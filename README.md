# StudyOS 🚀
### The Operating System for Serious JEE Aspirants

A premium, production-grade productivity web app built with React 19 + Supabase. Designed with a HyperOS-inspired aesthetic for IIT-JEE preparation.

---

## ✨ Features

| Module | Description |
|---|---|
| 🏠 **Smart Dashboard** | Live widgets — exam countdown, study hours, streak, tasks, revisions |
| 📅 **Exam Tracker** | Track JEE Main, Advanced, BITSAT + countdown + target rank |
| ✅ **Task Manager** | Kanban + List views, subtasks, priorities, tags, due dates |
| ❌ **Mistake Logger** | Log every mistake with type, approach, image upload, confidence |
| 📝 **Notebook** | Rich text notes with folders, colors, pin, favorites, autosave |
| 📚 **Study Log** | Manual session logging — no timer — with mood + productivity |
| 🔄 **Revision OS** | Spaced repetition scheduler with auto next-date computation |
| 📖 **Syllabus Tracker** | Full JEE syllabus per subject with completion %s |
| 📊 **Mock Test Analyzer** | Test scores, percentile, rank, subject breakdown, trend charts |
| ∑ **Formula Vault** | LaTeX formula cards with revision status |
| 📋 **DPP Tracker** | Track DPPs, modules, assignments with progress |
| 📈 **Insights Engine** | Radar chart, weak chapters, study patterns, preparedness score |

---

## 🛠 Tech Stack

- **Frontend**: React 19 + React Router v6 + Vanilla CSS
- **Backend**: Supabase (PostgreSQL + Auth + Storage + Realtime)
- **Charts**: Recharts
- **Math**: KaTeX (formula rendering)
- **PWA**: Vite PWA plugin + Workbox
- **Bundler**: Vite 5

---

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- A free [Supabase](https://supabase.com) account

### 1. Clone & Install

```bash
git clone https://github.com/yourusername/studyos.git
cd studyos
npm install
```

### 2. Set Up Supabase

1. Go to [supabase.com](https://supabase.com) → New Project
2. Copy your **Project URL** and **anon key** from Settings → API
3. Create `.env` from the template:

```bash
cp .env.example .env
```

Edit `.env`:
```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key-here
```

### 3. Run Database Schema

In Supabase Dashboard → SQL Editor, run these files **in order**:

1. `supabase_schema.sql` — All tables, RLS policies, triggers, views
2. `supabase_storage.sql` — Storage bucket policies
3. `supabase_auth_setup.sql` — Auth configuration guide

### 4. Create Storage Buckets

In Supabase Dashboard → Storage → New Bucket, create:
- `avatars` (Public: ✅)
- `mistake-attachments` (Public: ✅)
- `note-images` (Public: ✅)

### 5. Enable Auth Providers

In Supabase Dashboard → Authentication → Providers:
- ✅ Email (enabled by default)
- ✅ Google (optional — follow `supabase_auth_setup.sql` guide)

### 6. Run Locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

---

## 📱 PWA Installation

StudyOS is a fully installable PWA.

**Desktop (Chrome/Edge)**: Look for the install icon in the address bar  
**Android**: Browser menu → "Add to Home Screen"  
**iOS Safari**: Share → "Add to Home Screen"

### Generate App Icons (optional)

```bash
node generate-icons.mjs
```

This creates SVG icons in `public/icons/`. Convert to PNG using:
```bash
npx svgexport public/icons/icon-192.svg public/icons/icon-192.png 192:192
# Repeat for all sizes: 72, 96, 128, 144, 152, 192, 384, 512
```

---

## 🌐 Deployment

### Vercel (Recommended)

```bash
npm install -g vercel
vercel deploy
```

Add environment variables in Vercel Dashboard → Settings → Environment Variables:
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

### Netlify

```bash
npm run build
# Drag and drop the `dist/` folder at netlify.com/drop
```

Or connect GitHub repo and set:
- Build command: `npm run build`
- Publish directory: `dist`

### Cloudflare Pages

```bash
npm run build
# Upload dist/ to Cloudflare Pages
```

### After Deployment

Update in Supabase Dashboard → Authentication → URL Configuration:
- **Site URL**: `https://your-studyos-domain.com`
- **Redirect URLs**: `https://your-studyos-domain.com/dashboard`

---

## 📁 Project Structure

```
studyos/
├── public/
│   ├── icons/              # PWA icons (72–512px)
│   └── screenshots/        # PWA install screenshots
├── src/
│   ├── components/
│   │   └── common/         # AppShell, LoadingPage
│   ├── context/
│   │   └── AuthContext.jsx # Auth state management
│   ├── lib/
│   │   └── supabase.js     # Supabase client + db helpers
│   ├── pages/
│   │   ├── AuthPage.jsx        # Login / Signup / Reset
│   │   ├── OnboardPage.jsx     # First-time setup wizard
│   │   ├── Dashboard.jsx       # Smart Dashboard
│   │   ├── TasksPage.jsx       # Task Manager
│   │   ├── MistakesPage.jsx    # Mistake Logger
│   │   ├── NotesPage.jsx       # Notebook
│   │   ├── NoteEditor.jsx      # Rich text editor
│   │   ├── StudyLogPage.jsx    # Study Session Logger
│   │   ├── RevisionPage.jsx    # Revision OS (spaced rep)
│   │   ├── SyllabusPage.jsx    # Syllabus Tracker
│   │   ├── MockTestPage.jsx    # Mock Test Analyzer
│   │   ├── FormulaPage.jsx     # Formula Vault
│   │   ├── DPPPage.jsx         # DPP/Module Tracker
│   │   ├── InsightsPage.jsx    # Analytics Engine
│   │   ├── ExamsPage.jsx       # Exam Tracker
│   │   └── SettingsPage.jsx    # Settings
│   ├── styles/
│   │   └── globals.css     # Complete design system
│   ├── App.jsx             # Router + providers
│   └── main.jsx            # React entry point
├── index.html
├── vite.config.js          # Vite + PWA config
├── supabase_schema.sql     # Full DB schema
├── supabase_storage.sql    # Storage bucket RLS
└── supabase_auth_setup.sql # Auth configuration
```

---

## 🔐 Security

- All data protected with **Row Level Security (RLS)** — users can only access their own data
- Auth via **Supabase Auth** — JWTs, secure session management
- **No client-side storage** — everything in Supabase PostgreSQL
- File uploads use **Supabase Storage** with user-scoped paths
- **PKCE flow** for OAuth (most secure)
- Environment variables never exposed in client bundle (Vite handles this)

---

## ⚡ Performance

- **Code splitting** — every page is lazy-loaded
- **Optimistic UI updates** — instant feedback, background sync
- **Indexed queries** — all filterable columns have DB indexes
- **Realtime subscriptions** — tasks, study logs update live
- **PWA caching** — shell works offline, Supabase cached for 5 min
- **Debounced autosave** — note editor saves 1.5s after last keystroke

---

## 🗺 Roadmap

- [ ] AI-powered weak chapter detection
- [ ] Collaborative study rooms (Supabase Realtime)
- [ ] PDF annotation support
- [ ] Push notifications for revision reminders
- [ ] Offline-first with background sync
- [ ] Export to PDF (progress reports)
- [ ] Pomodoro-style study session planning
- [ ] JEE question bank integration
- [ ] Performance comparison with peers
- [ ] Voice notes in Mistake Logger

---

## 🧪 Testing Strategy

```bash
# Unit tests (Vitest)
npm run test

# E2E tests (Playwright)
npm run test:e2e

# Type checking
npm run typecheck
```

Recommended test coverage:
- Auth flows (login, signup, OAuth, logout)
- CRUD for each module (tasks, mistakes, notes, etc.)
- RLS verification (user A cannot read user B's data)
- PWA install flow
- Responsive layout (320px → 1920px)

---

## 🤝 Contributing

1. Fork the repo
2. Create a feature branch: `git checkout -b feat/your-feature`
3. Commit changes: `git commit -m 'feat: add your feature'`
4. Push: `git push origin feat/your-feature`
5. Open a Pull Request

---

## 📄 License

MIT License. See `LICENSE` for details.

---

<div align="center">
  <strong>StudyOS</strong> — Built for IIT-JEE aspirants who take their preparation seriously.<br/>
  <em>"The journey of a thousand miles begins with a single step."</em>
</div>
