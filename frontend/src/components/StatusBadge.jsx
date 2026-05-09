import React from 'react';

const STATUS_STYLES = {
  Running:            'bg-[#3fb950]/10 text-[#3fb950] border-[#3fb950]/20',
  Pending:            'bg-[#d29922]/10 text-[#d29922] border-[#d29922]/20',
  Failed:             'bg-[#f85149]/10 text-[#f85149] border-[#f85149]/20',
  CrashLoopBackOff:   'bg-[#f85149]/10 text-[#f85149] border-[#f85149]/20',
  Succeeded:          'bg-[#58a6ff]/10 text-[#58a6ff] border-[#58a6ff]/20',
  Unknown:            'bg-[#7d8590]/10 text-[#7d8590] border-[#7d8590]/20',
};

const DOT_COLORS = {
  Running:            'bg-[#3fb950]',
  Pending:            'bg-[#d29922]',
  Failed:             'bg-[#f85149]',
  CrashLoopBackOff:   'bg-[#f85149]',
  Succeeded:          'bg-[#58a6ff]',
  Unknown:            'bg-[#7d8590]',
};

export default function StatusBadge({ status }) {
  const style = STATUS_STYLES[status] || STATUS_STYLES.Unknown;
  const dot   = DOT_COLORS[status]   || DOT_COLORS.Unknown;
  const pulse = status === 'Running';

  return (
    <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-mono font-medium border ${style}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${dot} ${pulse ? 'pulse-dot' : ''}`} />
      {status}
    </span>
  );
}
