/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  Code2,
  CheckCircle2,
  BookOpen,
  Database,
  Terminal as TerminalIcon,
  Sparkles,
  ExternalLink,
  ShieldAlert,
  ArrowRight
} from 'lucide-react';
import { Header } from './components/Header';
import { CoachChat } from './components/CoachChat';
import { WorkspaceEditor } from './components/WorkspaceEditor';
import { ValidatorView } from './components/ValidatorView';
import { SkillsLibraryView } from './components/SkillsLibraryView';
import { CoachMemoryView } from './components/CoachMemoryView';
import { VirtualTerminal } from './components/VirtualTerminal';

import {
  ChatMessage,
  FileBackup,
  FileDraft,
  LabFile,
  LearnerSessionState,
  RiskyCommand
} from './types';
import { INITIAL_LAB_FILES } from './data/initialLab';
import { LAB_TRACKS } from './data/tracks';
import { COACH_SKILLS } from './data/skills';
import { processLearnerMessage } from './services/coachEngine';

const STORAGE_KEY_SESSION = 'h9loop_coach_session_v1';
const STORAGE_KEY_FILES = 'h9loop_coach_files_v1';
const STORAGE_KEY_MESSAGES = 'h9loop_coach_messages_v1';

const INITIAL_SESSION: LearnerSessionState = {
  learnerName: 'Learner',
  currentTool: 'vscode',
  activeTrackId: LAB_TRACKS[0].id,
  currentStepIndex: 0,
  completedStepIds: [],
  selectedModel: 'gemini-3.8-flash',
  backups: [],
  auditLog: [],
  escalations: [],
  lastSaved: Date.now()
};

const INITIAL_MESSAGES: ChatMessage[] = [
  {
    id: 'welcome-1',
    role: 'assistant',
    timestamp: Date.now(),
    content: `👋 **Welcome to H9loop Code Coach!**

I am your dedicated AI mentor for **[H9loop](https://www.h9loop.com)**. My mission is to help you set up your coding workspace, understand modern engineering standards, and write clean, robust code.

### 🌟 How We Learn Together:
- **Friendly & Step-by-Step**: We guide you incrementally so you never feel overwhelmed.
- **Progressive Hints**: Ask for hints (Level 1 Nudge, Level 2 Blueprint, Level 3 Walkthrough) before looking at answers!
- **Strict Safety**: We always draft before modifying files, ask for approval on risky commands, and guard all API keys.
- **Tool Neutrality**: Whether you're on **VS Code, Cursor, Windsurf, or Terminal**, I've got your back.

To get started, explore your \`lab/\` files on the right, or click **"Check my work"** below to validate Step 1!`
  }
];

