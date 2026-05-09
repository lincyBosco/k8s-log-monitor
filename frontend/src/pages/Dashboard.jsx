import React, { useState } from 'react';
import { RefreshCw, Server, Layers, Box, AlertTriangle, CheckCircle2, Clock } from 'lucide-react';
import { useNamespaces, usePods } from '../hooks/useK8sData';
import StatusBadge from '../components/StatusBadge';

function StatCard({ icon: Icon, label, value, color = '#58a6ff', sub }) {
  return (
    <div className="bg-[#161b22] border border-[#21262d] rounded-xl p-4">
      <div className="flex items-start justify-between">
        <div>
          <div className="text-[#7d8590] text-xs font-medium mb-1">{label}</div>
          <div className="text-2xl font-semibold text-[#e6edf3]">{value}</div>
          {sub && <div className="text-[11px] text-[#7d8590] mt-0.5">{sub}</div>}
        </div>
        <div className="w-9 h-9 rounded-lg flex items-center justify-center" style={{ background: `${color}18`, border: `1px solid ${color}30` }}>
          <Icon size={16} style={{ color }} />
        </div>
      </div>
    </div>
  );
}

export default function Dashboard({ onNavigateToLogs }) {
  const { namespaces, loading: nsLoading, reload: reloadNs, source } = useNamespaces();
  const [selectedNs, setSelectedNs] = useState('');
  const { pods, loading: podLoading, reload: reloadPods } = usePods(selectedNs || namespaces[0]);

  const activePods    = pods.filter(p => p.status === 'Running').length;
  const pendingPods   = pods.filter(p => p.status === 'Pending').length;
  const errorPods     = pods.filter(p => ['Failed', 'CrashLoopBackOff'].includes(p.status)).length;
  const currentNs     = selectedNs || namespaces[0] || '—';

  const handleReload = () => { reloadNs(); reloadPods(); };

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold text-[#e6edf3]">Dashboard</h1>
          <p className="text-[#7d8590] text-sm mt-0.5">
            Cluster overview
            {source && <span className="ml-2 text-[10px] font-mono bg-[#21262d] px-1.5 py-0.5 rounded">{source}</span>}
          </p>
        </div>
        <button
          onClick={handleReload}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-[#7d8590] hover:text-[#e6edf3] bg-[#21262d] hover:bg-[#30363d] rounded-lg border border-[#30363d] transition-all"
        >
          <RefreshCw size={12} className={nsLoading ? 'animate-spin' : ''} />
          Refresh
        </button>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <StatCard icon={Layers}       label="Namespaces"   value={namespaces.length} color="#58a6ff" sub="total" />
        <StatCard icon={CheckCircle2} label="Running Pods" value={activePods}         color="#3fb950" sub={currentNs} />
        <StatCard icon={Clock}        label="Pending Pods" value={pendingPods}         color="#d29922" sub={currentNs} />
        <StatCard icon={AlertTriangle} label="Error Pods"  value={errorPods}          color="#f85149" sub={currentNs} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Namespaces */}
        <div className="bg-[#161b22] border border-[#21262d] rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-[#21262d] flex items-center gap-2">
            <Layers size={14} className="text-[#58a6ff]" />
            <span className="text-sm font-medium text-[#e6edf3]">Namespaces</span>
            <span className="ml-auto text-[11px] font-mono bg-[#21262d] text-[#7d8590] px-1.5 py-0.5 rounded">{namespaces.length}</span>
          </div>
          <div className="divide-y divide-[#21262d]">
            {nsLoading ? (
              <div className="px-4 py-8 text-center text-[#7d8590] text-sm">Loading…</div>
            ) : namespaces.map(ns => (
              <button
                key={ns}
                onClick={() => setSelectedNs(ns)}
                className={`w-full flex items-center gap-2.5 px-4 py-2.5 text-sm transition-colors ${
                  (selectedNs || namespaces[0]) === ns
                    ? 'bg-[#58a6ff]/5 text-[#58a6ff]'
                    : 'text-[#e6edf3] hover:bg-[#21262d]'
                }`}
              >
                <Server size={12} className="shrink-0 text-[#7d8590]" />
                <span className="font-mono text-xs">{ns}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Pods table */}
        <div className="lg:col-span-2 bg-[#161b22] border border-[#21262d] rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-[#21262d] flex items-center gap-2">
            <Box size={14} className="text-[#3fb950]" />
            <span className="text-sm font-medium text-[#e6edf3]">Pods</span>
            <span className="font-mono text-[11px] text-[#7d8590] ml-1">— {currentNs}</span>
            <span className="ml-auto text-[11px] font-mono bg-[#21262d] text-[#7d8590] px-1.5 py-0.5 rounded">{pods.length}</span>
          </div>

          {podLoading ? (
            <div className="py-12 text-center text-[#7d8590] text-sm">Loading pods…</div>
          ) : pods.length === 0 ? (
            <div className="py-12 text-center text-[#7d8590] text-sm">
              {currentNs ? 'No pods found' : 'Select a namespace'}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-[#21262d]">
                    {['Name', 'Status', 'Ready', 'Restarts', ''].map(h => (
                      <th key={h} className="px-4 py-2 text-left text-[#7d8590] font-medium">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#21262d]">
                  {pods.map(pod => (
                    <tr key={pod.name} className="hover:bg-[#21262d]/50 transition-colors">
                      <td className="px-4 py-2.5 font-mono text-[#e6edf3] max-w-[180px] truncate">{pod.name}</td>
                      <td className="px-4 py-2.5"><StatusBadge status={pod.status} /></td>
                      <td className="px-4 py-2.5 font-mono text-[#7d8590]">{pod.ready}</td>
                      <td className="px-4 py-2.5 font-mono text-[#7d8590]">
                        <span className={pod.restarts > 5 ? 'text-[#f85149]' : pod.restarts > 0 ? 'text-[#d29922]' : ''}>
                          {pod.restarts}
                        </span>
                      </td>
                      <td className="px-4 py-2.5">
                        <button
                          onClick={() => onNavigateToLogs(currentNs, pod.name)}
                          className="text-[10px] text-[#58a6ff] hover:text-[#79c0ff] font-medium transition-colors"
                        >
                          View logs →
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
