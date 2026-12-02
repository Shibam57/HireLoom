# HireLoom — Job Recruitment Platform

A full-stack recruitment platform with **semantic AI matching**, **ATS scoring**, **real-time notifications**, and role-based dashboards for Employers and Employees.

Link: https://hireloom-frontend-ruup.onrender.com/ 

## 🚀 Features

- **AI Semantic Matching** — Understands "Web Developer" ≈ "Full Stack Engineer"
- **ATS Resume Scoring** — Automated resume analysis with skill gap insights
- **Real-time Notifications** — Socket.IO powered instant alerts
- **Role-based Dashboards** — Separate employer and employee experiences
- **JWT Auth + Refresh Tokens** — Secure HTTP-only cookie refresh
- **File Upload** — Cloudinary integration for resumes and images

## 📁 Project Structure

```
jobplatform/
├── backend/
│   ├── src/
│   │   ├── ai/              # Semantic matching & ATS scoring
│   │   ├── config/          # DB & Cloudinary config
│   │   ├── controllers/     # Route controllers
│   │   ├── middlewares/     # Auth, error handling
│   │   ├── models/          # MongoDB models
│   │   ├── routes/          # Express routes
│   │   ├── services/        # Notification service
│   │   ├── sockets/         # Socket.IO
│   │   └── utils/           # JWT utils, seed data
│   └── package.json
└── frontend/
    ├── src/
    │   ├── components/      # Reusable UI components
    │   ├── pages/           # All page components
    │   ├── redux/           # Redux store & slices
    │   └── services/        # API & Socket services
    └── package.json
```

## ⚙️ Setup

### 1. Backend

```bash
cd backend
cp .env.example .env
# Edit .env with your credentials
npm install
npm run seed   # Optional: seed demo data
npm run dev
```

### 2. Frontend

```bash
cd frontend
cp .env.example .env
npm install
npm start
```

### 3. Environment Variables

**Backend `.env`:**
```
PORT=5000
MONGO_URI=mongodb://localhost:27017/jobplatform
JWT_SECRET=your_jwt_secret_min_32_chars
JWT_REFRESH_SECRET=your_refresh_secret_min_32_chars
CLOUDINARY_CLOUD_NAME=your_cloudinary_name
CLOUDINARY_API_KEY=your_cloudinary_key
CLOUDINARY_API_SECRET=your_cloudinary_secret
OPENAI_API_KEY=your_openai_key   # Optional — enables richer AI
```

## 🧪 Demo Credentials (after running seed)

| Role     | Email               | Password     |
|----------|---------------------|--------------|
| Employer | employer@demo.com   | password123  |
| Employee | employee@demo.com   | password123  |

## 🤖 AI Matching

The platform uses **two-tier matching**:

1. **With OpenAI API key**: Uses `text-embedding-3-small` embeddings for true semantic vector similarity
2. **Without OpenAI** (fallback): Keyword-based Jaccard similarity with domain synonym pairs

Domain synonyms handled:
- Frontend Developer ↔ Web Developer
- Backend Engineer ↔ Node.js Developer  
- Data Analyst ↔ Business Intelligence Analyst
- Mobile Developer ↔ Android/iOS Developer

## 🏗️ Tech Stack

| Layer    | Technology                          |
|----------|-------------------------------------|
| Frontend | React 18, Tailwind CSS, Redux, Recharts |
| Backend  | Node.js, Express.js                 |
| Database | MongoDB, Mongoose                   |
| Auth     | JWT, Refresh Tokens, bcrypt         |
| AI       | OpenAI Embeddings / keyword fallback |
| Storage  | Cloudinary                          |
| Realtime | Socket.IO                           |
