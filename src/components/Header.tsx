import React from 'react';
import {
  RotateCcw,
  Download,
  ShieldCheck,
  Cpu,
  Terminal,
  Code2,
  ExternalLink,
  Sparkles,
  BookOpen
} from 'lucide-react';
import { LearnerSessionState, LearnerTool, LLMModelId, LabTrack } from '../types';

interface HeaderProps {
  session: LearnerSessionState;
  tracks: LabTrack[];
  onUpdateSession: (updates: Partial<LearnerSessionState>) => void;
  onResetWorkspace: () => void;
  onExportLab: () => void;
  onOpenSkills: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  session,
  tracks,
  onUpdateSession,
  onResetWorkspace,
  onExportLab,
  onOpenSkills
}) => {
  const currentTrack = tracks.find(t => t.id === session.activeTrackId) || tracks[0];

  return (
    <header className="bg-slate-900 border-b border-slate-800 text-slate-100 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 shadow-md">
      {/* Brand & Platform */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-cyan-500 via-indigo-500 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-500/20 ring-1 ring-white/20">
            <Sparkles className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-bold text-base tracking-tight text-white">H9loop</span>
              <span className="bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 text-xs px-2 py-0.5 rounded-full font-medium">
                Code Coach
              </span>
            </div>
            <a
              href="https://www.h9loop.com"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[11px] text-slate-400 hover:text-cyan-400 flex items-center gap-1 transition-colors"
            >
              www.h9loop.com <ExternalLink className="w-2.5 h-2.5" />
            </a>
          </div>
        </div>

        <div className="hidden md:block h-6 w-px bg-slate-800 mx-1" />

        {/* Track Selector */}
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-400 font-medium hidden sm:inline">Track:</span>
          <select
            value={session.activeTrackId}
            onChange={(e) => {
              onUpdateSession({
                activeTrackId: e.target.value,
                currentStepIndex: 0
              });
            }}
            className="bg-slate-800 hover:bg-slate-750 text-slate-200 text-xs rounded-lg px-2.5 py-1.5 border border-slate-700 focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-colors cursor-pointer"
          >
            {tracks.map(t => (
              <option key={t.id} value={t.id}>
                {t.title} ({t.category})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Middle: Learner Tool & Model Badges */}
      <div className="flex items-center gap-2 flex-wrap">
        {/* Tool Selector */}
        <div className="flex items-center bg-slate-800/80 rounded-lg p-0.5 border border-slate-700/80">
          <span className="text-[11px] text-slate-400 px-2 font-medium flex items-center gap-1">
            <Code2 className="w-3 h-3 text-cyan-400" /> Tool:
          </span>
          {(['vscode', 'cursor', 'windsurf', 'terminal'] as LearnerTool[]).map((tool) => (
            <button
              key={tool}
              onClick={() => onUpdateSession({ currentTool: tool })}
              className={`text-xs px-2.5 py-1 rounded-md transition-all capitalize font-medium ${
                session.currentTool === tool
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-700/50'
              }`}
            >
              {tool === 'vscode' ? 'VS Code' : tool}
            </button>
          ))}
        </div>

        {/* Model Selector */}
        <div className="flex items-center bg-slate-800/80 rounded-lg px-2.5 py-1 border border-slate-700/80 gap-1.5">
          <Cpu className="w-3.5 h-3.5 text-purple-400" />
          <span className="text-[11px] text-slate-400 font-medium hidden lg:inline">Engine:</span>
          <select
            value={session.selectedModel}
            onChange={(e) => onUpdateSession({ selectedModel: e.target.value as LLMModelId })}
            className="bg-transparent text-xs text-slate-300 focus:outline-none cursor-pointer"
          >
            <option value="gemini-3.8-flash" className="bg-slate-800 text-slate-200">
              Gemini 3.8 Flash (Auto)
            </option>
            <option value="claude-3-5-sonnet" className="bg-slate-800 text-slate-200">
              Cursor (Claude 3.5 profile)
            </option>
            <option value="gpt-4o" className="bg-slate-800 text-slate-200">
              Windsurf (GPT-4o profile)
            </option>
            <option value="local-rule-engine" className="bg-slate-800 text-slate-200">
              Local Rule Engine (Offline)
            </option>
          </select>
        </div>
      </div>

      {/* Right Actions */}
      <div className="flex items-center gap-2">
        {/* Skills button */}
        <button
          onClick={onOpenSkills}
          className="flex items-center gap-1.5 text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 px-2.5 py-1.5 rounded-lg border border-slate-700 transition-colors font-medium"
          title="Browse 6 loaded H9loop Coach Skills"
        >
          <BookOpen className="w-3.5 h-3.5 text-emerald-400" />
          <span className="hidden sm:inline">Skills (6)</span>
        </button>

        {/* Safe Memory Badge */}
        <div className="hidden xl:flex items-center gap-1.5 text-xs text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-lg">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>Memory Synced</span>
        </div>

        {/* Export Lab */}
        <button
          onClick={onExportLab}
          className="flex items-center gap-1 text-xs text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 px-2.5 py-1.5 rounded-lg border border-slate-700 transition-colors"
          title="Download Lab workspace snapshot"
        >
          <Download className="w-3.5 h-3.5" />
          <span className="hidden md:inline">Export</span>
        </button>

        {/* Reset Workspace */}
        <button
          onClick={onResetWorkspace}
          className="flex items-center gap-1 text-xs text-rose-400 hover:text-rose-300 bg-rose-500/10 hover:bg-rose-500/20 px-2.5 py-1.5 rounded-lg border border-rose-500/20 transition-colors"
          title="Reset lab to initial state"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span className="hidden md:inline">Reset</span>
        </button>
      </div>
    </header>
  );
};
