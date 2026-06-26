# 🇬🇧 UK Visa Portal — Full Stack

Node.js + Express + PostgreSQL visa application system, ready to deploy on Railway.app.

---

## 📁 Project Structure

```
uk-visa-portal/
├── server.js              # Main Express server
├── package.json
├── railway.toml           # Railway config
├── .env.example           # Copy to .env for local dev
├── .gitignore
├── db/
│   └── index.js           # PostgreSQL connection + schema
├── middleware/
│   └── auth.js            # JWT admin auth
├── routes/
│   ├── applications.js    # Application CRUD API
│   └── admin.js           # Admin login + settings API
└── public/
    └── index.html         # Full frontend (single file)
```

---

## 🚀 Deploy to Railway (Step by Step)

### 1. Push to GitHub

```bash
cd uk-visa-portal
git init
git add .
git commit -m "Initial commit — UK Visa Portal"
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO.git
git push -u origin main
```

### 2. Create Railway Project

1. Go to [railway.app](https://railway.app) → **New Project**
2. Choose **Deploy from GitHub repo**
3. Select your repository
4. Railway will detect Node.js automatically

### 3. Add PostgreSQL Database

1. In your Railway project, click **+ New**
2. Select **Database → PostgreSQL**
3. Railway automatically sets `DATABASE_URL` in your environment ✅

### 4. Set Environment Variables

In Railway → your Node.js service → **Variables**, add:

| Variable         | Value                          |
|-----------------|-------------------------------|
| `NODE_ENV`      | `production`                  |
| `JWT_SECRET`    | any long random string (32+ chars) |
| `ADMIN_USERNAME`| `admin` (or your choice)      |
| `ADMIN_PASSWORD`| your secure password          |
| `MAX_FILE_MB`   | `10`                          |

> ⚠️ `DATABASE_URL` is added automatically by Railway when you attach PostgreSQL — do NOT set it manually.

### 5. Deploy

Railway auto-deploys on every push to your main branch.
Watch logs in Railway dashboard — you should see:
```
✅ Database schema ready
🚀 UK Visa Portal running on port XXXX
```

### 6. Get Your URL

Railway gives you a public URL like:
`https://uk-visa-portal-production.up.railway.app`

---

## 💻 Local Development

```bash
# 1. Install dependencies
npm install

# 2. Set up environment
cp .env.example .env
# Edit .env with your local PostgreSQL credentials

# 3. Run in dev mode (with auto-reload)
npm run dev

# 4. Open browser
open http://localhost:3000
```

---

## 🔌 API Endpoints

### Public
| Method | Endpoint            | Description              |
|--------|--------------------|--------------------------| 
| POST   | `/api/applications` | Submit new application   |
| GET    | `/health`           | Health check             |

### Admin (requires JWT Bearer token)
| Method | Endpoint                          | Description            |
|--------|----------------------------------|------------------------|
| POST   | `/api/admin/login`               | Login → get token      |
| POST   | `/api/admin/change-password`     | Change admin password  |
| GET    | `/api/admin/settings`            | Get settings           |
| POST   | `/api/admin/settings`            | Save a setting         |
| GET    | `/api/applications`              | List all applications  |
| GET    | `/api/applications/stats`        | Get stats counts       |
| GET    | `/api/applications/:id`          | Get single application |
| PATCH  | `/api/applications/:id/decide`   | Approve or reject      |
| PATCH  | `/api/applications/:id/reset`    | Reset to pending       |
| DELETE | `/api/applications/:id`          | Delete application     |

---

## ✨ Features

- **5-step application form** — Account, Personal, Travel, Documents, Review
- **Photo + Passport upload** — stored as base64 in PostgreSQL
- **WhatsApp notifications** — opens WhatsApp with pre-written message
- **Admin portal** — password protected with JWT
- **Approve / Reject** with confirmation modal
- **Printable certificates** — Approval + Rejection letters with applicant photo
- **Mobile-first UI** — works on Android, iOS, any browser
- **PostgreSQL backend** — all data persists on the server
- **Railway-ready** — `railway.toml` included

---

## 🔐 Default Admin Credentials

```
Username: admin
Password: admin123
```

> Change the password immediately after first login in the Admin Panel → "Change Admin Password".

---

## 📱 WhatsApp Setup

1. In the Admin Panel, enter your WhatsApp number (e.g. `+44 7700 900123`)
2. Click **Save**
3. When you approve/reject an application, click **💬 WhatsApp** to open WhatsApp Web/App with a pre-filled decision message
4. Click Send — done!

No SMTP, no email API needed. WhatsApp only.

---

## 🗄️ Database Schema

Single table `applications` with all fields:
- Account info (name, email, WhatsApp)
- Personal info (passport, DOB, nationality, etc.)
- Travel info (visa type, dates, purpose)
- Files (photo_data, passport_data as base64 text)
- Status (pending / approved / rejected)
- Timestamps (submitted_at, decided_at)

Admin settings stored in `admin_settings` key-value table.

---

## 🛠️ Troubleshooting

**App crashes on start:**
- Check `DATABASE_URL` is set in Railway Variables
- Check Railway logs for the exact error

**Cannot login to admin:**
- Default credentials: `admin` / `admin123`
- Make sure `ADMIN_USERNAME` and `ADMIN_PASSWORD` env vars are set

**File uploads failing:**
- Check `MAX_FILE_MB` is set (default 10)
- Images must be JPG/PNG/WebP, passports can also be PDF

**WhatsApp not opening:**
- Make sure the applicant's WhatsApp number is correct with country code
- Test on mobile for best results (opens WhatsApp app directly)
