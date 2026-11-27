import React, { useState } from 'react';
import {
  ShieldCheck,
  History,
  FileCheck,
  LifeBuoy,
  RotateCcw,
  Clock,
  CheckCircle2,
  Lock,
  Database,
  ExternalLink
} from 'lucide-react';
import { FileBackup, InstructorEscalation, LearnerSessionState, StepAuditRecord } from '../types';

interface CoachMemoryViewProps {
  session: LearnerSessionState;
  onRestoreBackup: (backup: FileBackup) => void;
  onClearEscalation: (id: string) => void;
}

export const CoachMemoryView: React.FC<CoachMemoryViewProps> = ({
  session,
  onRestoreBackup,
  onClearEscalation
}) => {
  const [activeTab, setActiveTab] = useState<'session' | 'audit' | 'backups' | 'escalations'>('audit');

  return (
    <div className="h-full bg-slate-950 text-slate-200 flex flex-col">
      {/* Header Tabs */}
      <div className="p-4 bg-slate-900 border-b border-slate-800 flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-2">
          <Database className="w-4 h-4 text-purple-400" />
          <h2 className="text-sm font-bold text-white">Coach Memory & Governance (\`coach/\`)</h2>
        </div>

        <div className="flex items-center gap-1.5 bg-slate-950 p-1 rounded-xl border border-slate-800">
          <button
            onClick={() => setActiveTab('audit')}
            className={`text-xs px-3 py-1 rounded-lg font-medium transition-colors flex items-center gap-1.5 ${
              activeTab === 'audit'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <FileCheck className="w-3.5 h-3.5" />
            <span>Step Audits ({session.auditLog.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('backups')}
            className={`text-xs px-3 py-1 rounded-lg font-medium transition-colors flex items-center gap-1.5 ${
              activeTab === 'backups'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            <span>Backups ({session.backups.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('escalations')}
            className={`text-xs px-3 py-1 rounded-lg font-medium transition-colors flex items-center gap-1.5 ${
              activeTab === 'escalations'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <LifeBuoy className="w-3.5 h-3.5" />
            <span>Escalations ({session.escalations.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('session')}
            className={`text-xs px-3 py-1 rounded-lg font-medium transition-colors flex items-center gap-1.5 ${
              activeTab === 'session'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Lock className="w-3.5 h-3.5" />
            <span>Session JSON</span>
          </button>
        </div>
      </div>

      {/* Content Area */}
      <div className="flex-1 overflow-y-auto p-5">
        {activeTab === 'audit' && (
          <div className="max-w-3xl mx-auto space-y-4">
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 text-xs text-slate-300">
              <span className="font-semibold text-emerald-400 block mb-1">
                Autonomy Rule: "Log and surface for review after every completed step"
              </span>
              Every time a step is passed and verified, an immutable audit record is permanently written to Coach persistent memory.
            </div>

            {session.auditLog.length === 0 ? (
              <div className="text-center py-12 text-slate-500 text-xs">
                No completed step audits recorded yet. Complete Step 1 and run validator to see your milestone review!
              </div>
            ) : (
              session.auditLog.map((record) => (
                <div
                  key={record.id}
                  className="bg-slate-900 border border-emerald-500/30 rounded-2xl p-4 space-y-3 shadow-md"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      <h3 className="font-bold text-sm text-white">{record.stepTitle}</h3>
                    </div>
                    <span className="text-[11px] text-slate-500 font-mono">
                      {new Date(record.completedAt).toLocaleString()}
                    </span>
                  </div>

                  <p className="text-xs text-slate-300 italic bg-slate-950 p-2.5 rounded-lg border border-slate-850">
                    "{record.coachFeedback}"
                  </p>

                  <div className="text-xs space-y-1">
                    <span className="text-[10px] uppercase font-semibold text-slate-400 block">
                      Passed Validations:
                    </span>
                    {record.checksPassed.map((chk, i) => (
                      <div key={i} className="text-emerald-300 font-mono text-[11px] pl-2 border-l border-emerald-500/40">
                        {chk}
                      </div>
                    ))}
                  </div>

                  <div className="text-[10px] text-slate-500 font-mono">
                    Files touched: {record.filesTouched.join(', ')}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'backups' && (
          <div className="max-w-3xl mx-auto space-y-4">
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 text-xs text-slate-300">
              <span className="font-semibold text-indigo-400 block mb-1">
                Autonomy Rule: "Back up files before changing them"
              </span>
              Automatic snapshots are archived in <code className="text-cyan-300">coach/backups/</code> before any file change in <code className="text-cyan-300">lab/</code>. You can restore any snapshot at any time.
            </div>

            {session.backups.length === 0 ? (
              <div className="text-center py-12 text-slate-500 text-xs">
                No snapshots yet. As you edit files or apply drafts, automatic backups will be preserved here.
              </div>
            ) : (
              session.backups.map((b) => (
                <div
                  key={b.id}
                  className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-2 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-indigo-300 font-semibold">{b.originalPath}</span>
                    <span className="text-[10px] text-slate-500 font-mono">
                      {new Date(b.timestamp).toLocaleString()}
                    </span>
                  </div>
                  <div className="text-slate-400 text-xs">Reason: {b.reason}</div>
                  <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-850 font-mono text-[11px] text-slate-300 max-h-32 overflow-y-auto">
                    <pre>{b.content.slice(0, 300)}{b.content.length > 300 ? '...' : ''}</pre>
                  </div>
                  <div className="flex justify-end">
                    <button
                      onClick={() => onRestoreBackup(b)}
                      className="text-xs bg-indigo-600 hover:bg-indigo-500 text-white px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1 font-medium"
                    >
                      <RotateCcw className="w-3.5 h-3.5" /> Revert File to this Version
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'escalations' && (
          <div className="max-w-3xl mx-auto space-y-4">
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 text-xs text-slate-300">
              <span className="font-semibold text-rose-400 block mb-1">
                Autonomy Rule: "If uncertain, ask learner; if still unsure, escalate to instructor"
              </span>
              When blocked or when high-level human review is needed, the coach creates an escalation ticket in <code className="text-cyan-300">coach/escalation_log.json</code>.
            </div>

            {session.escalations.length === 0 ? (
              <div className="text-center py-12 text-slate-500 text-xs">
                No active escalations. Everything is running smoothly!
              </div>
            ) : (
              session.escalations.map((esc) => (
                <div
                  key={esc.id}
                  className="bg-slate-900 border border-rose-500/30 rounded-2xl p-4 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-rose-300 font-bold text-xs">{esc.id}</span>
                    <span className="text-[10px] text-slate-500 font-mono">
                      {new Date(esc.timestamp).toLocaleString()}
                    </span>
                  </div>
                  <p className="text-xs text-white font-medium">Question: "{esc.learnerQuestion}"</p>
                  <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-850 text-xs text-slate-300">
                    <div className="text-slate-400 text-[10px] uppercase font-semibold mb-1">Context Summary:</div>
                    {esc.contextSummary}
                  </div>
                  <div className="text-xs text-emerald-300 italic">
                    Instructor Resolution: {esc.instructorResponse}
                  </div>
                  <div className="flex justify-end">
                    <button
                      onClick={() => onClearEscalation(esc.id)}
                      className="text-xs text-slate-400 hover:text-white px-2.5 py-1 bg-slate-800 rounded-lg"
                    >
                      Dismiss / Mark Resolved
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'session' && (
          <div className="max-w-3xl mx-auto space-y-3">
            <div className="text-xs text-slate-400">
              Live serialized state from <code className="text-purple-300 font-mono">coach/session_state.json</code> (Zero PII stored):
            </div>
            <pre className="bg-slate-900 p-4 rounded-2xl border border-slate-800 text-xs font-mono text-cyan-300 overflow-x-auto leading-relaxed">
              {JSON.stringify(session, null, 2)}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
};
