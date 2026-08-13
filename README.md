# FlowCRM — AI-Powered Customer & Task Management Platform

FlowCRM is a full-stack, enterprise-grade AI-powered Customer & Task Management Platform featuring an AI Command Center, interactive Kanban deal pipeline, AI lead scoring, smart follow-up inactivity alerts, direct communication connectors (Click-to-Call & Email), and Excel spreadsheet report generation.

---

## ✨ Features

- 🤖 **AI Command Center & Agent Routing**: Execute natural language operational commands (Mistral API + rule fallback).
- 👥 **Customer & Lead Pipeline**: Interactive Kanban drag-and-drop deal pipeline (`New` → `Contacted` → `Qualified` → `Proposal` → `Negotiation` → `Won`/`Lost`).
- 🔥 **AI Lead Scoring Engine**: 0–100 score calculation with explainable factor logs (`Hot Lead`, `Warm Lead`).
- ⚡ **Direct Communication Connectors**: Click-to-call (`tel:`) & direct SMTP email dispatcher.
- 🔔 **Smart Follow-up System**: Inactivity detection (>7 days) with 1-click follow-up task generation.
- 📝 **Activity Timeline**: Chronological customer feed tracking notes, status transitions, tasks, calls, and emails.
- 📊 **Excel Report Generator**: One-click and AI-triggered exports for `customers.xlsx`, `tasks.xlsx`, `sales_report.xlsx`, `team_performance.xlsx`.
- 🛡️ **Role-Based Access Control (RBAC)**: Role-based permissions for `Admin`, `Manager`, and `Employee`.

---

## 🛠️ Tech Stack

- **Frontend**: React.js (Vite), Tailwind CSS, Framer Motion, Recharts, Lucide Icons, Axios.
- **Backend**: FastAPI, Python 3.11+, Pydantic, JWT Authentication, bcrypt.
- **Database**: MongoDB Atlas (Primary) with SQLite fallback (`flowcrm.db`).
- **AI & Automation**: Mistral API function calling + regex rule routing engine.
- **Reports**: Pandas, OpenPyXL.
- **DevOps**: Docker, Docker Compose, Nginx, GitHub Actions CI/CD.

---

## 🚀 Quick Start (Local Development)

### 1. Backend Setup:
```bash
cd backend
pip install -r requirements.txt
python -m uvicorn backend.main:app --reload --port 8000
```

### 2. Frontend Setup:
```bash
cd frontend
npm install
npm run dev
```

### Demo Accounts:
- **Admin**: `admin@flowcrm.com` / `admin123`
- **Manager**: `manager@flowcrm.com` / `manager123`
- **Employee**: `rahul@flowcrm.com` / `rahul123`

---

## 🐳 Docker Deployment

```bash
docker-compose up --build
```
- Frontend: `http://localhost:3000`
- Backend API Docs: `http://localhost:8000/docs`