export default function App() {
  // Load persistent session or fallback
  const [session, setSession] = useState<LearnerSessionState>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_SESSION);
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.warn('Could not read session from localStorage', e);
    }
    return INITIAL_SESSION;
  });

  // Load persistent lab files or fallback
  const [files, setFiles] = useState<LabFile[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_FILES);
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.warn('Could not read files from localStorage', e);
    }
    return INITIAL_LAB_FILES;
  });

  // Load chat messages
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_MESSAGES);
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.warn('Could not read chat from localStorage', e);
    }
    return INITIAL_MESSAGES;
  });

  // Active file in editor
  const [activeFilePath, setActiveFilePath] = useState<string>('lab/src/index.ts');
  const [rightTab, setRightTab] = useState<'editor' | 'validator' | 'skills' | 'memory' | 'terminal'>('editor');
  const [isThinking, setIsThinking] = useState(false);
  const [selectedSkillModalId, setSelectedSkillModalId] = useState<string | null>(null);

  // Sync to localStorage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_SESSION, JSON.stringify(session));
  }, [session]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_FILES, JSON.stringify(files));
  }, [files]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_MESSAGES, JSON.stringify(messages));
  }, [messages]);

  // Sync internal coach/session_state.json file
  useEffect(() => {
    setFiles(prev => {
      const stateFile = prev.find(f => f.path === 'coach/session_state.json');
      if (stateFile) {
        const updatedContent = JSON.stringify(
          {
            agent: 'H9loop Code Coach',
            organization: 'H9loop (www.h9loop.com)',
            learner: session.learnerName,
            currentTool: session.currentTool,
            activeTrackId: session.activeTrackId,
            currentStepIndex: session.currentStepIndex,
            completedStepIds: session.completedStepIds,
            selectedModel: session.selectedModel,
            totalBackups: session.backups.length,
            totalAuditRecords: session.auditLog.length,
            lastSaved: new Date().toISOString()
          },
          null,
          2
        );
        if (stateFile.content !== updatedContent) {
          return prev.map(f =>
            f.path === 'coach/session_state.json'
              ? { ...f, content: updatedContent, lastModified: Date.now() }
              : f
          );
        }
      }
      return prev;
    });
  }, [session.currentStepIndex, session.completedStepIds, session.currentTool, session.activeTrackId]);

  const currentTrack = LAB_TRACKS.find(t => t.id === session.activeTrackId) || LAB_TRACKS[0];
  const activeStep = currentTrack.steps[session.currentStepIndex] || currentTrack.steps[0];
  const activeFile = files.find(f => f.path === activeFilePath) || files.find(f => !f.isCoachFile) || files[0];

  // Helper to update session state
  const handleUpdateSession = (updates: Partial<LearnerSessionState>) => {
    setSession(prev => ({ ...prev, ...updates, lastSaved: Date.now() }));
  };

  // Helper to create a backup snapshot before writing to a file
  const createBackup = (path: string, currentContent: string, reason: string): FileBackup => {
    const backupId = `bak-${Date.now()}`;
    const filename = path.split('/').pop() || 'file';
    const backupPath = `coach/backups/${filename}.${Date.now()}.bak`;

    const newBackup: FileBackup = {
      id: backupId,
      originalPath: path,
      backupPath,
      content: currentContent,
      timestamp: Date.now(),
      reason
    };

    handleUpdateSession({
      backups: [newBackup, ...session.backups]
    });

    return newBackup;
  };

  // Handle user chat message
  const handleSendMessage = async (text: string) => {
    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: text,
      timestamp: Date.now()
    };

    setMessages(prev => [...prev, userMsg]);
    setIsThinking(true);

    try {
      const response = await processLearnerMessage(text, session, files, session.selectedModel);

      if (response.updatedSession) {
        handleUpdateSession(response.updatedSession);
      }

      if (response.updatedFiles) {
        setFiles(response.updatedFiles);
      }

      setMessages(prev => [...prev, response.assistantMessage]);
    } catch (error: any) {
      console.error('Error generating coach response:', error);
      setMessages(prev => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          timestamp: Date.now(),
          content: `I ran into an unexpected hiccup while processing that request: ${error.message}. Please let me know what you'd like to work on!`
        }
      ]);
    } finally {
      setIsThinking(false);
    }
  };

  // Handle File Draft Approval (Always draft before acting on file changes)
  const handleApplyDraft = (draft: FileDraft) => {
    // 1. Back up existing file if present
    const existing = files.find(f => f.path === draft.path);
    if (existing) {
      createBackup(draft.path, existing.content, `Snapshot before applying draft for ${draft.path}`);
    }

    // 2. Apply proposed content
    setFiles(prev => {
      const exists = prev.some(f => f.path === draft.path);
      if (exists) {
        return prev.map(f =>
          f.path === draft.path
            ? { ...f, content: draft.proposedContent, lastModified: Date.now() }
            : f
        );
      } else {
        const lang = draft.path.endsWith('.json')
          ? 'json'
          : draft.path.endsWith('.ts')
          ? 'typescript'
          : 'bash';
        return [
          ...prev,
          {
            path: draft.path,
            name: draft.path.split('/').pop() || 'file',
            content: draft.proposedContent,
            language: lang,
            isCoachFile: draft.path.startsWith('coach/'),
            lastModified: Date.now()
          }
        ];
      }
    });

    // 3. Update draft message status
    setMessages(prev =>
      prev.map(m => {
        if (m.draft && m.draft.id === draft.id) {
          return {
            ...m,
            draft: { ...m.draft, status: 'approved' }
          };
        }
        return m;
      })
    );

    // 4. Switch active tab to editor so learner immediately sees the applied code!
    setActiveFilePath(draft.path);
    setRightTab('editor');

    // Follow up friendly coach message
    setTimeout(() => {
      setMessages(prev => [
        ...prev,
        {
          id: `applied-ack-${Date.now()}`,
          role: 'assistant',
          timestamp: Date.now(),
          content: `✅ **Draft applied cleanly to \`${draft.path}\`!**

An automatic snapshot has been stored in \`coach/backups/\`. You can inspect the code in the editor tab now.
Would you like me to run the validator to verify that it meets the step requirements?`
        }
      ]);
    }, 400);
  };

  // Handle Draft Rejection
  const handleRejectDraft = (draftId: string) => {
    setMessages(prev =>
      prev.map(m => {
        if (m.draft && m.draft.id === draftId) {
          return {
            ...m,
            draft: { ...m.draft, status: 'rejected' }
          };
        }
        return m;
      })
    );

    setMessages(prev => [
      ...prev,
      {
        id: `rej-${Date.now()}`,
        role: 'assistant',
        timestamp: Date.now(),
        content: `Draft declined. No changes were made to your \`lab/\` files. We can approach this in whichever way you prefer!`
      }
    ]);
  };

  // Handle Risky Command Approval (Require human approval before risky commands)
  const handleApproveRiskyCommand = (command: RiskyCommand) => {
    setMessages(prev =>
      prev.map(m => {
        if (m.riskyCommand && m.riskyCommand.id === command.id) {
          return {
            ...m,
            riskyCommand: { ...m.riskyCommand, status: 'approved' }
          };
        }
        return m;
      })
    );

    // Add confirmation
    setMessages(prev => [
      ...prev,
      {
        id: `cmd-ack-${Date.now()}`,
        role: 'assistant',
        timestamp: Date.now(),
        content: `🟢 **Command Authorized & Executed**:
\`\`\`bash
$ ${command.command}
\`\`\`
Action was performed safely inside \`lab/\`. Status logged.`
      }
    ]);
  };

  const handleRejectRiskyCommand = (commandId: string) => {
    setMessages(prev =>
      prev.map(m => {
        if (m.riskyCommand && m.riskyCommand.id === commandId) {
          return {
            ...m,
            riskyCommand: { ...m.riskyCommand, status: 'rejected' }
          };
        }
        return m;
      })
    );

    setMessages(prev => [
      ...prev,
      {
        id: `cmd-rej-${Date.now()}`,
        role: 'assistant',
        timestamp: Date.now(),
        content: `Command execution was cancelled per your instruction. No system changes occurred.`
      }
    ]);
  };

  // Run Validator tool
  const handleRunValidator = () => {
    handleSendMessage('validate step');
  };

  // Inspect Workspace tool
  const handleInspectWorkspace = () => {
    handleSendMessage('inspect workspace');
  };

  // Request Progressive Hint tool
  const handleRequestHint = (level: 1 | 2 | 3 = 1) => {
    handleSendMessage(`give me a level ${level} hint`);
  };

  // Escalate to Instructor tool
  const handleEscalate = () => {
    handleSendMessage('I need to escalate this step to the instructor for assistance.');
  };

  // Restore a backup snapshot
  const handleRestoreBackup = (backup: FileBackup) => {
    // Take a snapshot of the current state before rolling back
    const current = files.find(f => f.path === backup.originalPath);
    if (current) {
      createBackup(backup.originalPath, current.content, `Snapshot before rollback to ${backup.id}`);
    }

    setFiles(prev =>
      prev.map(f =>
        f.path === backup.originalPath
          ? { ...f, content: backup.content, lastModified: Date.now() }
          : f
      )
    );

    setActiveFilePath(backup.originalPath);
    setRightTab('editor');

    setMessages(prev => [
      ...prev,
      {
        id: `restore-msg-${Date.now()}`,
        role: 'assistant',
        timestamp: Date.now(),
        content: `🔄 **File Restored**: \`${backup.originalPath}\` was reverted to its snapshot from ${new Date(backup.timestamp).toLocaleTimeString()}. All coach and lab files remain in sync.`
      }
    ]);
  };

  // Save active file manually
  const handleSaveFile = (path: string) => {
    const file = files.find(f => f.path === path);
    if (file) {
      createBackup(path, file.content, `Manual save snapshot of ${path}`);
      setMessages(prev => [
        ...prev,
        {
          id: `save-ack-${Date.now()}`,
          role: 'assistant',
          timestamp: Date.now(),
          content: `💾 **Saved**: \`${path}\`. An automatic backup was preserved in \`coach/backups/\`.`
        }
      ]);
    }
  };

  // Reset workspace
  const handleResetWorkspace = () => {
    if (window.confirm('Reset lab workspace and coach memory back to default state?')) {
      localStorage.removeItem(STORAGE_KEY_SESSION);
      localStorage.removeItem(STORAGE_KEY_FILES);
      localStorage.removeItem(STORAGE_KEY_MESSAGES);
      setSession(INITIAL_SESSION);
      setFiles(INITIAL_LAB_FILES);
      setMessages(INITIAL_MESSAGES);
      setActiveFilePath('lab/src/index.ts');
    }
  };

  // Export lab as JSON file download
  const handleExportLab = () => {
    const exportPacket = {
      agent: 'H9loop Code Coach',
      organization: 'H9loop (www.h9loop.com)',
      exportedAt: new Date().toISOString(),
      session,
      files
    };
    const blob = new Blob([JSON.stringify(exportPacket, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `h9loop-lab-export-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex flex-col h-screen w-screen bg-slate-950 text-slate-100 overflow-hidden font-sans">
      {/* Top Navigation */}
      <Header
        session={session}
        tracks={LAB_TRACKS}
        onUpdateSession={handleUpdateSession}
        onResetWorkspace={handleResetWorkspace}
        onExportLab={handleExportLab}
        onOpenSkills={() => setRightTab('skills')}
      />

      {/* Main Split Body */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Pane: Coach Conversation (45% on desktop) */}
        <div className="w-full md:w-[45%] lg:w-[42%] xl:w-[40%] flex flex-col h-full shrink-0">
          <CoachChat
            messages={messages}
            session={session}
            activeStep={activeStep}
            isThinking={isThinking}
            onSendMessage={handleSendMessage}
            onApplyDraft={handleApplyDraft}
            onRejectDraft={handleRejectDraft}
            onApproveRiskyCommand={handleApproveRiskyCommand}
            onRejectRiskyCommand={handleRejectRiskyCommand}
            onRequestHint={handleRequestHint}
            onRunValidator={handleRunValidator}
            onInspectWorkspace={handleInspectWorkspace}
            onEscalate={handleEscalate}
          />
        </div>

        {/* Right Pane: Virtual Lab Environment (55% on desktop) */}
        <div className="hidden md:flex flex-1 flex-col h-full bg-slate-950 overflow-hidden">
          {/* Environment Tabs Bar */}
          <div className="px-3 bg-slate-900 border-b border-slate-800 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-1">
              <button
                onClick={() => setRightTab('editor')}
                className={`flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border-b-2 transition-all ${
                  rightTab === 'editor'
                    ? 'border-indigo-500 text-white bg-slate-850/60'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                <Code2 className="w-3.5 h-3.5 text-indigo-400" />
                <span>Lab Code Editor</span>
              </button>

              <button
                onClick={() => setRightTab('validator')}
                className={`flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border-b-2 transition-all ${
                  rightTab === 'validator'
                    ? 'border-indigo-500 text-white bg-slate-850/60'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>Step Validator</span>
                <span className="text-[10px] bg-slate-800 text-slate-300 px-1.5 py-0.2 rounded-full font-mono">
                  {session.currentStepIndex + 1}/{currentTrack.steps.length}
                </span>
              </button>

              <button
                onClick={() => setRightTab('terminal')}
                className={`flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border-b-2 transition-all ${
                  rightTab === 'terminal'
                    ? 'border-indigo-500 text-white bg-slate-850/60'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                <TerminalIcon className="w-3.5 h-3.5 text-emerald-400" />
                <span>Lab Terminal</span>
              </button>

              <button
                onClick={() => setRightTab('skills')}
                className={`flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border-b-2 transition-all ${
                  rightTab === 'skills'
                    ? 'border-indigo-500 text-white bg-slate-850/60'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5 text-cyan-400" />
                <span>Coach Skills (6)</span>
              </button>

              <button
                onClick={() => setRightTab('memory')}
                className={`flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border-b-2 transition-all ${
                  rightTab === 'memory'
                    ? 'border-indigo-500 text-white bg-slate-850/60'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                <Database className="w-3.5 h-3.5 text-purple-400" />
                <span>Coach Memory</span>
                {session.backups.length > 0 && (
                  <span className="text-[10px] bg-purple-500/20 text-purple-300 px-1.5 py-0.2 rounded font-mono">
                    {session.backups.length}
                  </span>
                )}
              </button>
            </div>

            {/* Step badge in tab bar */}
            <div className="text-[11px] text-slate-400 hidden xl:flex items-center gap-1.5 font-medium">
              <span className="text-slate-500">Active Step:</span>
              <span className="text-slate-300 truncate max-w-xs">{activeStep.title}</span>
            </div>
          </div>

          {/* Active Tab Panel */}
          <div className="flex-1 overflow-hidden">
            {rightTab === 'editor' && (
              <WorkspaceEditor
                files={files}
                activeFile={activeFile}
                backups={session.backups}
                onSelectFile={(f) => setActiveFilePath(f.path)}
                onUpdateFileContent={(path, content) => {
                  setFiles(prev =>
                    prev.map(f => (f.path === path ? { ...f, content, lastModified: Date.now() } : f))
                  );
                }}
                onSaveFile={handleSaveFile}
                onCreateFile={(path) => {
                  const lang = path.endsWith('.json')
                    ? 'json'
                    : path.endsWith('.ts')
                    ? 'typescript'
                    : 'bash';
                  setFiles(prev => [
                    ...prev,
                    {
                      path,
                      name: path.split('/').pop() || 'file',
                      content: `// New file: ${path}\n`,
                      language: lang,
                      isCoachFile: path.startsWith('coach/'),
                      lastModified: Date.now()
                    }
                  ]);
                  setActiveFilePath(path);
                }}
                onDeleteFile={(path) => {
                  if (window.confirm(`Delete ${path}? A snapshot will be saved in coach/backups/.`)) {
                    const toDelete = files.find(f => f.path === path);
                    if (toDelete) {
                      createBackup(path, toDelete.content, `Snapshot before deletion of ${path}`);
                    }
                    setFiles(prev => prev.filter(f => f.path !== path));
                  }
                }}
                onRestoreBackup={handleRestoreBackup}
              />
            )}

            {rightTab === 'validator' && (
              <ValidatorView
                track={currentTrack}
                session={session}
                files={files}
                onSelectStep={(idx) => handleUpdateSession({ currentStepIndex: idx })}
                onRunValidator={handleRunValidator}
                onRequestHint={handleRequestHint}
                onOpenSkillById={(skillId) => {
                  setSelectedSkillModalId(skillId);
                  setRightTab('skills');
                }}
              />
            )}

            {rightTab === 'terminal' && (
              <VirtualTerminal
                files={files}
                onTriggerRiskyApproval={(cmd) => {
                  setMessages(prev => [
                    ...prev,
                    {
                      id: `cmd-req-${Date.now()}`,
                      role: 'assistant',
                      timestamp: Date.now(),
                      content: `⚠️ **Risky Command Intercepted from Terminal**:
I intercepted the command \`$ ${cmd.command}\`. Please approve or decline below before it runs:`,
                      riskyCommand: cmd
                    }
                  ]);
                }}
                onRunValidator={handleRunValidator}
              />
            )}

            {rightTab === 'skills' && (
              <SkillsLibraryView
                skills={COACH_SKILLS}
                activeSkillIds={activeStep.skillsRequired}
                initialSkillId={selectedSkillModalId || undefined}
              />
            )}

            {rightTab === 'memory' && (
              <CoachMemoryView
                session={session}
                onRestoreBackup={handleRestoreBackup}
                onClearEscalation={(id) => {
                  handleUpdateSession({
                    escalations: session.escalations.filter(e => e.id !== id)
                  });
                }}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
