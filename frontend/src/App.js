import React, { useState } from 'react';
import Sidebar from './components/Sidebar';
import Dashboard from './pages/Dashboard';
import LogViewer from './pages/LogViewer';

export default function App() {
  const [page, setPage] = useState('dashboard');
  const [logContext, setLogContext] = useState({ namespace: '', pod: '' });

  const navigateToLogs = (namespace, pod) => {
    setLogContext({ namespace, pod });
    setPage('logs');
  };

  return (
    <div className="flex min-h-screen bg-[#0d1117] text-[#e6edf3]">
      <Sidebar page={page} setPage={setPage} />
      <main className="flex-1 overflow-auto">
        {page === 'dashboard' && (
          <Dashboard onNavigateToLogs={navigateToLogs} />
        )}
        {page === 'logs' && (
          <LogViewer
            initialNamespace={logContext.namespace}
            initialPod={logContext.pod}
          />
        )}
      </main>
    </div>
  );
}
