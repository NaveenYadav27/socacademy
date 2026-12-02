import React, { useState, useRef, useEffect } from 'react';
import { Terminal, Play, Trash2 } from 'lucide-react';
import { apiFetch } from '../../api/client';
import { ToolWorkspaceShell } from '../../components/ToolWorkspaceShell';

const QUICK_COMMANDS = [
  'help',
  'grep "Failed" /var/log/auth.log',
  'grep "Accepted" /var/log/auth.log',
  'ps aux',
  'ss -tulpn',
  'ip addr',
  'cat /etc/passwd',
  'cat /etc/crontab',
  'systemctl list-units',
  'journalctl -u sshd',
  'ls -la /tmp',
  'find / -name "*miner*"',
  'awk -F: "{print $1 $7}" /etc/passwd',
];

export const LinuxLabPage: React.FC = () => {
  const [cwd, setCwd] = useState('/var/log');
  const [input, setInput] = useState('');
  const [history, setHistory] = useState<{ cmd: string; cwd: string; output: string }[]>([
    {
      cmd: 'whoami && pwd',
      cwd: '/var/log',
      output: 'Connected to simulated Linux production bastion: prod-bastion-01.corp.meridian (10.42.18.10)\nSCENARIO: SSH brute force + rogue account creation + hidden C2 process detected.\nType `help` or click a triage command above to begin forensic investigation.',
    },
  ]);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [history]);

  const runCmd = async (cmdOverride?: string) => {
    const cmd = (cmdOverride !== undefined ? cmdOverride : input).trim();
    if (!cmd) return;
    if (cmd === 'clear') {
      setHistory([]);
      setInput('');
      return;
    }
    const res = await apiFetch('/tools/linux/exec', {
      method: 'POST',
      body: JSON.stringify({ command: cmd, cwd }),
    });
    setHistory((prev) => [...prev, { cmd, cwd, output: res.output }]);
    setCwd(res.cwd);
    setInput('');
  };

  return (
    <ToolWorkspaceShell toolId="linux" opsLink={{ to: '/tools', label: 'Link with Scenario 4 (Compromised Linux)' }}>
      <div className="space-y-3">
        {/* Quick Triage Command Palette */}
        <div className="soc-panel rounded-xl p-3 space-y-2">
          <div className="flex items-center justify-between text-[11px] font-mono text-cyan-400">
            <span>Quick SOC Linux Forensics Commands (17+ Commands Supported + Pipes)</span>
            <button onClick={() => setHistory([])} className="text-slate-400 hover:text-white inline-flex items-center gap-1">
              <Trash2 className="w-3 h-3" /> Clear
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {QUICK_COMMANDS.map((q) => (
              <button
                key={q}
                onClick={() => runCmd(q)}
                className="text-[11px] font-mono px-2 py-1 rounded bg-slate-900 hover:bg-cyan-500/20 text-cyan-300 border border-slate-700"
              >
                {q}
              </button>
            ))}
          </div>
        </div>

        {/* Interactive Browser Terminal */}
        <div className="rounded-xl bg-[#040810] border border-cyan-500/40 overflow-hidden shadow-2xl">
          <div className="px-4 py-2 bg-[#0a1222] border-b border-slate-800 flex items-center justify-between text-xs font-mono">
            <span className="text-emerald-400 flex items-center gap-2">
              <Terminal className="w-4 h-4" /> soc-lead@prod-bastion-01:{cwd}$
            </span>
            <span className="text-[10px] text-slate-400">SIMULATED SANDBOX BASTION (10.42.18.10)</span>
          </div>

          <div className="p-4 h-[420px] overflow-y-auto font-mono text-xs space-y-3">
            {history.map((item, idx) => (
              <div key={idx} className="space-y-1">
                <div className="text-cyan-400">
                  <span className="text-emerald-400">soc-lead@prod-bastion-01</span>:<span className="text-blue-400">{item.cwd}</span>$ {item.cmd}
                </div>
                {item.output && (
                  <pre className="text-slate-200 whitespace-pre-wrap pl-2 border-l border-slate-800 leading-relaxed">
                    {item.output}
                  </pre>
                )}
              </div>
            ))}
            <div ref={endRef} />
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              runCmd();
            }}
            className="p-3 bg-[#080f1d] border-t border-slate-800 flex items-center gap-2"
          >
            <span className="font-mono text-xs text-emerald-400 shrink-0">{cwd}$</span>
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Enter Linux command (ls, cd, cat, grep, awk, sed, find, ps, top, ss, netstat, ip, journalctl, systemctl, chmod, chown, useradd, passwd)..."
              className="flex-1 bg-transparent font-mono text-xs text-white focus:outline-none"
            />
            <button type="submit" className="px-3 py-1.5 rounded bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold inline-flex items-center gap-1">
              <Play className="w-3 h-3" /> Exec
            </button>
          </form>
        </div>
      </div>
    </ToolWorkspaceShell>
  );
};
