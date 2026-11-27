export type LearnerTool = 'vscode' | 'cursor' | 'windsurf' | 'terminal';

export type LLMModelId =
  | 'gemini-3.8-flash'
  | 'claude-3-5-sonnet'
  | 'gpt-4o'
  | 'local-rule-engine';

export interface LabFile {
  path: string; // e.g. "lab/package.json" or "coach/session_state.json"
  name: string;
  content: string;
  language: string;
  isCoachFile: boolean;
  lastModified: number;
}

export interface FileBackup {
  id: string;
  originalPath: string;
  backupPath: string; // e.g. "coach/backups/index.ts.16728372.bak"
  content: string;
  timestamp: number;
  reason: string;
}

export interface FileDraft {
  id: string;
  path: string;
  originalContent: string;
  proposedContent: string;
  description: string;
  timestamp: number;
  status: 'pending' | 'approved' | 'rejected';
}

export interface RiskyCommand {
  id: string;
  command: string;
  explanation: string;
  riskLevel: 'medium' | 'high' | 'critical';
  impact: string;
  status: 'pending' | 'approved' | 'rejected';
  timestamp: number;
}

export interface StepAuditRecord {
  id: string;
  stepId: string;
  stepTitle: string;
  trackId: string;
  completedAt: number;
  checksPassed: string[];
  coachFeedback: string;
  filesTouched: string[];
}

export interface InstructorEscalation {
  id: string;
  timestamp: number;
  learnerQuestion: string;
  stepId: string;
  severity: 'low' | 'medium' | 'high';
  contextSummary: string;
  diagnostics: string;
  status: 'pending' | 'resolved';
  instructorResponse?: string;
}

export interface LabTrackStep {
  id: string;
  title: string;
  objective: string;
  expectedFiles: string[];
  skillsRequired: string[];
  hints: [string, string, string]; // Level 1, Level 2, Level 3
  validate: (files: LabFile[]) => { passed: boolean; message: string; details: string[] };
}

export interface LabTrack {
  id: string;
  title: string;
  category: string;
  description: string;
  steps: LabTrackStep[];
}

export interface LearnerSessionState {
  learnerName: string;
  currentTool: LearnerTool;
  activeTrackId: string;
  currentStepIndex: number;
  completedStepIds: string[];
  selectedModel: LLMModelId;
  backups: FileBackup[];
  auditLog: StepAuditRecord[];
  escalations: InstructorEscalation[];
  lastSaved: number;
}

export interface CoachSkill {
  id: string;
  filename: string;
  title: string;
  category: string;
  description: string;
  content: string;
}

export interface ToolCall {
  id: string;
  name: 'inspect_workspace' | 'run_validator' | 'give_hint' | 'escalate_to_instructor';
  args: Record<string, any>;
  result?: Record<string, any>;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: number;
  toolCalls?: ToolCall[];
  draft?: FileDraft;
  riskyCommand?: RiskyCommand;
  hint?: {
    level: 1 | 2 | 3;
    topic: string;
    text: string;
  };
  escalation?: InstructorEscalation;
  auditRecord?: StepAuditRecord;
}
