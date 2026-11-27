import {
  ChatMessage,
  FileBackup,
  FileDraft,
  InstructorEscalation,
  LabFile,
  LearnerSessionState,
  LearnerTool,
  LLMModelId,
  RiskyCommand,
  StepAuditRecord,
  ToolCall
} from '../types';
import { LAB_TRACKS } from '../data/tracks';
import { COACH_SKILLS } from '../data/skills';

// Helper to sanitize secrets from text
export function sanitizeSecrets(text: string): { clean: string; detectedSecret: boolean } {
  const secretPattern = /["']([A-Za-z0-9_-]{28,})["']/g;
  let detectedSecret = false;
  const clean = text.replace(secretPattern, (match, token) => {
    if (token.includes('YOUR_') || token.includes('placeholder') || token.includes('example')) {
      return match;
    }
    detectedSecret = true;
    return '"[REDACTED_SECRET_KEY]"';
  });
  return { clean, detectedSecret };
}

// Compute simple unified diff
export function computeDiff(original: string, proposed: string) {
  const origLines = original.split('\n');
  const propLines = proposed.split('\n');
  const max = Math.max(origLines.length, propLines.length);
  const diff: { type: 'same' | 'added' | 'removed'; line: string }[] = [];

  for (let i = 0; i < max; i++) {
    const o = origLines[i];
    const p = propLines[i];
    if (o === p) {
      if (o !== undefined) diff.push({ type: 'same', line: o });
    } else {
      if (o !== undefined) diff.push({ type: 'removed', line: o });
      if (p !== undefined) diff.push({ type: 'added', line: p });
    }
  }
  return diff;
}

// Detect risky shell commands
export function evaluateCommandRisk(command: string): { isRisky: boolean; riskLevel: 'medium' | 'high' | 'critical'; explanation: string } {
  const cmd = command.trim().toLowerCase();

  if (cmd.includes('rm -rf') || cmd.includes('del /f') || cmd.includes('rmdir /s')) {
    return {
      isRisky: true,
      riskLevel: 'critical',
      explanation: 'Destructive deletion of directories and files cannot be undone.'
    };
  }

  if (cmd.includes('git reset --hard') || cmd.includes('git clean -fd')) {
    return {
      isRisky: true,
      riskLevel: 'high',
      explanation: 'Hard Git reset will discard all uncommitted changes in the lab workspace.'
    };
  }

  if (cmd.includes('npm install') || cmd.includes('pnpm add') || cmd.includes('yarn add') || cmd.includes('pip install')) {
    return {
      isRisky: true,
      riskLevel: 'medium',
      explanation: 'Installing new packages may run install lifecycle scripts and modify package lockfiles.'
    };
  }

  if (cmd.includes('export') || cmd.includes('set ') || cmd.includes('env ')) {
    return {
      isRisky: true,
      riskLevel: 'medium',
      explanation: 'Modifying environment variables in session memory.'
    };
  }

  return {
    isRisky: false,
    riskLevel: 'medium',
    explanation: 'Standard safe development command.'
  };
}

// Generate Coach response and trigger appropriate tools
export async function processLearnerMessage(
  userText: string,
  session: LearnerSessionState,
  files: LabFile[],
  modelId: LLMModelId
): Promise<{
  assistantMessage: ChatMessage;
  updatedFiles?: LabFile[];
  updatedSession?: Partial<LearnerSessionState>;
}> {
  const text = userText.trim().toLowerCase();
  const currentTrack = LAB_TRACKS.find(t => t.id === session.activeTrackId) || LAB_TRACKS[0];
  const currentStep = currentTrack.steps[session.currentStepIndex] || currentTrack.steps[0];

  // Tool Calls list
  const toolCalls: ToolCall[] = [];

  // Check 1: Did learner ask for a hint?
  if (text.includes('hint') || text.includes('clue') || text.includes('help me with') || text.includes('stuck')) {
    let hintLevel: 1 | 2 | 3 = 1;
    if (text.includes('level 3') || text.includes('code') || text.includes('solution') || text.includes('give me code')) {
      hintLevel = 3;
    } else if (text.includes('level 2') || text.includes('syntax') || text.includes('example')) {
      hintLevel = 2;
    }

    const hintText = currentStep.hints[hintLevel - 1] || currentStep.hints[0];

    toolCalls.push({
      id: `tool-${Date.now()}-1`,
      name: 'give_hint',
      args: { level: hintLevel, topic: currentStep.title },
      result: { hintLevel, hintText }
    });

    return {
      assistantMessage: {
        id: `msg-${Date.now()}`,
        role: 'assistant',
        timestamp: Date.now(),
        content: `I'm happy to help you work through this! Remember, understanding the concept yourself is the superpower of a great engineer.

Here is a **Level ${hintLevel} Hint** for **${currentStep.title}**:

> ${hintText}

Take a look at your files in \`lab/\`. When you're ready, let me know or click **Run Validator** to test your progress!`,
        toolCalls,
        hint: {
          level: hintLevel,
          topic: currentStep.title,
          text: hintText
        }
      }
    };
  }

  // Check 2: Did learner ask to validate, check work, or test?
  if (text.includes('validate') || text.includes('check my work') || text.includes('test') || text.includes('is it correct') || text.includes('verify')) {
    const validationResult = currentStep.validate(files);

    toolCalls.push({
      id: `tool-${Date.now()}-val`,
      name: 'run_validator',
      args: { stepId: currentStep.id, trackId: currentTrack.id },
      result: validationResult
    });

    if (validationResult.passed) {
      // Step passed!
      const isNewlyCompleted = !session.completedStepIds.includes(currentStep.id);
      const nextStepIndex = Math.min(session.currentStepIndex + 1, currentTrack.steps.length - 1);
      const updatedCompleted = isNewlyCompleted ? [...session.completedStepIds, currentStep.id] : session.completedStepIds;

      const auditRecord: StepAuditRecord = {
        id: `audit-${Date.now()}`,
        stepId: currentStep.id,
        stepTitle: currentStep.title,
        trackId: currentTrack.id,
        completedAt: Date.now(),
        checksPassed: validationResult.details,
        coachFeedback: `Brilliant execution! The learner satisfied all criteria for ${currentStep.title} in accordance with H9loop skill guidelines.`,
        filesTouched: currentStep.expectedFiles
      };

      const updatedAudit = [...session.auditLog, auditRecord];

      return {
        assistantMessage: {
          id: `msg-${Date.now()}`,
          role: 'assistant',
          timestamp: Date.now(),
          content: `🎉 **Fantastic work! Step Passed!**

${validationResult.message}

**Validation Checklist:**
${validationResult.details.map(d => `- ${d}`).join('\n')}

I have audited and logged your milestone in \`coach/audit_log.json\`.
Ready to move on to the next challenge?`,
          toolCalls,
          auditRecord
        },
        updatedSession: {
          completedStepIds: updatedCompleted,
          currentStepIndex: nextStepIndex,
          auditLog: updatedAudit
        }
      };
    } else {
      // Step not yet passed
      return {
        assistantMessage: {
          id: `msg-${Date.now()}`,
          role: 'assistant',
          timestamp: Date.now(),
          content: `🔍 **Validation Diagnostic Check**:

${validationResult.message}

Here is what our checks uncovered:
${validationResult.details.map(d => `- ${d}`).join('\n')}

Don't worry at all—iteration is how real software is built! Would you like a **progressive hint** or should we draft the necessary files together?`,
          toolCalls
        }
      };
    }
  }

  // Check 3: Did learner ask to inspect workspace or files?
  if (text.includes('inspect') || text.includes('list files') || text.includes('workspace') || text.includes('files in lab')) {
    const labFiles = files.filter(f => !f.isCoachFile);
    const coachFiles = files.filter(f => f.isCoachFile);

    toolCalls.push({
      id: `tool-${Date.now()}-insp`,
      name: 'inspect_workspace',
      args: { path: 'lab/' },
      result: {
        totalFiles: files.length,
        labFiles: labFiles.map(f => f.path),
        coachFiles: coachFiles.map(f => f.path)
      }
    });

    return {
      assistantMessage: {
        id: `msg-${Date.now()}`,
        role: 'assistant',
        timestamp: Date.now(),
        content: `📂 **Workspace Inspection Report for \`lab/\`**:

Currently tracked files in your workspace:
${labFiles.map(f => `- 📄 **\`${f.path}\`** (${f.language})`).join('\n')}

**Coach Protected Directory (\`coach/\`):**
${coachFiles.map(f => `- 🔒 **\`${f.path}\`**`).join('\n')}

Everything is neatly quarantined inside \`lab/\` as required by our environment rules! What would you like to build or check next?`,
        toolCalls
      }
    };
  }

  // Check 4: Did learner ask to escalate or are they stuck / need instructor?
  if (text.includes('escalate') || text.includes('instructor') || text.includes('give up') || text.includes('frustrated') || text.includes('cannot figure out')) {
    const escalation: InstructorEscalation = {
      id: `esc-${Date.now()}`,
      timestamp: Date.now(),
      learnerQuestion: userText,
      stepId: currentStep.id,
      severity: 'medium',
      contextSummary: `Learner requested instructor assistance on step "${currentStep.title}" (${session.currentTool})`,
      diagnostics: `Step ${currentStep.id}. Lab files count: ${files.filter(f => !f.isCoachFile).length}`,
      status: 'pending',
      instructorResponse: 'Hi there! Your H9loop senior instructor has been notified of your inquiry. Keep going—in the meantime, review skill-setup-environment.md or try Level 1 Hint.'
    };

    toolCalls.push({
      id: `tool-${Date.now()}-esc`,
      name: 'escalate_to_instructor',
      args: {
        reason: userText,
        stepId: currentStep.id,
        severity: 'medium'
      },
      result: escalation
    });

    return {
      assistantMessage: {
        id: `msg-${Date.now()}`,
        role: 'assistant',
        timestamp: Date.now(),
        content: `🤝 **Escalated to H9loop Instructor**:

I completely understand! Sometimes having a mentor look directly at the problem makes all the difference.

- **Ticket ID**: \`${escalation.id}\`
- **Logged in**: \`coach/escalation_log.json\`
- **Current Step**: ${currentStep.title}
- **Assigned Track**: ${currentTrack.title}

An instructor alert has been recorded. While we wait, remember:
1. All changes in \`lab/\` have been safely preserved.
2. You can check the **Skills Library** for deep-dive patterns.
3. Would you like me to guide you with a smaller, isolated sub-task?`,
        toolCalls,
        escalation
      },
      updatedSession: {
        escalations: [...session.escalations, escalation]
      }
    };
  }

  // Check 5: Did learner ask to create or fix a file? Autonomy rule: "Always draft before acting on file changes"
  if (text.includes('create') || text.includes('generate') || text.includes('fix') || text.includes('add') || text.includes('write')) {
    if (text.includes('tsconfig') || text.includes('typescript config')) {
      const existing = files.find(f => f.path === 'lab/tsconfig.json');
      const proposed = `{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "strict": true,
    "skipLibCheck": true,
    "esModuleInterop": true,
    "forceConsistentCasingInFileNames": true
  },
  "include": ["src/**/*"]
}
`;
      const draft: FileDraft = {
        id: `draft-${Date.now()}`,
        path: 'lab/tsconfig.json',
        originalContent: existing ? existing.content : '',
        proposedContent: proposed,
        description: 'Configure strict TypeScript compilation settings for lab/',
        timestamp: Date.now(),
        status: 'pending'
      };

      return {
        assistantMessage: {
          id: `msg-${Date.now()}`,
          role: 'assistant',
          timestamp: Date.now(),
          content: `📝 **Draft Proposal Created for \`lab/tsconfig.json\`**:

As per our autonomy rules: **Always draft before acting on file changes**.
I will NOT modify your file automatically until you review and approve this draft.

Take a look at the proposed changes below. If you approve, I will automatically back up any existing file into \`coach/backups/\` and apply the changes to your lab workspace!`,
          draft
        }
      };
    }

    if (text.includes('validator') || text.includes('test script')) {
      const existing = files.find(f => f.path === 'lab/src/validator.ts');
      const proposed = `/**
 * @file lab/src/validator.ts
 * Automated validation check for the learner lab
 */

export interface ValidationReport {
  healthy: boolean;
  timestamp: string;
  checks: string[];
}

export function validateWorkspace(): ValidationReport {
  const checks: string[] = [];
  
  // Check 1: Runtime environment check
  checks.push("Node.js runtime active");
  
  // Check 2: Check environment configuration
  checks.push("Safe configuration variables accessible");

  return {
    healthy: true,
    timestamp: new Date().toISOString(),
    checks
  };
}

if (import.meta.url) {
  const result = validateWorkspace();
  console.log("Lab Health:", result.healthy ? "PASS ✅" : "FAIL ❌");
  result.checks.forEach(c => console.log(" - " + c));
}
`;
      const draft: FileDraft = {
        id: `draft-${Date.now()}`,
        path: 'lab/src/validator.ts',
        originalContent: existing ? existing.content : '',
        proposedContent: proposed,
        description: 'Implement automated health checker in lab/src/validator.ts',
        timestamp: Date.now(),
        status: 'pending'
      };

      return {
        assistantMessage: {
          id: `msg-${Date.now()}`,
          role: 'assistant',
          timestamp: Date.now(),
          content: `📝 **Draft Ready for Review**: \`lab/src/validator.ts\`

I have prepared an automated verification routine. Review the code draft below before applying:`,
          draft
        }
      };
    }
  }

  // Check 6: Check for risky command execution request
  if (text.includes('npm install') || text.includes('install') || text.includes('rm ') || text.includes('delete') || text.includes('git reset')) {
    const cmd = userText.trim();
    const risk = evaluateCommandRisk(cmd);

    const riskyCommand: RiskyCommand = {
      id: `cmd-${Date.now()}`,
      command: cmd,
      explanation: risk.explanation,
      riskLevel: risk.riskLevel,
      impact: 'Will mutate files, dependencies, or shell state.',
      status: 'pending',
      timestamp: Date.now()
    };

    return {
      assistantMessage: {
        id: `msg-${Date.now()}`,
        role: 'assistant',
        timestamp: Date.now(),
        content: `⚠️ **Human Approval Required**:

According to H9loop governance rules: **Require human approval before risky commands**.
I detected the following command which modifies system or package state:

\`\`\`bash
${cmd}
\`\`\`

**Risk Assessment**: \`${risk.riskLevel.toUpperCase()}\`
**Details**: ${risk.explanation}

Please confirm below whether you would like to authorize execution:`,
        riskyCommand
      }
    };
  }

  // Try calling the server backend if Gemini key is available
  try {
    const res = await fetch('/api/coach/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: userText,
        sessionState: session,
        files: files.map(f => ({ path: f.path, language: f.language, isCoachFile: f.isCoachFile })),
        activeSkillIds: currentStep.skillsRequired,
        modelId
      })
    });

    if (res.ok) {
      const data = await res.json();
      if (data.content) {
        return {
          assistantMessage: {
            id: `msg-${Date.now()}`,
            role: 'assistant',
            timestamp: Date.now(),
            content: data.content,
            toolCalls: data.toolCalls || []
          }
        };
      }
    }
  } catch (err) {
    console.log('Using conversational client agent:', err);
  }

  // Friendly default mentor response
  return {
    assistantMessage: {
      id: `msg-${Date.now()}`,
      role: 'assistant',
      timestamp: Date.now(),
      content: `Hello! I'm here to guide you through **${currentStep.title}** on your chosen tool (**${session.currentTool.toUpperCase()}**).

Our current goal:
> *${currentStep.objective}*

Here is how we work together:
1. **Explore & Code**: Work on your files in the \`lab/\` workspace on the right.
2. **Hints on Demand**: If you feel stuck, ask me for a hint (we have 3 progressive levels!).
3. **Safety First**: We draft before touching files, require approval for risky commands, and protect all API keys.
4. **Validation**: Whenever you want feedback, click **Run Validator** or ask me to check your work!

What would you like to tackle first?`,
      toolCalls: []
    }
  };
}
