import React, { useState } from 'react';
import {
  Folder,
  FileText,
  FileCode,
  Lock,
  Plus,
  Trash2,
  Save,
  RotateCcw,
  ShieldCheck,
  ShieldAlert,
  Copy,
  Check,
  History,
  FilePlus
} from 'lucide-react';
import { FileBackup, LabFile } from '../types';

interface WorkspaceEditorProps {
  files: LabFile[];
  activeFile: LabFile | null;
  backups: FileBackup[];
  onSelectFile: (file: LabFile) => void;
  onUpdateFileContent: (path: string, newContent: string) => void;
  onSaveFile: (path: string) => void;
  onCreateFile: (path: string) => void;
  onDeleteFile: (path: string) => void;
  onRestoreBackup: (backup: FileBackup) => void;
}

export const WorkspaceEditor: React.FC<WorkspaceEditorProps> = ({
  files,
  activeFile,
  backups,
  onSelectFile,
  onUpdateFileContent,
  onSaveFile,
  onCreateFile,
  onDeleteFile,
  onRestoreBackup
}) => {
  const [newFileName, setNewFileName] = useState('');
  const [isCreatingFile, setIsCreatingFile] = useState(false);
  const [showBackupsModal, setShowBackupsModal] = useState(false);
  const [copied, setCopied] = useState(false);

  // Group files into lab/ and coach/
  const labFiles = files.filter(f => !f.isCoachFile);
  const coachFiles = files.filter(f => f.isCoachFile);

  const activeBackups = activeFile
    ? backups.filter(b => b.originalPath === activeFile.path)
    : [];

  const handleCopy = () => {
    if (!activeFile) return;
    navigator.clipboard.writeText(activeFile.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFileName.trim()) return;
    let cleanPath = newFileName.trim();
    if (!cleanPath.startsWith('lab/')) {
      cleanPath = `lab/${cleanPath}`;
    }
    onCreateFile(cleanPath);
    setNewFileName('');
    setIsCreatingFile(false);
  };

  // Check if active file has unsaved potential secrets
  const hasHardcodedKey = activeFile
    ? /["'][A-Za-z0-9_-]{28,}["']/.test(activeFile.content) &&
      !activeFile.content.includes('YOUR_') &&
      !activeFile.content.includes('placeholder')
    : false;

  return (
    <div className="flex h-full bg-slate-950 text-slate-200">
      {/* Left: Virtual Workspace File Explorer */}
      <div className="w-60 bg-slate-900 border-r border-slate-800 flex flex-col shrink-0">
        <div className="p-3 border-b border-slate-800 flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
            <Folder className="w-3.5 h-3.5 text-indigo-400" /> Workspace
          </span>
          <button
            onClick={() => setIsCreatingFile(true)}
            className="p-1 hover:bg-slate-800 text-slate-400 hover:text-white rounded transition-colors"
            title="Create new file in lab/"
          >
            <FilePlus className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* New File Input */}
        {isCreatingFile && (
          <form onSubmit={handleCreateSubmit} className="p-2 border-b border-slate-800 bg-slate-850">
            <div className="text-[10px] text-slate-400 mb-1">Path: lab/</div>
            <input
              type="text"
              autoFocus
              value={newFileName}
              onChange={(e) => setNewFileName(e.target.value)}
              placeholder="e.g. src/app.ts"
              className="w-full bg-slate-950 text-xs px-2 py-1 rounded border border-indigo-500 focus:outline-none text-slate-200"
            />
            <div className="flex justify-end gap-1 mt-1.5">
              <button
                type="button"
                onClick={() => setIsCreatingFile(false)}
                className="text-[10px] text-slate-400 hover:text-white px-1.5 py-0.5"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="text-[10px] bg-indigo-600 hover:bg-indigo-500 text-white px-2 py-0.5 rounded"
              >
                Create
              </button>
            </div>
          </form>
        )}

        {/* Files Tree */}
        <div className="flex-1 overflow-y-auto p-2 space-y-3">
          {/* Section: lab/ folder (learner playground) */}
          <div>
            <div className="flex items-center gap-1 text-[11px] font-semibold text-cyan-400 mb-1 px-1">
              <Folder className="w-3.5 h-3.5" /> lab/ (Active Coding)
            </div>
            <div className="space-y-0.5">
              {labFiles.map((file) => (
                <div
                  key={file.path}
                  onClick={() => onSelectFile(file)}
                  className={`group flex items-center justify-between px-2 py-1.5 rounded-md text-xs cursor-pointer transition-colors ${
                    activeFile?.path === file.path
                      ? 'bg-indigo-600 text-white font-medium'
                      : 'text-slate-300 hover:bg-slate-800/80 hover:text-slate-100'
                  }`}
                >
                  <div className="flex items-center gap-1.5 truncate">
                    <FileCode className="w-3.5 h-3.5 shrink-0 opacity-80" />
                    <span className="truncate">{file.path.replace('lab/', '')}</span>
                  </div>
                  {labFiles.length > 1 && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteFile(file.path);
                      }}
                      className="opacity-0 group-hover:opacity-100 p-0.5 hover:text-rose-400 transition-opacity"
                      title="Delete file"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Section: coach/ folder (internal state & backups) */}
          <div className="pt-2 border-t border-slate-800/80">
            <div className="flex items-center gap-1 text-[11px] font-semibold text-purple-400 mb-1 px-1">
              <Lock className="w-3 h-3" /> coach/ (Coach Memory)
            </div>
            <div className="space-y-0.5">
              {coachFiles.map((file) => (
                <div
                  key={file.path}
                  onClick={() => onSelectFile(file)}
                  className={`flex items-center justify-between px-2 py-1.5 rounded-md text-xs cursor-pointer transition-colors ${
                    activeFile?.path === file.path
                      ? 'bg-purple-600 text-white font-medium'
                      : 'text-slate-400 hover:bg-slate-800/80 hover:text-slate-200'
                  }`}
                >
                  <div className="flex items-center gap-1.5 truncate">
                    <FileText className="w-3.5 h-3.5 shrink-0 opacity-70" />
                    <span className="truncate">{file.path.replace('coach/', '')}</span>
                  </div>
                  <Lock className="w-2.5 h-2.5 text-slate-500" />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Backups stats footer */}
        <div className="p-2 border-t border-slate-800 bg-slate-950/60 text-[11px] text-slate-400 flex items-center justify-between">
          <span className="flex items-center gap-1">
            <History className="w-3.5 h-3.5 text-indigo-400" /> Snapshots: {backups.length}
          </span>
          {backups.length > 0 && (
            <button
              onClick={() => setShowBackupsModal(true)}
              className="text-indigo-400 hover:underline text-[10px]"
            >
              View history
            </button>
          )}
        </div>
      </div>

      {/* Right: Code Editor & Toolbar */}
      <div className="flex-1 flex flex-col bg-slate-950">
        {/* Editor Toolbar */}
        {activeFile ? (
          <div className="px-4 py-2 bg-slate-900 border-b border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs text-white font-medium bg-slate-800 px-2.5 py-1 rounded-md border border-slate-700">
                {activeFile.path}
              </span>
              {activeFile.isCoachFile && (
                <span className="text-[10px] bg-purple-500/20 text-purple-300 border border-purple-500/30 px-2 py-0.5 rounded-full flex items-center gap-1 font-medium">
                  <Lock className="w-2.5 h-2.5" /> Coach Internal State
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              {/* Backups for this file */}
              {activeBackups.length > 0 && (
                <button
                  onClick={() => setShowBackupsModal(true)}
                  className="flex items-center gap-1 text-xs text-slate-300 hover:text-white bg-slate-800 px-2.5 py-1 rounded-md border border-slate-700 transition-colors"
                  title="View backups for this file"
                >
                  <History className="w-3 h-3 text-indigo-400" />
                  <span>{activeBackups.length} Backups</span>
                </button>
              )}

              {/* Copy Code */}
              <button
                onClick={handleCopy}
                className="flex items-center gap-1 text-xs text-slate-300 hover:text-white bg-slate-800 px-2.5 py-1 rounded-md border border-slate-700 transition-colors"
                title="Copy code to clipboard"
              >
                {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>

              {/* Save & Backup button */}
              <button
                onClick={() => onSaveFile(activeFile.path)}
                className="flex items-center gap-1.5 text-xs bg-indigo-600 hover:bg-indigo-500 text-white font-medium px-3 py-1 rounded-md transition-colors shadow-sm"
                title="Save changes and snapshot to coach/backups/"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Save</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="p-4 text-xs text-slate-500">Select a file to start editing</div>
        )}

        {/* Warning if hardcoded secret key detected */}
        {hasHardcodedKey && (
          <div className="bg-rose-500/20 border-b border-rose-500/40 text-rose-200 px-4 py-1.5 text-xs flex items-center justify-between">
            <span className="flex items-center gap-1.5 font-medium">
              <ShieldAlert className="w-4 h-4 text-rose-400" /> Security Warning: Potential hardcoded API key in file! Move it to lab/.env.
            </span>
          </div>
        )}

        {/* Editor Textarea with line numbers */}
        {activeFile && (
          <div className="flex-1 flex overflow-hidden font-mono text-xs">
            {/* Line numbers column */}
            <div className="w-12 bg-slate-900/60 border-r border-slate-800/80 p-3 select-none text-right text-slate-600 leading-relaxed font-mono">
              {activeFile.content.split('\n').map((_, i) => (
                <div key={i}>{i + 1}</div>
              ))}
            </div>

            {/* Editable code area */}
            <div className="flex-1 p-3 overflow-auto">
              <textarea
                value={activeFile.content}
                onChange={(e) => onUpdateFileContent(activeFile.path, e.target.value)}
                readOnly={activeFile.isCoachFile && activeFile.path.endsWith('.json') && activeFile.path.includes('session_state')}
                className="w-full h-full bg-transparent text-slate-100 font-mono text-xs leading-relaxed resize-none focus:outline-none border-none selection:bg-indigo-600/40"
                spellCheck={false}
              />
            </div>
          </div>
        )}
      </div>

      {/* Backups Modal */}
      {showBackupsModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-xl max-h-[80vh] flex flex-col shadow-2xl">
            <div className="p-4 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <History className="w-4 h-4 text-indigo-400" />
                <h3 className="text-sm font-semibold text-white">
                  File Backup History (coach/backups/)
                </h3>
              </div>
              <button
                onClick={() => setShowBackupsModal(false)}
                className="text-slate-400 hover:text-white text-xs px-2 py-1"
              >
                Close
              </button>
            </div>

            <div className="p-4 overflow-y-auto space-y-3 flex-1">
              <p className="text-xs text-slate-400">
                H9loop autonomy rule: <em>"Back up files before changing them"</em>. Each time code is modified, an immutable snapshot is preserved.
              </p>

              {backups.length === 0 ? (
                <div className="text-center py-8 text-xs text-slate-500">
                  No backup snapshots recorded yet. They will appear here when files are saved or drafts are applied.
                </div>
              ) : (
                backups.map((b) => (
                  <div
                    key={b.id}
                    className="bg-slate-950 p-3 rounded-xl border border-slate-800 space-y-2 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-indigo-300 font-medium">{b.originalPath}</span>
                      <span className="text-[10px] text-slate-500 font-mono">
                        {new Date(b.timestamp).toLocaleString()}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400 italic">
                      Reason: {b.reason}
                    </div>
                    <div className="flex justify-end">
                      <button
                        onClick={() => {
                          onRestoreBackup(b);
                          setShowBackupsModal(false);
                        }}
                        className="text-xs bg-indigo-600 hover:bg-indigo-500 text-white px-3 py-1 rounded-md transition-colors flex items-center gap-1"
                      >
                        <RotateCcw className="w-3 h-3" /> Restore this Snapshot
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
