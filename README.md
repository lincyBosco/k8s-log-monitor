# 🚀 Kubernetes Log Monitoring Dashboard

A lightweight, interview-ready Kubernetes Log Monitoring Dashboard built with **React + FastAPI**.

---

## 📁 Project Structure

```
k8s-log-monitor/
├── backend/
│   ├── main.py              # FastAPI app (REST + WebSocket)
│   ├── requirements.txt
│   └── Dockerfile
├── frontend/
│   ├── public/index.html
│   ├── src/
│   │   ├── App.js
│   │   ├── index.css
│   │   ├── components/
│   │   │   ├── Sidebar.jsx
│   │   │   └── StatusBadge.jsx
│   │   ├── hooks/
│   │   │   └── useK8sData.js
│   │   ├── pages/
│   │   │   ├── Dashboard.jsx
│   │   │   └── LogViewer.jsx
│   │   └── utils/
│   │       └── api.js
│   ├── package.json
│   ├── tailwind.config.js
│   ├── nginx.conf
│   └── Dockerfile
├── k8s/
│   └── deployment.yaml      # K8s manifests (RBAC + Deployments + Services)
├── nginx/
│   └── nginx.conf
├── docker-compose.yml
└── README.md
```

---

## ✨ Features

| Feature | Detail |
|---|---|
| **Dashboard** | Namespace list, Pod table with status, restart count |
| **Log Viewer** | Static log fetch + live WebSocket streaming |
| **Search/Filter** | Real-time filter with highlighted matches |
| **Status Badges** | Color-coded Running / Pending / Error / CrashLoopBackOff |
| **Auto-scroll** | Follows live logs, pauses on manual scroll |
| **Download** | Export logs as `.txt` |
| **Mock Mode** | Works without a real cluster (auto-detects) |

---

## 🛠️ Local Development

### Prerequisites
- Node.js 18+
- Python 3.11+
- Docker & Docker Compose
- Minikube (optional, for real cluster)

### 1. Backend

```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

API available at `http://localhost:8000`

### 2. Frontend

```bash
cd frontend
npm install
npm start
```

Frontend at `http://localhost:3000`

---

## 🐳 Docker Compose (Recommended)

```bash
# Start everything (mounts ~/.kube for real cluster access)
docker-compose up --build

# Frontend → http://localhost:3000
# Backend  → http://localhost:8000
```

> **Note:** If no kubeconfig is found, the backend automatically uses **mock mode** with realistic sample data.

---

## ☸️ Minikube Setup

```bash
# Start Minikube
minikube start

# Verify cluster
kubectl get nodes
kubectl get namespaces

# Deploy the app to Minikube
eval $(minikube docker-env)          # Use Minikube's Docker daemon
docker build -t k8s-monitor-backend:latest ./backend
docker build -t k8s-monitor-frontend:latest ./frontend

kubectl apply -f k8s/deployment.yaml

# Access frontend
minikube service k8s-monitor-frontend -n k8s-monitor
```

---

## 🌐 API Reference

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/health` | Health check |
| `GET` | `/api/namespaces` | List all namespaces |
| `GET` | `/api/pods/{namespace}` | List pods in namespace |
| `GET` | `/api/logs/{namespace}/{pod_name}` | Fetch pod logs (query: `?lines=100`) |
| `WS`  | `/ws/logs/{namespace}/{pod_name}` | Live log stream via WebSocket |

---

## ☁️ Deployment

### Frontend → Vercel / Netlify

```bash
# Vercel
npm i -g vercel
cd frontend && vercel --prod

# Netlify
npm run build
# Upload the build/ folder to Netlify dashboard
```

Set environment variable:
```
REACT_APP_API_URL=https://your-backend.onrender.com
REACT_APP_WS_URL=wss://your-backend.onrender.com
```

### Backend → Render

1. Push code to GitHub
2. New Web Service on [render.com](https://render.com)
3. Root Directory: `backend`
4. Build: `pip install -r requirements.txt`
5. Start: `uvicorn main:app --host 0.0.0.0 --port $PORT`

> **Note:** Render's free tier doesn't have a real Kubernetes cluster, so the backend will run in mock mode — perfect for demo/interview purposes.

---

## 🏗️ Architecture

```
Browser
  │
  ├─ HTTP ──► React (Vercel/Netlify)
  │             │
  │             ├─ REST  ──► FastAPI (Render/Railway)
  │             │               │
  │             └─ WS    ──►   │
  │                             └─► Kubernetes API
  │                                    (Minikube / real cluster)
```

---

## 🔐 RBAC Permissions

The app only requests **read-only** access:
- `namespaces` — list, get
- `pods` — list, get, watch
- `pods/log` — get

---

## 📝 Interview Notes

- **No heavy tools**: No Grafana, Loki, or Prometheus
- **Mock mode**: Demoes perfectly without a real cluster
- **WebSocket**: Real-time log streaming, not polling
- **Clean UI**: GitHub-dark terminal aesthetic, fully responsive
- **Docker**: Single `docker-compose up` to run everything
