# TaskFlow — Full-Stack Project & Task Management System

> **Django 4.2 + DRF + React 18 + Vite**  
> JWT authentication · Role-based access · Real-time WebSocket updates · AI Chatbot · PDF export

---

## Tech Stack

| Layer        | Technology                                                         |
|--------------|--------------------------------------------------------------------|
| Backend      | Django 4.2, Django REST Framework, SimpleJWT, django-channels      |
| Database     | PostgreSQL (psycopg2)                                              |
| Real-time    | Django Channels + Redis (WebSocket)                                |
| Frontend     | React 18, Vite, Bootstrap 5, Chart.js, Axios                      |
| AI           | Hugging Face Inference API (DialoGPT or any conversational model)  |
| PDF export   | ReportLab (backend)                                                |
| Auth         | JWT (access + refresh tokens, token blacklist)                     |

---

## Project Structure

```
taskflow/
├── backend/                  # Django project
│   ├── manage.py
│   ├── requirements.txt
│   ├── .env.example          # Copy to .env and fill in values
│   ├── config/
│   │   ├── settings.py
│   │   ├── urls.py
│   │   ├── asgi.py           # ASGI + Channels entry point
│   │   └── wsgi.py
│   └── apps/
│       ├── accounts/         # Custom User model, JWT auth, roles
│       ├── projects/         # Project CRUD + dashboard stats
│       ├── tasks/            # Task CRUD + WebSocket broadcast
│       ├── chat/             # AI chatbot + PDF export
│       └── websockets/       # Django Channels consumer
│
└── frontend/                 # React + Vite SPA
    ├── package.json
    ├── vite.config.js        # Dev proxy → Django
    └── src/
        ├── App.jsx
        ├── api/index.js      # Axios client + interceptors
        ├── contexts/         # Auth, Theme
        ├── hooks/            # useWebSocket
        ├── components/       # Layout, Charts, Common UI
        └── pages/            # Dashboard, Projects, Tasks, Chatbot
```

---

## Prerequisites

| Tool       | Version  |
|------------|----------|
| Python     | 3.10+    |
| Node.js    | 18+      |
| PostgreSQL | 13+      |
| Redis      | 6+       |

---

## Backend Setup

```bash
cd taskflow/backend

# 1. Create virtual environment
python -m venv venv
source venv/bin/activate   # Windows: venv\Scripts\activate

# 2. Install dependencies
pip install -r requirements.txt

# 3. Configure environment
cp .env.example .env
# Edit .env with your DB credentials, Redis URL, Hugging Face API key

# 4. Create PostgreSQL database
psql -U postgres -c "CREATE DATABASE taskflow_db;"

# 5. Run migrations
python manage.py migrate

# 6. Seed demo data (optional)
python manage.py seed_data

# 7. Create superuser (optional, seed_data already creates admin)
python manage.py createsuperuser

# 8. Start server
python manage.py runserver          # HTTP-only (no WebSocket)
# OR for full WebSocket support:
daphne -p 8000 config.asgi:application
```

### Demo Accounts (after seed_data)

| Role    | Username  | Password     |
|---------|-----------|--------------|
| Admin   | `admin`   | `Admin123!`  |
| Manager | `manager` | `Manager123!`|
| Intern  | `intern`  | `Intern123!` |

---

## Frontend Setup

```bash
cd taskflow/frontend

# 1. Install dependencies
npm install

# 2. Configure environment (optional)
cp .env.example .env
# VITE_API_BASE_URL=http://localhost:8000/api  (default)

# 3. Start dev server
npm run dev
# App runs at http://localhost:5173
# API calls are proxied to http://localhost:8000

# 4. Build for production
npm run build
# Output in dist/ — serve with your web server or whitenoise
```

---

## API Endpoints

