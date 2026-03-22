# 🛡️ AI-Based Web Application Attack Detection System

> Real-time HTTP attack detection powered by Machine Learning, with a live React dashboard, Node.js API layer, FastAPI ML service, and MongoDB.

---

## 📸 Features

| Feature | Details |
|---|---|
| **ML Detection** | Random Forest + TF-IDF (character n-grams) classifier |
| **Attack Types** | SQL Injection, XSS, Unknown attacks |
| **Risk Scoring** | 0–100 score + Low/Medium/High/Critical levels |
| **Real-time** | Socket.io live feed — new attacks appear instantly |
| **Dashboard** | Area charts, pie charts, bar charts, top IPs |
| **Logs** | Filterable, paginated, expandable table |
| **Analyzer** | Manual request submission with full ML breakdown |
| **Simulator** | One-click demo attacks for testing |
| **Auth** | JWT login/register with role-based access |
| **Alerts** | Optional email alerts via SMTP |
| **Docker** | Full docker-compose setup |

---

## 🏗️ Architecture

```
React Dashboard (port 3000)
        │  REST + WebSocket
        ▼
Node.js/Express Backend (port 5000)
        │  REST (axios)
        ├──────────────────────▶ FastAPI ML Service (port 8000)
        │                               │ scikit-learn model.pkl
        │  mongoose
        └──────────────────────▶ MongoDB (port 27017)
```

---

## 🚀 Quick Start

### Option 1: Docker (Recommended — one command)

```bash
# Clone the repo
git clone https://github.com/yourname/ai-security-system.git
cd ai-security-system

# Copy env file
cp .env.example .env

# Start everything
docker compose up --build
```

Open **http://localhost:3000**, register an account, and start exploring!

---

### Option 2: Manual Local Setup

#### Prerequisites
- Node.js 18+
- Python 3.10+
- MongoDB (local or Atlas)

---

#### Step 1 – ML Service

```bash
cd ml-service

# Install dependencies
pip install -r requirements.txt

# Train the model (creates models/model.pkl)
python train_model.py

# Start FastAPI server
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

Verify: http://localhost:8000/health → `{"status":"healthy","model_loaded":true}`

---

#### Step 2 – Backend

```bash
cd backend

# Install dependencies
npm install

# Create .env
cp ../.env.example .env
# Edit .env: set MONGO_URI, JWT_SECRET, ML_SERVICE_URL

# Start server
npm run dev
```

Verify: http://localhost:5000/api/health → `{"status":"ok"}`

---

#### Step 3 – Frontend

```bash
cd frontend

# Install dependencies
npm install

# Create .env
echo "REACT_APP_API_URL=http://localhost:5000/api" > .env
echo "REACT_APP_SOCKET_URL=http://localhost:5000" >> .env

