const BASE_URL = process.env.REACT_APP_API_URL || '';

export async function fetchNamespaces() {
  const res = await fetch(`${BASE_URL}/api/namespaces`);
  if (!res.ok) throw new Error('Failed to fetch namespaces');
  return res.json();
}

export async function fetchPods(namespace) {
  const res = await fetch(`${BASE_URL}/api/pods/${namespace}`);
  if (!res.ok) throw new Error('Failed to fetch pods');
  return res.json();
}

export async function fetchLogs(namespace, podName, lines = 200) {
  const res = await fetch(`${BASE_URL}/api/logs/${namespace}/${podName}?lines=${lines}`);
  if (!res.ok) throw new Error('Failed to fetch logs');
  return res.json();
}

export function createLogWebSocket(namespace, podName, onMessage, onError, onClose) {
  const wsBase = process.env.REACT_APP_WS_URL ||
    (window.location.protocol === 'https:' ? 'wss:' : 'ws:') +
    '//' + (process.env.REACT_APP_API_HOST || window.location.hostname + ':8000');
  const ws = new WebSocket(`${wsBase}/ws/logs/${namespace}/${podName}`);
  ws.onmessage = (e) => { try { onMessage(JSON.parse(e.data)); } catch (_) {} };
  ws.onerror = onError;
  ws.onclose = onClose;
  return ws;
}
