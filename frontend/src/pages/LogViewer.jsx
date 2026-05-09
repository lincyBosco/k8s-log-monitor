import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Search, Radio, RefreshCw, Download, ChevronDown,
  Terminal, AlertCircle, Wifi, WifiOff, X
} from 'lucide-react';
import { useNamespaces, usePods, useLogs, useLiveLogStream } from '../hooks/useK8sData';

function classifyLine(line) {
  const u = line.toUpperCase();
  if (u.includes('[ERROR]') || u.includes('ERROR') || u.includes('FATAL'))   return 'error';
  if (u.includes('[WARN')  || u.includes('WARNING'))                           return 'warning';
  if (u.includes('[DEBUG]') || u.includes('DEBUG'))                            return 'debug';
  return 'info';
}

const LINE_CLASS = {
  error:   'log-error',
  warning: 'log-warning',
  info:    'log-info',
  debug:   'log-debug',
};

function LogLine({ line, index, search }) {
  const level = classifyLine(line);
  const cls   = LINE_CLASS[level];

  let display = line;
  if (search) {
    const regex = new RegExp(`(${search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
    const parts = line.split(regex);
    display = parts.map((p, i) =>
      regex.test(p) ? <mark key={i} className="bg-[#d29922]/30 text-[#d29922] rounded-sm">{p}</mark> : p
    );
    regex.lastIndex = 0;
  }

  return (
    <div className={`log-line-enter flex gap-3 px-4 py-0.5 hover:bg-[#21262d]/40 font-mono text-[11px] leading-5 ${cls}`}>
      <span className="text-[#3d444d] shrink-0 select-none w-8 text-right">{index + 1}</span>
      <span className="break-all whitespace-pre-wrap">{display}</span>
    </div>
  );
}

export default function LogViewer({ initialNamespace, initialPod }) {
  const { namespaces } = useNamespaces();
  const [namespace, setNamespace] = useState(initialNamespace || '');
  const [podName,   setPodName]   = useState(initialPod || '');
  const [search,    setSearch]    = useState('');
  const [live,      setLive]      = useState(false);
  const [autoScroll, setAutoScroll] = useState(true);

  const { pods }                  = usePods(namespace);
  const { logs, loading: logsLoading, reload } = useLogs(namespace, podName);
  const { lines: liveLines, connected } = useLiveLogStream(namespace, podName, live);

  const bottomRef = useRef(null);
  const containerRef = useRef(null);

  // Combine static + live lines
  const allLines = live
    ? liveLines
    : (logs ? logs.split('\n').filter(Boolean) : []);

  const filtered = search
    ? allLines.filter(l => l.toLowerCase().includes(search.toLowerCase()))
    : allLines;

  // Auto-scroll
  useEffect(() => {
    if (autoScroll && bottomRef.current) {
      bottomRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [filtered.length, autoScroll]);

  // Detect manual scroll up → disable auto-scroll
  const handleScroll = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 40;
    setAutoScroll(atBottom);
  }, []);

  const downloadLogs = () => {
    const blob = new Blob([allLines.join('\n')], { type: 'text/plain' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href     = url;
    a.download = `${podName}-logs.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Sync initial props
  useEffect(() => { if (initialNamespace) setNamespace(initialNamespace); }, [initialNamespace]);
  useEffect(() => { if (initialPod)       setPodName(initialPod);         }, [initialPod]);

  return (
    <div className="h-screen flex flex-col p-6 gap-4">
      {/* Header */}
      <div className="flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2">
          <Terminal size={16} className="text-[#58a6ff]" />
          <h1 className="text-lg font-semibold text-[#e6edf3]">Log Viewer</h1>
        </div>
        <div className="flex items-center gap-2">
          {live ? (
            <span className={`flex items-center gap-1.5 text-xs font-mono px-2.5 py-1 rounded-lg border ${
              connected
                ? 'text-[#3fb950] bg-[#3fb950]/10 border-[#3fb950]/20'
                : 'text-[#d29922] bg-[#d29922]/10 border-[#d29922]/20'
            }`}>
              {connected ? <Wifi size={11} /> : <WifiOff size={11} />}
              {connected ? 'LIVE' : 'CONNECTING…'}
              {connected && <span className="pulse-dot w-1.5 h-1.5 rounded-full bg-[#3fb950]" />}
            </span>
          ) : null}
          <button onClick={downloadLogs} disabled={!allLines.length}
            className="p-1.5 rounded-lg text-[#7d8590] hover:text-[#e6edf3] hover:bg-[#21262d] transition-colors disabled:opacity-40">
            <Download size={14} />
          </button>
          <button onClick={reload} disabled={live || logsLoading}
            className="p-1.5 rounded-lg text-[#7d8590] hover:text-[#e6edf3] hover:bg-[#21262d] transition-colors disabled:opacity-40">
            <RefreshCw size={14} className={logsLoading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap gap-3 shrink-0">
        {/* Namespace */}
        <div className="relative">
          <select
            value={namespace}
            onChange={e => { setNamespace(e.target.value); setPodName(''); setLive(false); }}
            className="appearance-none bg-[#161b22] border border-[#21262d] text-[#e6edf3] text-sm rounded-lg px-3 py-2 pr-8 focus:outline-none focus:border-[#58a6ff] cursor-pointer font-mono"
          >
            <option value="">— namespace —</option>
            {namespaces.map(ns => <option key={ns} value={ns}>{ns}</option>)}
          </select>
          <ChevronDown size={12} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#7d8590] pointer-events-none" />
        </div>

        {/* Pod */}
        <div className="relative">
          <select
            value={podName}
            onChange={e => { setPodName(e.target.value); setLive(false); }}
            disabled={!namespace}
            className="appearance-none bg-[#161b22] border border-[#21262d] text-[#e6edf3] text-sm rounded-lg px-3 py-2 pr-8 focus:outline-none focus:border-[#58a6ff] cursor-pointer font-mono disabled:opacity-50"
          >
            <option value="">— pod —</option>
            {pods.map(p => <option key={p.name} value={p.name}>{p.name}</option>)}
          </select>
          <ChevronDown size={12} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#7d8590] pointer-events-none" />
        </div>

        {/* Search */}
        <div className="relative flex-1 min-w-[200px]">
          <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#7d8590]" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Filter logs…"
            className="w-full bg-[#161b22] border border-[#21262d] text-[#e6edf3] text-sm rounded-lg pl-8 pr-8 py-2 focus:outline-none focus:border-[#58a6ff] placeholder:text-[#3d444d] font-mono"
          />
          {search && (
            <button onClick={() => setSearch('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#7d8590] hover:text-[#e6edf3]">
              <X size={12} />
            </button>
          )}
        </div>

        {/* Live toggle */}
        <button
          onClick={() => setLive(v => !v)}
          disabled={!namespace || !podName}
          className={`flex items-center gap-1.5 px-3 py-2 text-sm rounded-lg border font-medium transition-all disabled:opacity-40 ${
            live
              ? 'bg-[#f85149]/10 text-[#f85149] border-[#f85149]/30 hover:bg-[#f85149]/20'
              : 'bg-[#161b22] text-[#7d8590] border-[#21262d] hover:text-[#3fb950] hover:border-[#3fb950]/30'
          }`}
        >
          <Radio size={13} />
          {live ? 'Stop Live' : 'Live Stream'}
        </button>
      </div>

      {/* Log output */}
      <div className="flex-1 bg-[#0d1117] border border-[#21262d] rounded-xl overflow-hidden flex flex-col min-h-0">
        {/* Toolbar */}
        <div className="flex items-center gap-3 px-4 py-2 border-b border-[#21262d] shrink-0">
          <span className="text-[11px] font-mono text-[#7d8590]">
            {filtered.length} lines
            {search && ` (filtered from ${allLines.length})`}
          </span>
          {autoScroll && live && (
            <span className="text-[10px] font-mono text-[#3fb950] ml-auto flex items-center gap-1">
              <span className="pulse-dot w-1.5 h-1.5 rounded-full bg-[#3fb950]" />
              auto-scroll on
            </span>
          )}
        </div>

        {/* Lines */}
        <div
          ref={containerRef}
          onScroll={handleScroll}
          className="flex-1 overflow-y-auto py-2"
        >
          {!namespace || !podName ? (
            <div className="h-full flex flex-col items-center justify-center gap-3 text-[#7d8590]">
              <Terminal size={32} className="opacity-30" />
              <p className="text-sm">Select a namespace and pod to view logs</p>
            </div>
          ) : logsLoading ? (
            <div className="h-full flex items-center justify-center gap-2 text-[#7d8590] text-sm">
              <RefreshCw size={14} className="animate-spin" />
              Loading logs…
            </div>
          ) : filtered.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center gap-2 text-[#7d8590]">
              <AlertCircle size={28} className="opacity-30" />
              <p className="text-sm">{search ? 'No lines match your filter' : 'No logs available'}</p>
            </div>
          ) : (
            <>
              {filtered.map((line, i) => (
                <LogLine key={i} line={line} index={i} search={search} />
              ))}
              <div ref={bottomRef} />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
