import { useState, useEffect, useCallback } from 'react';
import { fetchNamespaces, fetchPods, fetchLogs, createLogWebSocket } from '../utils/api';

export function useNamespaces() {
  const [namespaces, setNamespaces] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError]  = useState(null);
  const [source, setSource] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchNamespaces();
      setNamespaces(data.namespaces);
      setSource(data.source);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);
  return { namespaces, loading, error, source, reload: load };
}

export function usePods(namespace) {
  const [pods, setPods] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    if (!namespace) return;
    setLoading(true);
    setError(null);
    try {
      const data = await fetchPods(namespace);
      setPods(data.pods);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [namespace]);

  useEffect(() => { load(); }, [load]);
  return { pods, loading, error, reload: load };
}

export function useLogs(namespace, podName) {
  const [logs, setLogs] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    if (!namespace || !podName) return;
    setLoading(true);
    setError(null);
    try {
      const data = await fetchLogs(namespace, podName);
      setLogs(data.logs || '');
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [namespace, podName]);

  useEffect(() => { load(); }, [load]);
  return { logs, loading, error, reload: load };
}

export function useLiveLogStream(namespace, podName, enabled) {
  const [lines, setLines] = useState([]);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    if (!enabled || !namespace || !podName) return;
    setLines([]);
    let ws;

    try {
      ws = createLogWebSocket(
        namespace, podName,
        (data) => {
          if (data.line) {
            setLines(prev => [...prev.slice(-500), data.line]);
          }
        },
        () => setConnected(false),
        () => setConnected(false),
      );
      ws.onopen = () => setConnected(true);
    } catch (e) {
      console.error('WebSocket error', e);
    }

    return () => { if (ws) ws.close(); setConnected(false); };
  }, [namespace, podName, enabled]);

  return { lines, connected };
}
