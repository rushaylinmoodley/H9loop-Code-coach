import React, { useState, useRef, useEffect } from 'react';
import {
  Send,
  Sparkles,
  Bot,
  User,
  Wrench,
  AlertTriangle,
  FileCode,
  CheckCircle2,
  XCircle,
  HelpCircle,
  ShieldAlert,
  ChevronDown,
  ChevronUp,
  RefreshCw,
  Lightbulb,
  ArrowRight,
  LifeBuoy
} from 'lucide-react';
import {
  ChatMessage,
  FileDraft,
  RiskyCommand,
  ToolCall,
  LearnerSessionState,
  LabTrackStep
} from '../types';
import { computeDiff } from '../services/coachEngine';

interface CoachChatProps {
  messages: ChatMessage[];
  session: LearnerSessionState;
  activeStep: LabTrackStep;
  isThinking: boolean;
  onSendMessage: (text: string) => void;
  onApplyDraft: (draft: FileDraft) => void;
  onRejectDraft: (draftId: string) => void;
  onApproveRiskyCommand: (command: RiskyCommand) => void;
  onRejectRiskyCommand: (commandId: string) => void;
  onRequestHint: (level?: 1 | 2 | 3) => void;
  onRunValidator: () => void;
  onInspectWorkspace: () => void;
  onEscalate: () => void;
}