### Auth
| Method | Endpoint                  | Description                |
|--------|---------------------------|----------------------------|
| POST   | `/api/auth/register/`     | Register new user          |
| POST   | `/api/auth/login/`        | Login (returns JWT tokens) |
| POST   | `/api/auth/logout/`       | Logout (blacklist token)   |
| POST   | `/api/auth/token/refresh/`| Refresh access token       |
| GET    | `/api/auth/profile/`      | Get current user profile   |
| PATCH  | `/api/auth/profile/`      | Update profile             |
| POST   | `/api/auth/change-password/` | Change password          |
| GET    | `/api/auth/users/`        | List all users (admin/mgr) |

### Projects
| Method | Endpoint                              | Description             |
|--------|---------------------------------------|-------------------------|
| GET    | `/api/projects/`                      | List projects           |
| POST   | `/api/projects/`                      | Create project          |
| GET    | `/api/projects/{id}/`                 | Get project detail      |
| PATCH  | `/api/projects/{id}/`                 | Update project          |
| DELETE | `/api/projects/{id}/`                 | Delete project          |
| GET    | `/api/projects/{id}/stats/`           | Project task stats      |
| GET    | `/api/projects/dashboard-summary/`    | Dashboard summary       |

### Tasks
| Method | Endpoint                              | Description             |
|--------|---------------------------------------|-------------------------|
| GET    | `/api/tasks/`                         | List tasks (filterable) |
| POST   | `/api/tasks/`                         | Create task             |
| GET    | `/api/tasks/{id}/`                    | Get task detail         |
| PATCH  | `/api/tasks/{id}/`                    | Update task             |
| DELETE | `/api/tasks/{id}/`                    | Delete task             |
| PATCH  | `/api/tasks/{id}/update-status/`      | Quick status update     |
| GET    | `/api/tasks/my-tasks/`                | Tasks assigned to me    |

### Chat / AI
| Method | Endpoint                  | Description                   |
|--------|---------------------------|-------------------------------|
| POST   | `/api/chat/send/`         | Send message to AI            |
| GET    | `/api/chat/history/`      | Get chat history              |
| DELETE | `/api/chat/clear/`        | Clear chat history            |
| GET    | `/api/chat/sessions/`     | List chat sessions            |
| GET    | `/api/chat/export-pdf/`   | Export chat history as PDF    |

### WebSocket
```
ws://localhost:8000/ws/tasks/
```
Receives real-time events when tasks are created, updated, or deleted:
```json
{
  "type": "task_update",
  "event": "created|updated|deleted",
  "task": { ... }
}
```

---

## Role Permissions

| Action                        | Admin | Manager | Intern |
|-------------------------------|-------|---------|--------|
| See all projects & tasks      | ✅    | ❌      | ❌     |
| Create/edit/delete projects   | ✅    | ✅      | ❌     |
| Create/edit/delete tasks      | ✅    | ✅      | ❌     |
| View own assigned tasks       | ✅    | ✅      | ✅     |
| Update task status            | ✅    | ✅      | ✅     |
| Use AI chatbot                | ✅    | ✅      | ✅     |
| Django admin panel            | ✅    | ❌      | ❌     |

---

## Production Deployment

1. Set `DEBUG=False` in `.env`
2. Set a strong `SECRET_KEY`
3. Add your domain to `ALLOWED_HOSTS`
4. Run `python manage.py collectstatic`
5. Use **daphne** or **uvicorn** + **nginx** for ASGI
6. Use **gunicorn** behind nginx for WSGI fallback
7. Ensure Redis is running for Channels
8. Build frontend: `npm run build` and serve `dist/` via nginx

---

## Environment Variables (`.env`)

```env
SECRET_KEY=your-very-secret-key
DEBUG=True
ALLOWED_HOSTS=localhost,127.0.0.1

DB_NAME=taskflow_db
DB_USER=postgres
DB_PASSWORD=yourpassword
DB_HOST=localhost
DB_PORT=5432



FRONTEND_URL=http://localhost:5173
```

---