# Start React dev server
npm start
```

Open: http://localhost:3000

---

## 📁 Project Structure

```
ai-security-system/
│
├── frontend/                     # React.js SPA
│   ├── src/
│   │   ├── api/index.js          # Axios client (authAPI, logsAPI, attackAPI)
│   │   ├── hooks/useAuth.js      # Auth context + JWT management
│   │   ├── pages/
│   │   │   ├── Login.jsx         # Login page
│   │   │   ├── Register.jsx      # Register page
│   │   │   ├── Dashboard.jsx     # Main analytics dashboard
│   │   │   ├── Logs.jsx          # Filterable logs table
│   │   │   └── Analyze.jsx       # Manual request analyzer
│   │   ├── components/
│   │   │   ├── Navbar.jsx        # Top navigation bar
│   │   │   └── UI.jsx            # StatCard, RiskBadge, Toast, Spinner, etc.
│   │   └── App.jsx               # Router + auth shell + socket setup
│   ├── tailwind.config.js
│   ├── Dockerfile
│   └── package.json
│
├── backend/                      # Node.js + Express API
│   ├── server.js                 # Entry point + Socket.io
│   ├── routes/
│   │   ├── auth.js               # POST /register, POST /login, GET /me
│   │   ├── attack.js             # POST /analyze, POST /simulate
│   │   └── logs.js               # GET /, GET /stats, GET /timeline, DELETE /:id
│   ├── middleware/auth.js         # JWT protect + authorize
│   ├── models/
│   │   ├── User.js               # Mongoose User schema
│   │   └── Log.js                # Mongoose Log schema + statics
│   ├── services/
│   │   ├── mlService.js          # Axios client for ML predictions
│   │   └── alertService.js       # Nodemailer email alerts
│   ├── Dockerfile
│   └── package.json
│
├── ml-service/                   # Python + FastAPI
│   ├── main.py                   # FastAPI app + /predict + /health endpoints
│   ├── train_model.py            # Dataset generation + Random Forest training
│   ├── models/                   # model.pkl saved here after training
│   ├── requirements.txt
│   └── Dockerfile
│
├── docker-compose.yml            # Orchestrates all 4 services
├── .env.example                  # Environment variable template
└── README.md
```

---

## 🧠 ML Model Details

### Algorithm
Random Forest Classifier with 200 estimators, combined with:
- **Character-level TF-IDF** (n-grams 2–4, 500 features) on raw request text
- **21 hand-crafted security features**: SQL keywords, XSS tags, special chars, etc.

### Training Dataset
Synthetic dataset with 3 classes:
- **Safe** – 26 normal HTTP requests
- **SQL Injection** – 25 SQLi samples (UNION, SLEEP, DROP, etc.)
- **XSS** – 25 XSS samples (script tags, event handlers, JS protocol)

### Performance
~97%+ accuracy on the test split (20%). The model generalizes well to novel payloads due to n-gram features capturing sub-string patterns.

### Output
```json
{
  "is_attack": true,
  "prediction": 1,
  "label": "attack",
  "confidence": 0.94,
  "risk_score": 88.7,
  "risk_level": "critical",
  "attack_type": "sql_injection"
}
```

---

## 📡 API Reference

### Auth
```
POST /api/auth/register    { username, email, password, alertEmail? }
POST /api/auth/login       { email, password }
GET  /api/auth/me          (requires Bearer token)
```

### Attack Analysis
```
POST /api/attack/analyze   { url, method, headers?, body?, ip? }
POST /api/attack/simulate  { type: "sql_injection" | "xss" | "safe" }
```

### Logs
```
GET    /api/logs           ?page&limit&ip&attackType&riskLevel&isAttack&search
GET    /api/logs/stats     — totals, by-type, by-risk, top IPs, ML health
GET    /api/logs/timeline  ?hours=24
DELETE /api/logs/:id
```

---

## 🔒 Security Features

- **JWT Authentication** – All API routes protected
- **Rate Limiting** – 100 req/15min global, 10/15min for auth
- **IP Tracking** – Every request logs the source IP
- **Password Hashing** – bcrypt with salt rounds = 12
- **CORS** – Restricted to frontend URL
- **Input Validation** – express-validator on auth routes

---

## ✉️ Email Alerts Setup

1. Enable "App Passwords" in your Google account
2. In `.env`:
   ```
   SMTP_HOST=smtp.gmail.com
   SMTP_PORT=587
   SMTP_USER=you@gmail.com
   SMTP_PASS=your_app_password
   ```
3. Set your alert email during registration

---

## 🧪 Testing the System

1. Register → Dashboard opens
2. Click **"SQL Injection"** in the simulator → watch the attack appear live
3. Go to **Analyze** tab → paste a custom payload → submit
4. Go to **Logs** tab → filter by "Attacks Only"

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, Tailwind CSS, Recharts, Socket.io-client |
| Backend | Node.js 20, Express 4, Mongoose, Socket.io, nodemailer |
| ML Service | Python 3.11, FastAPI, scikit-learn, uvicorn |
| Database | MongoDB 7 |
| DevOps | Docker, docker-compose, nginx |

---

## 📄 License

MIT — free to use for hackathons, portfolios, and learning.

---

> Built with ❤️ for security awareness and ML-powered protection.
