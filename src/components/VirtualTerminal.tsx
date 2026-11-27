import React, { useState, useRef, useEffect } from 'react';
import { Terminal as TerminalIcon, ShieldAlert, Play, Trash2 } from 'lucide-react';
import { LabFile, RiskyCommand } from '../types';
import { evaluateCommandRisk } from '../services/coachEngine';

interface VirtualTerminalProps {
  files: LabFile[];
  onTriggerRiskyApproval: (command: RiskyCommand) => void;
  onRunValidator: () => void;
}

export const VirtualTerminal: React.FC<VirtualTerminalProps> = ({
  files,
  onTriggerRiskyApproval,
  onRunValidator
}) => {
  const [history, setHistory] = useState<Array<{ text: string; type: 'cmd' | 'out' | 'err' | 'warn' }>>([
    { text: 'H9loop Virtual Lab Terminal v1.0.0', type: 'out' },
    { text: 'Working directory: /workspace/lab', type: 'out' },
    { text: 'Type "help" for available lab commands, or run "npm test".', type: 'out' }
  ]);
  const [cmdInput, setCmdInput] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [history]);

  const handleCommand = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = cmdInput.trim();
    if (!raw) return;

    setCmdInput('');
    setHistory(prev => [...prev, { text: `$ ${raw}`, type: 'cmd' }]);

    const cmd = raw.toLowerCase();

    // Check risky command
    const risk = evaluateCommandRisk(raw);
    if (risk.isRisky) {
      setHistory(prev => [
        ...prev,
        {
          text: `⚠️ Risky command detected: "${raw}". Autonomy Rule: Human approval required before risky commands.`,
          type: 'warn'
        },
        {
          text: `Sent confirmation request to H9loop Code Coach in the chat pane.`,
          type: 'out'
        }
      ]);

      const riskyCommand: RiskyCommand = {
        id: `term-cmd-${Date.now()}`,
        command: raw,
        explanation: risk.explanation,
        riskLevel: risk.riskLevel,
        impact: 'Will mutate filesystem or shell state.',
        status: 'pending',
        timestamp: Date.now()
      };

      onTriggerRiskyApproval(riskyCommand);
      return;
    }

    // Handle common commands
    if (cmd === 'clear') {
      setHistory([]);
      return;
    }

    if (cmd === 'help') {
      setHistory(prev => [
        ...prev,
        { text: 'Available commands in H9loop lab sandbox:', type: 'out' },
        { text: '  ls, dir                   List files in lab/', type: 'out' },
        { text: '  cat <file>                Display file contents', type: 'out' },
        { text: '  npm test, tsx validator   Run step verification suite', type: 'out' },
        { text: '  npm run dev, node index   Execute lab entrypoint', type: 'out' },
        { text: '  pwd                       Show current working directory', type: 'out' },
        { text: '  clear                     Clear terminal output', type: 'out' }
      ]);
      return;
    }

    if (cmd === 'pwd') {
      setHistory(prev => [...prev, { text: '/workspace/lab', type: 'out' }]);
      return;
    }

    if (cmd === 'ls' || cmd === 'dir' || cmd === 'ls -la') {
      const labList = files
        .filter(f => !f.isCoachFile)
        .map(f => `  ${f.path.replace('lab/', '')}\t(${f.language})`)
        .join('\n');
      setHistory(prev => [
        ...prev,
        { text: `total ${files.filter(f => !f.isCoachFile).length}\n${labList}`, type: 'out' }
      ]);
      return;
    }

    if (cmd.startsWith('cat ')) {
      const target = raw.replace(/^cat\s+/, '').trim();
      const cleanTarget = target.startsWith('lab/') ? target : `lab/${target}`;
      const found = files.find(f => f.path === cleanTarget || f.name === target);
      if (found) {
        setHistory(prev => [...prev, { text: found.content, type: 'out' }]);
      } else {
        setHistory(prev => [...prev, { text: `cat: ${target}: No such file in lab/`, type: 'err' }]);
      }
      return;
    }

    if (cmd === 'npm test' || cmd.includes('validator')) {
      setHistory(prev => [
        ...prev,
        { text: '> h9loop-learner-lab@1.0.0 test', type: 'out' },
        { text: '> tsx src/validator.ts', type: 'out' },
        { text: 'Executing H9loop lab validator suite...', type: 'out' }
      ]);
      onRunValidator();
      return;
    }

    if (cmd === 'npm run dev' || cmd.includes('node') || cmd.includes('index.ts')) {
      const indexFile = files.find(f => f.path === 'lab/src/index.ts');
      if (indexFile) {
        setHistory(prev => [
          ...prev,
          { text: '> tsx lab/src/index.ts', type: 'out' },
          { text: '🚀 H9loop Workspace Initialized successfully!', type: 'out' },
          { text: 'Ready to build and refine code with H9loop Code Coach.', type: 'out' }
        ]);
      } else {
        setHistory(prev => [
          ...prev,
          { text: 'Error: Cannot find module lab/src/index.ts', type: 'err' }
        ]);
      }
      return;
    }

    setHistory(prev => [
      ...prev,
      { text: `command not found: ${raw}. Type "help" for supported commands.`, type: 'err' }
    ]);
  };

  return (
    <div className="h-full bg-slate-950 text-slate-100 flex flex-col font-mono text-xs">
      <div className="p-3 bg-slate-900 border-b border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <TerminalIcon className="w-4 h-4 text-emerald-400" />
          <span className="font-semibold text-white">Lab Interactive Terminal (\`lab/\`)</span>
        </div>
        <button
          onClick={() => setHistory([])}
          className="text-[11px] text-slate-400 hover:text-white px-2 py-0.5 rounded bg-slate-800"
          title="Clear Terminal"
        >
          Clear
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-1.5 selection:bg-indigo-600/50">
        {history.map((line, i) => (
          <div
            key={i}
            className={`whitespace-pre-wrap leading-relaxed ${
              line.type === 'cmd'
                ? 'text-cyan-300 font-semibold'
                : line.type === 'err'
                ? 'text-rose-400'
                : line.type === 'warn'
                ? 'text-amber-300 font-semibold'
                : 'text-slate-300'
            }`}
          >
            {line.text}
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={handleCommand} className="p-3 bg-slate-900 border-t border-slate-800 flex items-center gap-2">
        <span className="text-emerald-400 font-bold select-none">$</span>
        <input
          type="text"
          value={cmdInput}
          onChange={(e) => setCmdInput(e.target.value)}
          placeholder="Run commands (e.g. npm test, ls, cat package.json)..."
          className="flex-1 bg-transparent text-white focus:outline-none placeholder:text-slate-600 font-mono text-xs"
        />
      </form>
    </div>
  );
};
