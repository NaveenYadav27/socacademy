import React, { useEffect, useState } from 'react';
import { Play, Terminal, Database } from 'lucide-react';
import { apiFetch } from '../../api/client';
import { ToolWorkspaceShell } from '../../components/ToolWorkspaceShell';

export const PythonLabPage: React.FC = () => {
  const [ws, setWs] = useState<any>(null);
  const [selectedProjId, setSelectedProjId] = useState('siem_parser');
  const [code, setCode] = useState('');
  const [output, setOutput] = useState<any>(null);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    apiFetch('/tools/python/workspace').then((res) => {
      setWs(res);
      if (res.projects?.[0]) {
        setSelectedProjId(res.projects[0].id);
        setCode(res.projects[0].code);
      }
    });
  }, []);

  const selectProject = (id: string) => {
    setSelectedProjId(id);
    const p = ws?.projects?.find((x: any) => x.id === id);
    if (p) setCode(p.code);
    setOutput(null);
  };

  const runCode = async () => {
    setRunning(true);
    try {
      const res = await apiFetch('/tools/python/run', {
        method: 'POST',
        body: JSON.stringify({ code, projectId: selectedProjId }),
      });
      setOutput(res);
    } finally {
      setRunning(false);
    }
  };

  const activeProject = ws?.projects?.find((p: any) => p.id === selectedProjId);

  return (
    <ToolWorkspaceShell toolId="python" opsLink={{ to: '/analytics', label: 'Compare Metrics in SOC Analytics' }}>
      {!ws ? (
        <div className="p-6 text-xs text-slate-400">Initializing Python SOC Automation Sandbox...</div>
      ) : (
        <div className="space-y-4">
          <div className="soc-panel rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-1.5">
              <Database className="w-3.5 h-3.5 text-cyan-400" />
              <span className="text-slate-400">Preloaded Live Datasets:</span>
              {ws.preloadedDatasets.map((d: string) => (
                <span key={d} className="font-mono text-[10px] px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-cyan-300">{d}</span>
              ))}
            </div>
            <span className="font-mono text-[10px] text-emerald-400">{ws.sandboxNotice}</span>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
            {/* 7 Practical Projects Picker */}
            <div className="xl:col-span-4 soc-panel rounded-xl p-3 space-y-1.5">
              <div className="text-[11px] font-mono uppercase text-cyan-400 px-1 pb-1">7 Practical SOC Automation Projects</div>
              {ws.projects.map((p: any) => (
                <button
                  key={p.id}
                  onClick={() => selectProject(p.id)}
                  className={`w-full text-left p-2.5 rounded-lg border text-xs ${
                    selectedProjId === p.id ? 'bg-cyan-500/15 border-cyan-500/50 text-white' : 'bg-slate-900/75 border-slate-800 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <div className="font-bold">{p.title}</div>
                  <div className="text-[11px] text-slate-400 mt-0.5">{p.description}</div>
                </button>
              ))}
            </div>

            {/* Code Editor + Output Console */}
            <div className="xl:col-span-8 space-y-3">
              <div className="soc-panel rounded-xl p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-xs font-bold text-white">{activeProject?.title}</div>
                    <div className="text-[10px] font-mono text-slate-400">Dataset: {activeProject?.datasetUsed}</div>
                  </div>
                  <button
                    onClick={runCode}
                    disabled={running}
                    className="px-4 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-bold inline-flex items-center gap-1.5"
                  >
                    <Play className="w-3.5 h-3.5" /> {running ? 'Running...' : 'Run in Safe Sandbox'}
                  </button>
                </div>

                <textarea
                  rows={14}
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  spellCheck={false}
                  className="w-full p-3 rounded-lg bg-[#050912] border border-cyan-500/35 font-mono text-xs text-cyan-200 leading-relaxed focus:outline-none focus:border-cyan-400"
                />
              </div>

              <div className="soc-panel rounded-xl p-4 space-y-2">
                <div className="flex items-center justify-between text-[11px] font-mono">
                  <span className="text-cyan-400 flex items-center gap-1.5"><Terminal className="w-3.5 h-3.5" /> Sandbox Execution Output</span>
                  {output && (
                    <span className={output.ok ? 'text-emerald-400' : 'text-red-400'}>
                      {output.engine} · {output.durationMs}ms · {output.ok ? 'EXIT 0' : 'BLOCKED/ERR'}
                    </span>
                  )}
                </div>
                <pre className="p-3 rounded-lg bg-[#04070e] border border-slate-800 font-mono text-xs text-emerald-300 min-h-[120px] max-h-64 overflow-auto whitespace-pre-wrap">
                  {output
                    ? output.stdout || output.stderr || '(no output)'
                    : 'Click "Run in Safe Sandbox" to execute your Python SOC automation script against live SOC LEAD OS datasets.'}
                </pre>
              </div>
            </div>
          </div>
        </div>
      )}
    </ToolWorkspaceShell>
  );
};
