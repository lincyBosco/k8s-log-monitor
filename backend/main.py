from fastapi import FastAPI, WebSocket, WebSocketDisconnect, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from kubernetes import client, config
from kubernetes.client.rest import ApiException
import asyncio
import logging
import os
import json

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(title="K8s Log Monitor API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

def get_k8s_client():
    """Initialize Kubernetes client - supports both in-cluster and local kubeconfig."""
    try:
        config.load_incluster_config()
        logger.info("Using in-cluster Kubernetes config")
    except config.ConfigException:
        try:
            config.load_kube_config()
            logger.info("Using local kubeconfig")
        except config.ConfigException:
            logger.warning("No Kubernetes config found — using mock mode")
            return None
    return client.CoreV1Api()


def mock_namespaces():
    return ["default", "kube-system", "kube-public", "monitoring", "production"]


def mock_pods(namespace: str):
    pods_map = {
        "default": [
            {"name": "nginx-deployment-abc12", "status": "Running", "ready": "1/1", "restarts": 0, "age": "2d"},
            {"name": "redis-cache-xyz99", "status": "Running", "ready": "1/1", "restarts": 1, "age": "5d"},
            {"name": "api-server-def45", "status": "Pending", "ready": "0/1", "restarts": 0, "age": "10m"},
        ],
        "kube-system": [
            {"name": "coredns-787d4945fb-lkbq2", "status": "Running", "ready": "1/1", "restarts": 0, "age": "10d"},
            {"name": "etcd-minikube", "status": "Running", "ready": "1/1", "restarts": 0, "age": "10d"},
            {"name": "kube-apiserver-minikube", "status": "Running", "ready": "1/1", "restarts": 2, "age": "10d"},
        ],
        "production": [
            {"name": "web-frontend-prod-7f9d", "status": "Running", "ready": "3/3", "restarts": 0, "age": "3d"},
            {"name": "backend-api-prod-8b2c", "status": "CrashLoopBackOff", "ready": "0/1", "restarts": 15, "age": "1d"},
        ],
    }
    return pods_map.get(namespace, [
        {"name": f"{namespace}-pod-sample", "status": "Running", "ready": "1/1", "restarts": 0, "age": "1d"}
    ])


def mock_logs(namespace: str, pod_name: str, lines: int = 100):
    import random, datetime
    levels = ["INFO", "DEBUG", "WARNING", "ERROR"]
    messages = [
        "Server started successfully on port 8080",
        "Handling incoming request GET /health",
        "Database connection established",
        "Cache miss for key: user_session_4821",
        "Request processed in 23ms",
        "Memory usage: 245MB / 512MB",
        "Config reloaded successfully",
        "Connection pool size: 10/50",
        "Health check passed",
        "Received SIGTERM, shutting down gracefully",
        "Failed to connect to upstream service",
        "Retrying connection attempt 3/5",
    ]
    log_lines = []
    now = datetime.datetime.utcnow()
    for i in range(lines):
        ts = (now - datetime.timedelta(seconds=(lines - i) * 3)).strftime("%Y-%m-%dT%H:%M:%SZ")
        lvl = random.choices(levels, weights=[60, 20, 15, 5])[0]
        msg = random.choice(messages)
        log_lines.append(f"{ts} [{lvl}] [{pod_name}] {msg}")
    return "\n".join(log_lines)


# ─── Routes ───────────────────────────────────────────────────────────────────

@app.get("/")
async def root():
    return {"message": "K8s Log Monitor API", "version": "1.0.0", "status": "healthy"}


@app.get("/api/health")
async def health():
    return {"status": "ok"}


@app.get("/api/namespaces")
async def get_namespaces():
    v1 = get_k8s_client()
    if v1 is None:
        return {"namespaces": mock_namespaces(), "source": "mock"}
    try:
        ns_list = v1.list_namespace()
        namespaces = [ns.metadata.name for ns in ns_list.items]
        return {"namespaces": namespaces, "source": "kubernetes"}
    except ApiException as e:
        logger.error(f"K8s API error: {e}")
        return {"namespaces": mock_namespaces(), "source": "mock", "error": str(e)}


@app.get("/api/pods/{namespace}")
async def get_pods(namespace: str):
    v1 = get_k8s_client()
    if v1 is None:
        return {"pods": mock_pods(namespace), "namespace": namespace, "source": "mock"}
    try:
        pod_list = v1.list_namespaced_pod(namespace=namespace)
        pods = []
        for pod in pod_list.items:
            status = pod.status.phase or "Unknown"
            container_statuses = pod.status.container_statuses or []
            ready_count = sum(1 for cs in container_statuses if cs.ready)
            total_count = len(container_statuses) or 1
            restarts = sum(cs.restart_count for cs in container_statuses)
            pods.append({
                "name": pod.metadata.name,
                "status": status,
                "ready": f"{ready_count}/{total_count}",
                "restarts": restarts,
                "age": str(pod.metadata.creation_timestamp),
                "node": pod.spec.node_name or "unknown",
                "ip": pod.status.pod_ip or "N/A",
            })
        return {"pods": pods, "namespace": namespace, "source": "kubernetes"}
    except ApiException as e:
        logger.error(f"K8s API error: {e}")
        return {"pods": mock_pods(namespace), "namespace": namespace, "source": "mock", "error": str(e)}


@app.get("/api/logs/{namespace}/{pod_name}")
async def get_logs(namespace: str, pod_name: str, lines: int = 100, container: str = None):
    v1 = get_k8s_client()
    if v1 is None:
        return {"logs": mock_logs(namespace, pod_name, lines), "source": "mock"}
    try:
        kwargs = {"namespace": namespace, "name": pod_name, "tail_lines": lines}
        if container:
            kwargs["container"] = container
        logs = v1.read_namespaced_pod_log(**kwargs)
        return {"logs": logs, "source": "kubernetes"}
    except ApiException as e:
        logger.error(f"K8s API error: {e}")
        return {"logs": mock_logs(namespace, pod_name, lines), "source": "mock", "error": str(e)}


# ─── WebSocket Live Streaming ──────────────────────────────────────────────────

@app.websocket("/ws/logs/{namespace}/{pod_name}")
async def websocket_logs(websocket: WebSocket, namespace: str, pod_name: str):
    await websocket.accept()
    logger.info(f"WebSocket connected: {namespace}/{pod_name}")

    v1 = get_k8s_client()
    try:
        if v1 is None:
            # Mock streaming
            import random, datetime
            levels = ["INFO", "DEBUG", "WARNING", "ERROR"]
            messages = [
                "Handling request GET /api/v1/users",
                "Database query executed in 12ms",
                "Cache hit ratio: 94.2%",
                "New connection accepted from 10.0.0.1",
                "Background job completed successfully",
                "Rate limit applied to client 192.168.1.5",
                "Config value refreshed from ConfigMap",
                "Health probe: OK",
                "Shutting down idle worker thread",
                "Upstream latency p99: 45ms",
            ]
            while True:
                ts = datetime.datetime.utcnow().strftime("%Y-%m-%dT%H:%M:%SZ")
                lvl = random.choices(levels, weights=[60, 20, 15, 5])[0]
                msg = random.choice(messages)
                line = f"{ts} [{lvl}] [{pod_name}] {msg}"
                await websocket.send_text(json.dumps({"line": line, "source": "mock"}))
                await asyncio.sleep(random.uniform(0.5, 2.0))
        else:
            # Real Kubernetes streaming
            w = client.Watch()
            for line in w.stream(
                v1.read_namespaced_pod_log,
                name=pod_name,
                namespace=namespace,
                follow=True,
                tail_lines=50,
            ):
                await websocket.send_text(json.dumps({"line": line, "source": "kubernetes"}))
                await asyncio.sleep(0)
    except WebSocketDisconnect:
        logger.info(f"WebSocket disconnected: {namespace}/{pod_name}")
    except Exception as e:
        logger.error(f"WebSocket error: {e}")
        try:
            await websocket.send_text(json.dumps({"error": str(e)}))
            await websocket.close()
        except:
            pass