export const CoachChat: React.FC<CoachChatProps> = ({
  messages,
  session,
  activeStep,
  isThinking,
  onSendMessage,
  onApplyDraft,
  onRejectDraft,
  onApproveRiskyCommand,
  onRejectRiskyCommand,
  onRequestHint,
  onRunValidator,
  onInspectWorkspace,
  onEscalate
}) => {
  const [inputText, setInputText] = useState('');
  const [expandedTools, setExpandedTools] = useState<Record<string, boolean>>({});
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isThinking]);

  const toggleTool = (toolId: string) => {
    setExpandedTools(prev => ({ ...prev, [toolId]: !prev[toolId] }));
  };

  const handleSend = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!inputText.trim() || isThinking) return;
    onSendMessage(inputText);
    setInputText('');
  };

  // Check for potential API key in current input text to alert user
  const hasPotentialKey = /["'][A-Za-z0-9_-]{28,}["']/.test(inputText) &&
    !inputText.includes('YOUR_') && !inputText.includes('placeholder');

  return (
    <div className="flex flex-col h-full bg-slate-950 text-slate-100 border-r border-slate-800">
      {/* Top Coach Header Banner */}
      <div className="px-4 py-3 bg-slate-900/90 border-b border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="relative">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-indigo-500 to-purple-600 flex items-center justify-center text-white shadow-md">
              <Bot className="w-4 h-4" />
            </div>
            <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-emerald-500 border-2 border-slate-900 rounded-full" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-white flex items-center gap-1.5">
              H9loop Code Coach
              <span className="text-[10px] font-normal text-indigo-400 bg-indigo-500/10 border border-indigo-500/20 px-1.5 py-0.2 rounded">
                Active Mentor
              </span>
            </h2>
            <p className="text-[11px] text-slate-400">
              Guiding step-by-step • Safe drafting • Progressive hints
            </p>
          </div>
        </div>

        {/* Quick Tools */}
        <div className="flex items-center gap-1.5">
          <button
            onClick={onRunValidator}
            className="text-xs bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 border border-indigo-500/30 px-2.5 py-1 rounded-md transition-colors flex items-center gap-1 font-medium"
            title="Run Validator tool on current step"
          >
            <CheckCircle2 className="w-3.5 h-3.5 text-indigo-400" />
            <span className="hidden sm:inline">Validate</span>
          </button>
          <button
            onClick={() => onRequestHint(1)}
            className="text-xs bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/30 px-2 py-1 rounded-md transition-colors flex items-center gap-1 font-medium"
            title="Request Progressive Hint"
          >
            <Lightbulb className="w-3.5 h-3.5 text-amber-400" />
            <span className="hidden sm:inline">Hint</span>
          </button>
          <button
            onClick={onEscalate}
            className="text-xs bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 px-2 py-1 rounded-md transition-colors flex items-center gap-1 font-medium"
            title="Escalate to Instructor"
          >
            <LifeBuoy className="w-3.5 h-3.5 text-rose-400" />
            <span className="hidden sm:inline">Escalate</span>
          </button>
        </div>
      </div>

      {/* Messages Scroll Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
          >
            {/* Header / Avatar */}
            <div className="flex items-center gap-1.5 mb-1 px-1 text-[11px] text-slate-400">
              {msg.role === 'user' ? (
                <>
                  <span>You ({session.currentTool})</span>
                  <User className="w-3 h-3 text-cyan-400" />
                </>
              ) : (
                <>
                  <Sparkles className="w-3 h-3 text-indigo-400" />
                  <span className="font-medium text-indigo-300">H9loop Code Coach</span>
                </>
              )}
              <span className="text-slate-600">•</span>
              <span className="text-[10px] text-slate-500">
                {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>

            {/* Bubble */}
            <div
              className={`rounded-2xl px-4 py-3 max-w-[92%] sm:max-w-[85%] text-sm leading-relaxed shadow-sm ${
                msg.role === 'user'
                  ? 'bg-gradient-to-r from-cyan-600 to-indigo-600 text-white rounded-tr-sm'
                  : 'bg-slate-900 border border-slate-800 text-slate-200 rounded-tl-sm'
              }`}
            >
              {/* Message text with basic markdown formatting */}
              <div className="prose prose-invert prose-sm max-w-none space-y-2 break-words">
                {renderFormattedText(msg.content)}
              </div>

              {/* Tool Execution Callouts */}
              {msg.toolCalls && msg.toolCalls.length > 0 && (
                <div className="mt-3 pt-3 border-t border-slate-800/80 space-y-2">
                  <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                    <Wrench className="w-3 h-3 text-indigo-400" /> Tools Executed ({msg.toolCalls.length})
                  </div>
                  {msg.toolCalls.map((t) => (
                    <div
                      key={t.id}
                      className="bg-slate-950/80 rounded-lg border border-slate-800 p-2 text-xs"
                    >
                      <button
                        onClick={() => toggleTool(t.id)}
                        className="w-full flex items-center justify-between text-left font-mono font-medium text-indigo-300 hover:text-indigo-200"
                      >
                        <span className="flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                          {t.name}()
                        </span>
                        {expandedTools[t.id] ? (
                          <ChevronUp className="w-3.5 h-3.5 text-slate-400" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                        )}
                      </button>

                      {expandedTools[t.id] && (
                        <div className="mt-2 pt-2 border-t border-slate-800/60 font-mono text-[11px] text-slate-300 space-y-1">
                          <div className="text-slate-400">Arguments:</div>
                          <pre className="bg-slate-900 p-2 rounded overflow-x-auto text-emerald-300">
                            {JSON.stringify(t.args, null, 2)}
                          </pre>
                          {t.result && (
                            <>
                              <div className="text-slate-400 mt-1">Output Result:</div>
                              <pre className="bg-slate-900 p-2 rounded overflow-x-auto text-cyan-300">
                                {JSON.stringify(t.result, null, 2)}
                              </pre>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* Progressive Hint Card */}
              {msg.hint && (
                <div className="mt-3 bg-amber-500/10 border border-amber-500/30 rounded-xl p-3 text-amber-200 text-xs">
                  <div className="flex items-center justify-between font-semibold mb-1">
                    <span className="flex items-center gap-1.5 text-amber-300">
                      <Lightbulb className="w-4 h-4 text-amber-400" /> Level {msg.hint.level} Hint: {msg.hint.topic}
                    </span>
                    {msg.hint.level < 3 && (
                      <button
                        onClick={() => onRequestHint((msg.hint!.level + 1) as 2 | 3)}
                        className="text-[11px] bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 px-2 py-0.5 rounded transition-colors flex items-center gap-1"
                      >
                        Level {msg.hint.level + 1} Hint <ArrowRight className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                  <p className="italic text-slate-300">{msg.hint.text}</p>
                </div>
              )}

              {/* File Draft Review Card (Always draft before acting on file changes) */}
              {msg.draft && (
                <div className="mt-3 bg-slate-950 border border-indigo-500/40 rounded-xl p-3.5 shadow-md">
                  <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-800">
                    <div className="flex items-center gap-2">
                      <FileCode className="w-4 h-4 text-indigo-400" />
                      <span className="font-mono font-medium text-xs text-indigo-200">
                        {msg.draft.path}
                      </span>
                      <span className="text-[10px] bg-indigo-500/20 text-indigo-300 px-1.5 py-0.5 rounded uppercase font-semibold">
                        Draft Proposed
                      </span>
                    </div>
                    <span className="text-[10px] text-slate-400">
                      Backup to coach/backups/ will occur on apply
                    </span>
                  </div>

                  <p className="text-xs text-slate-300 mb-2.5">
                    {msg.draft.description}
                  </p>

                  {/* Diff Box */}
                  <div className="bg-slate-900 rounded-lg border border-slate-800 p-2 font-mono text-[11px] max-h-56 overflow-y-auto space-y-0.5 mb-3">
                    {computeDiff(msg.draft.originalContent, msg.draft.proposedContent).map((diffLine, idx) => (
                      <div
                        key={idx}
                        className={`px-1.5 py-0.5 rounded ${
                          diffLine.type === 'added'
                            ? 'bg-emerald-950/60 text-emerald-300 border-l-2 border-emerald-500'
                            : diffLine.type === 'removed'
                            ? 'bg-rose-950/60 text-rose-300 border-l-2 border-rose-500 line-through opacity-70'
                            : 'text-slate-400'
                        }`}
                      >
                        <span className="select-none inline-block w-4 text-slate-600">
                          {diffLine.type === 'added' ? '+' : diffLine.type === 'removed' ? '-' : ' '}
                        </span>
                        {diffLine.line}
                      </div>
                    ))}
                  </div>

                  {/* Draft Actions */}
                  {msg.draft.status === 'pending' ? (
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => onRejectDraft(msg.draft!.id)}
                        className="text-xs px-3 py-1.5 rounded-lg border border-slate-700 text-slate-300 hover:bg-slate-800 transition-colors flex items-center gap-1"
                      >
                        <XCircle className="w-3.5 h-3.5 text-slate-400" /> Decline
                      </button>
                      <button
                        onClick={() => onApplyDraft(msg.draft!)}
                        className="text-xs px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-medium transition-colors flex items-center gap-1.5 shadow-md shadow-emerald-900/30"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Approve & Apply to lab/
                      </button>
                    </div>
                  ) : (
                    <div className="text-right text-xs font-medium text-emerald-400 flex items-center justify-end gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Draft Applied (Backed up in coach/backups/)
                    </div>
                  )}
                </div>
              )}

              {/* Risky Command Approval Card (Require human approval before risky commands) */}
              {msg.riskyCommand && (
                <div className="mt-3 bg-slate-950 border border-amber-500/50 rounded-xl p-3.5 shadow-lg">
                  <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-800">
                    <div className="flex items-center gap-2">
                      <ShieldAlert className="w-4 h-4 text-amber-400" />
                      <span className="font-semibold text-xs text-amber-300">
                        Human Approval Required
                      </span>
                    </div>
                    <span className={`text-[10px] px-2 py-0.5 rounded font-bold uppercase tracking-wider ${
                      msg.riskyCommand.riskLevel === 'critical'
                        ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                        : msg.riskyCommand.riskLevel === 'high'
                        ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                        : 'bg-yellow-500/20 text-yellow-300 border border-yellow-500/40'
                    }`}>
                      {msg.riskyCommand.riskLevel} Risk
                    </span>
                  </div>

                  <div className="bg-slate-900 p-2.5 rounded-lg border border-slate-800 font-mono text-xs text-amber-200 mb-2">
                    <code>$ {msg.riskyCommand.command}</code>
                  </div>

                  <p className="text-xs text-slate-300 mb-3">
                    {msg.riskyCommand.explanation}
                  </p>

                  {msg.riskyCommand.status === 'pending' ? (
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => onRejectRiskyCommand(msg.riskyCommand!.id)}
                        className="text-xs px-3 py-1.5 rounded-lg border border-slate-700 text-slate-300 hover:bg-slate-800 transition-colors"
                      >
                        Reject Command
                      </button>
                      <button
                        onClick={() => onApproveRiskyCommand(msg.riskyCommand!)}
                        className="text-xs px-3.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-medium transition-colors flex items-center gap-1.5 shadow-md shadow-amber-900/30"
                      >
                        <AlertTriangle className="w-3.5 h-3.5" /> Authorize & Execute
                      </button>
                    </div>
                  ) : (
                    <div className="text-right text-xs font-medium text-slate-400">
                      Status: {msg.riskyCommand.status}
                    </div>
                  )}
                </div>
              )}

              {/* Step Audit Badge Card */}
              {msg.auditRecord && (
                <div className="mt-3 bg-emerald-950/40 border border-emerald-500/30 rounded-xl p-3 text-emerald-200 text-xs">
                  <div className="flex items-center gap-1.5 font-semibold text-emerald-300 mb-1">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Step Audit Stamp Recorded
                  </div>
                  <p className="text-slate-300">{msg.auditRecord.coachFeedback}</p>
                  <div className="mt-2 text-[10px] text-slate-400 font-mono">
                    Logged to coach/audit_log.json at {new Date(msg.auditRecord.completedAt).toLocaleTimeString()}
                  </div>
                </div>
              )}

              {/* Escalation Ticket Card */}
              {msg.escalation && (
                <div className="mt-3 bg-rose-950/40 border border-rose-500/30 rounded-xl p-3 text-rose-200 text-xs">
                  <div className="flex items-center justify-between font-semibold text-rose-300 mb-1">
                    <span className="flex items-center gap-1.5">
                      <LifeBuoy className="w-4 h-4 text-rose-400" /> Instructor Escalation Ticket
                    </span>
                    <span className="text-[10px] font-mono bg-rose-500/20 px-1.5 py-0.5 rounded">
                      {msg.escalation.id}
                    </span>
                  </div>
                  <p className="text-slate-300 mb-2">{msg.escalation.contextSummary}</p>
                  <p className="text-xs text-rose-200/90 italic">
                    Mentor note: {msg.escalation.instructorResponse}
                  </p>
                </div>
              )}
            </div>
          </div>
        ))}

        {/* Thinking Indicator */}
        {isThinking && (
          <div className="flex items-center gap-2 text-slate-400 text-xs bg-slate-900/60 p-3 rounded-xl border border-slate-800 w-fit">
            <RefreshCw className="w-3.5 h-3.5 text-indigo-400 animate-spin" />
            <span>H9loop Code Coach is inspecting your lab and drafting guidance...</span>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Suggested Quick Prompt Chips */}
      <div className="px-4 py-2 bg-slate-900/60 border-t border-slate-800 flex items-center gap-1.5 overflow-x-auto scrollbar-none">
        <button
          onClick={onRunValidator}
          className="text-xs text-slate-300 hover:text-indigo-300 bg-slate-800 hover:bg-slate-750 px-2.5 py-1 rounded-full border border-slate-700 whitespace-nowrap transition-colors flex items-center gap-1"
        >
          <CheckCircle2 className="w-3 h-3 text-indigo-400" /> Check my work
        </button>
        <button
          onClick={() => onRequestHint(1)}
          className="text-xs text-slate-300 hover:text-amber-300 bg-slate-800 hover:bg-slate-750 px-2.5 py-1 rounded-full border border-slate-700 whitespace-nowrap transition-colors flex items-center gap-1"
        >
          <Lightbulb className="w-3 h-3 text-amber-400" /> Give me a hint
        </button>
        <button
          onClick={onInspectWorkspace}
          className="text-xs text-slate-300 hover:text-cyan-300 bg-slate-800 hover:bg-slate-750 px-2.5 py-1 rounded-full border border-slate-700 whitespace-nowrap transition-colors flex items-center gap-1"
        >
          <FileCode className="w-3 h-3 text-cyan-400" /> Inspect lab/
        </button>
        <button
          onClick={() => onSendMessage("What are the strict rules for keeping API keys safe in our workspace?")}
          className="text-xs text-slate-300 hover:text-emerald-300 bg-slate-800 hover:bg-slate-750 px-2.5 py-1 rounded-full border border-slate-700 whitespace-nowrap transition-colors flex items-center gap-1"
        >
          <ShieldAlert className="w-3 h-3 text-emerald-400" /> API key safety
        </button>
      </div>

      {/* Secret Key Alert Bar */}
      {hasPotentialKey && (
        <div className="px-4 py-2 bg-rose-500/20 border-t border-rose-500/40 text-rose-200 text-xs flex items-center justify-between">
          <span className="flex items-center gap-1.5 font-medium">
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
            Warning: Do not type or paste real API keys! Use placeholders like "YOUR_KEY_HERE".
          </span>
        </div>
      )}

      {/* Input Form */}
      <form onSubmit={handleSend} className="p-3 bg-slate-900 border-t border-slate-800">
        <div className="relative flex items-center">
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder={`Ask Coach, request hints, or say "validate step"...`}
            className="w-full bg-slate-950 text-slate-100 text-sm rounded-xl pl-4 pr-12 py-3 border border-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent placeholder:text-slate-500"
            disabled={isThinking}
          />
          <button
            type="submit"
            disabled={!inputText.trim() || isThinking}
            className={`absolute right-2 p-2 rounded-lg text-white transition-all ${
              inputText.trim() && !isThinking
                ? 'bg-indigo-600 hover:bg-indigo-500 shadow-md shadow-indigo-600/30'
                : 'bg-slate-800 text-slate-500 cursor-not-allowed'
            }`}
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </form>
    </div>
  );
};

// Simple helper to parse and render paragraphs & markdown formatting cleanly
function renderFormattedText(text: string) {
  const lines = text.split('\n');
  return lines.map((line, idx) => {
    // Code block marker
    if (line.startsWith('```')) {
      return null;
    }
    // Blockquote
    if (line.startsWith('> ')) {
      return (
        <blockquote key={idx} className="border-l-4 border-indigo-500 pl-3 italic text-slate-300 my-1">
          {line.replace(/^>\s*/, '')}
        </blockquote>
      );
    }
    // Headers
    if (line.startsWith('### ')) {
      return <h4 key={idx} className="text-sm font-bold text-white mt-2 mb-1">{line.replace('### ', '')}</h4>;
    }
    if (line.startsWith('## ')) {
      return <h3 key={idx} className="text-base font-bold text-white mt-2 mb-1">{line.replace('## ', '')}</h3>;
    }
    // Bullet points
    if (line.startsWith('- ')) {
      return (
        <div key={idx} className="flex items-start gap-1.5 ml-2 text-slate-300">
          <span className="text-indigo-400 mt-1">•</span>
          <span>{line.replace('- ', '')}</span>
        </div>
      );
    }
    // Empty line
    if (!line.trim()) {
      return <div key={idx} className="h-1.5" />;
    }
    return <p key={idx} className="my-0.5">{line}</p>;
  });
}
