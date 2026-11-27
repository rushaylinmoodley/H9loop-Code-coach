import React, { useState } from 'react';
import {
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Lightbulb,
  FileCode,
  BookOpen,
  ArrowRight,
  ShieldCheck,
  Play,
  RotateCcw
} from 'lucide-react';
import { LabFile, LabTrack, LearnerSessionState } from '../types';

interface ValidatorViewProps {
  track: LabTrack;
  session: LearnerSessionState;
  files: LabFile[];
  onSelectStep: (stepIndex: number) => void;
  onRunValidator: () => void;
  onRequestHint: (level?: 1 | 2 | 3) => void;
  onOpenSkillById: (skillId: string) => void;
}

export const ValidatorView: React.FC<ValidatorViewProps> = ({
  track,
  session,
  files,
  onSelectStep,
  onRunValidator,
  onRequestHint,
  onOpenSkillById
}) => {
  const [activeHintTab, setActiveHintTab] = useState<number | null>(null);

  const activeStep = track.steps[session.currentStepIndex] || track.steps[0];
  const validationResult = activeStep.validate(files);

  const percentComplete = Math.round(
    (session.completedStepIds.filter(id => track.steps.some(s => s.id === id)).length /
      track.steps.length) *
      100
  );

  return (
    <div className="h-full bg-slate-950 text-slate-200 overflow-y-auto p-5 space-y-6">
      {/* Track Header & Progress */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-md">
        <div className="flex items-center justify-between flex-wrap gap-2 mb-2">
          <div>
            <span className="text-[11px] font-semibold text-indigo-400 uppercase tracking-wider">
              {track.category} Track
            </span>
            <h2 className="text-lg font-bold text-white">{track.title}</h2>
          </div>
          <div className="text-right">
            <span className="text-xs font-semibold text-emerald-400">
              {percentComplete}% Completed
            </span>
          </div>
        </div>

        <p className="text-xs text-slate-400 mb-4">{track.description}</p>

        {/* Progress Bar */}
        <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
          <div
            className="bg-gradient-to-r from-cyan-500 via-indigo-500 to-purple-600 h-full transition-all duration-500"
            style={{ width: `${percentComplete}%` }}
          />
        </div>
      </div>

      {/* Step Selector Horizontal Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        {track.steps.map((step, idx) => {
          const isDone = session.completedStepIds.includes(step.id);
          const isCurrent = idx === session.currentStepIndex;

          return (
            <button
              key={step.id}
              onClick={() => onSelectStep(idx)}
              className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium transition-all whitespace-nowrap border ${
                isCurrent
                  ? 'bg-indigo-600/20 border-indigo-500 text-white shadow-sm'
                  : isDone
                  ? 'bg-slate-900 border-emerald-500/30 text-emerald-300 hover:bg-slate-850'
                  : 'bg-slate-900 border-slate-800 text-slate-400 hover:bg-slate-850 hover:text-slate-200'
              }`}
            >
              {isDone ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <span className="w-4 h-4 rounded-full bg-slate-800 text-slate-400 flex items-center justify-center text-[10px]">
                  {idx + 1}
                </span>
              )}
              <span>Step {idx + 1}</span>
            </button>
          );
        })}
      </div>

      {/* Active Step Details */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4 shadow-md">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs font-semibold text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded border border-indigo-500/20">
                Step {session.currentStepIndex + 1} of {track.steps.length}
              </span>
              {session.completedStepIds.includes(activeStep.id) && (
                <span className="text-xs font-semibold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20 flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" /> Completed
                </span>
              )}
            </div>
            <h3 className="text-base font-bold text-white">{activeStep.title}</h3>
          </div>

          <button
            onClick={onRunValidator}
            className="flex items-center gap-1.5 text-xs bg-indigo-600 hover:bg-indigo-500 text-white px-3.5 py-2 rounded-xl font-medium transition-colors shadow-md shadow-indigo-600/30 shrink-0"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>Run Validator</span>
          </button>
        </div>

        {/* Objective */}
        <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800 text-xs text-slate-300">
          <span className="font-semibold text-slate-400 uppercase tracking-wider text-[10px] block mb-1">
            Goal & Objective
          </span>
          <p>{activeStep.objective}</p>
        </div>

        {/* Expected Files & Skills */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          {/* Expected Files */}
          <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
            <span className="font-semibold text-slate-400 uppercase tracking-wider text-[10px] block mb-2 flex items-center gap-1">
              <FileCode className="w-3 h-3 text-cyan-400" /> Expected Lab Files
            </span>
            <div className="space-y-1">
              {activeStep.expectedFiles.map((file) => {
                const exists = files.some(f => f.path === file);
                return (
                  <div
                    key={file}
                    className="flex items-center justify-between font-mono text-[11px] px-2 py-1 bg-slate-900 rounded border border-slate-850"
                  >
                    <span className="text-slate-300">{file}</span>
                    {exists ? (
                      <span className="text-emerald-400 text-[10px] flex items-center gap-0.5">
                        <CheckCircle2 className="w-3 h-3" /> Found
                      </span>
                    ) : (
                      <span className="text-rose-400 text-[10px] flex items-center gap-0.5">
                        <AlertCircle className="w-3 h-3" /> Missing
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Loaded Skills */}
          <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
            <span className="font-semibold text-slate-400 uppercase tracking-wider text-[10px] block mb-2 flex items-center gap-1">
              <BookOpen className="w-3 h-3 text-emerald-400" /> Loaded Coach Skills
            </span>
            <div className="space-y-1">
              {activeStep.skillsRequired.map((skillId) => (
                <button
                  key={skillId}
                  onClick={() => onOpenSkillById(skillId)}
                  className="w-full text-left font-mono text-[11px] px-2 py-1 bg-slate-900 hover:bg-slate-850 text-indigo-300 hover:text-indigo-200 rounded border border-slate-850 transition-colors flex items-center justify-between"
                >
                  <span className="truncate">{skillId}</span>
                  <ArrowRight className="w-2.5 h-2.5 text-slate-500" />
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Live Validation Diagnostic Card */}
        <div className={`p-4 rounded-xl border text-xs ${
          validationResult.passed
            ? 'bg-emerald-950/30 border-emerald-500/40 text-emerald-200'
            : 'bg-amber-950/30 border-amber-500/40 text-amber-200'
        }`}>
          <div className="flex items-center gap-2 font-semibold mb-2 text-sm">
            {validationResult.passed ? (
              <>
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span className="text-emerald-300">Validation Passed</span>
              </>
            ) : (
              <>
                <AlertCircle className="w-4 h-4 text-amber-400" />
                <span className="text-amber-300">Validation Diagnostics</span>
              </>
            )}
          </div>

          <p className="mb-3 text-slate-300">{validationResult.message}</p>

          <div className="space-y-1.5 font-mono text-[11px]">
            {validationResult.details.map((check, i) => (
              <div
                key={i}
                className="bg-slate-900/80 px-2.5 py-1.5 rounded border border-slate-800/80 text-slate-200"
              >
                {check}
              </div>
            ))}
          </div>
        </div>

        {/* Progressive Hint Accordion */}
        <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
              <Lightbulb className="w-4 h-4 text-amber-400" /> Progressive Hints (Pedagogical Guidance)
            </span>
            <span className="text-[10px] text-slate-400">
              Guidance before answers
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {[1, 2, 3].map((lvl) => (
              <button
                key={lvl}
                onClick={() => {
                  setActiveHintTab(activeHintTab === lvl ? null : lvl);
                  onRequestHint(lvl as 1 | 2 | 3);
                }}
                className={`p-2.5 rounded-lg border text-left transition-all ${
                  activeHintTab === lvl
                    ? 'bg-amber-500/20 border-amber-500 text-amber-200 shadow-sm'
                    : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200 hover:bg-slate-850'
                }`}
              >
                <div className="text-[11px] font-semibold mb-0.5 text-amber-300">
                  Level {lvl} {lvl === 1 ? 'Nudge' : lvl === 2 ? 'Pattern' : 'Walkthrough'}
                </div>
                <div className="text-[10px] text-slate-400 truncate">
                  {activeStep.hints[lvl - 1]}
                </div>
              </button>
            ))}
          </div>

          {activeHintTab !== null && (
            <div className="bg-slate-900 p-3 rounded-lg border border-amber-500/30 text-xs text-amber-200/90 italic">
              <strong>Level {activeHintTab} Hint:</strong> {activeStep.hints[activeHintTab - 1]}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
