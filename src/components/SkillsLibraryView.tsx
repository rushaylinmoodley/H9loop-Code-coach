import React, { useState } from 'react';
import {
  BookOpen,
  Search,
  CheckCircle,
  FileText,
  Copy,
  Check,
  Tag,
  ShieldAlert,
  Terminal,
  Cpu,
  Layers
} from 'lucide-react';
import { CoachSkill } from '../types';

interface SkillsLibraryViewProps {
  skills: CoachSkill[];
  activeSkillIds: string[];
  initialSkillId?: string;
  onClose?: () => void;
}

export const SkillsLibraryView: React.FC<SkillsLibraryViewProps> = ({
  skills,
  activeSkillIds,
  initialSkillId,
  onClose
}) => {
  const [selectedSkillId, setSelectedSkillId] = useState<string>(
    initialSkillId || skills[0]?.id || ''
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [copied, setCopied] = useState(false);

  const filteredSkills = skills.filter(
    s =>
      s.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.filename.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const selectedSkill = skills.find(s => s.id === selectedSkillId) || skills[0];

  const handleCopy = () => {
    if (!selectedSkill) return;
    navigator.clipboard.writeText(selectedSkill.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="flex h-full bg-slate-950 text-slate-200">
      {/* Left Skills Index */}
      <div className="w-72 bg-slate-900 border-r border-slate-800 flex flex-col shrink-0">
        <div className="p-4 border-b border-slate-800">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-emerald-400" /> Loaded Coach Skills
            </h3>
            <span className="text-[11px] bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded-full font-mono">
              6 Skills
            </span>
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter skills..."
              className="w-full bg-slate-950 text-xs rounded-lg pl-8 pr-3 py-1.5 border border-slate-700 focus:outline-none focus:border-indigo-500 text-slate-200 placeholder:text-slate-500"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {filteredSkills.map((skill) => {
            const isActiveForStep = activeSkillIds.includes(skill.filename) || activeSkillIds.includes(skill.id);
            const isSelected = skill.id === selectedSkillId;

            return (
              <div
                key={skill.id}
                onClick={() => setSelectedSkillId(skill.id)}
                className={`p-2.5 rounded-xl cursor-pointer transition-all border ${
                  isSelected
                    ? 'bg-indigo-600/20 border-indigo-500 text-white shadow-sm'
                    : 'bg-slate-900/60 border-slate-800/80 text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <div className="flex items-center justify-between gap-1 mb-1">
                  <span className="font-semibold text-xs truncate">{skill.title}</span>
                  {isActiveForStep && (
                    <span className="text-[9px] bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 px-1.5 py-0.2 rounded font-medium shrink-0">
                      Step Active
                    </span>
                  )}
                </div>

                <div className="text-[10px] font-mono text-slate-400 truncate mb-1">
                  {skill.filename}
                </div>

                <span className="text-[9px] bg-slate-800 text-slate-400 px-1.5 py-0.5 rounded uppercase font-semibold">
                  {skill.category}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Right Skill Markdown Reader */}
      <div className="flex-1 flex flex-col bg-slate-950">
        {selectedSkill && (
          <>
            {/* Header */}
            <div className="p-4 bg-slate-900 border-b border-slate-800 flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-[11px] font-mono text-indigo-400 bg-indigo-500/10 border border-indigo-500/20 px-2 py-0.5 rounded">
                    {selectedSkill.filename}
                  </span>
                  <span className="text-[10px] bg-slate-800 text-slate-400 px-2 py-0.5 rounded uppercase font-semibold">
                    {selectedSkill.category}
                  </span>
                </div>
                <h2 className="text-base font-bold text-white">{selectedSkill.title}</h2>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={handleCopy}
                  className="flex items-center gap-1.5 text-xs text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 px-3 py-1.5 rounded-lg border border-slate-700 transition-colors"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Copied MD' : 'Copy Markdown'}</span>
                </button>
                {onClose && (
                  <button
                    onClick={onClose}
                    className="text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 px-3 py-1.5 rounded-lg border border-slate-700 transition-colors"
                  >
                    Close
                  </button>
                )}
              </div>
            </div>

            {/* Markdown Body */}
            <div className="flex-1 overflow-y-auto p-6 max-w-4xl mx-auto w-full">
              <div className="prose prose-invert prose-indigo max-w-none text-slate-300 text-sm leading-relaxed whitespace-pre-wrap font-sans bg-slate-900/40 p-6 rounded-2xl border border-slate-800/80">
                {selectedSkill.content}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
