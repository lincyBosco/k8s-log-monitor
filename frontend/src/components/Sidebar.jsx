import React from 'react';
import { LayoutDashboard, ScrollText, Server, ChevronRight } from 'lucide-react';

const NAV = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'logs',      label: 'Log Viewer', icon: ScrollText },
];

export default function Sidebar({ page, setPage }) {
  return (
    <aside className="w-56 min-h-screen bg-[#161b22] border-r border-[#21262d] flex flex-col">
      {/* Logo */}
      <div className="flex items-center gap-2.5 px-5 py-4 border-b border-[#21262d]">
        <div className="w-7 h-7 rounded bg-[#58a6ff]/10 border border-[#58a6ff]/30 flex items-center justify-center">
          <Server size={14} className="text-[#58a6ff]" />
        </div>
        <div>
          <div className="text-sm font-semibold text-[#e6edf3] leading-none">K8s Monitor</div>
          <div className="text-[10px] text-[#7d8590] mt-0.5 font-mono">v1.0.0</div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 p-3 space-y-0.5">
        {NAV.map(({ id, label, icon: Icon }) => {
          const active = page === id;
          return (
            <button
              key={id}
              onClick={() => setPage(id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 group ${
                active
                  ? 'bg-[#58a6ff]/10 text-[#58a6ff] border border-[#58a6ff]/20'
                  : 'text-[#7d8590] hover:text-[#e6edf3] hover:bg-[#21262d]'
              }`}
            >
              <Icon size={15} />
              <span className="flex-1 text-left">{label}</span>
              {active && <ChevronRight size={13} className="opacity-60" />}
            </button>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="px-5 py-3 border-t border-[#21262d]">
        <div className="text-[10px] text-[#7d8590] font-mono">kubernetes • minikube</div>
      </div>
    </aside>
  );
}
