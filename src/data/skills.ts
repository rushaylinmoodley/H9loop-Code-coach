import { CoachSkill } from '../types';

export const COACH_SKILLS: CoachSkill[] = [
  {
    id: 'skill-setup-environment',
    filename: 'skill-setup-environment.md',
    title: 'Workspace & Environment Setup',
    category: 'Environment',
    description: 'Guidelines for configuring terminal, node/python runtime, editor configs, and safe environment variable handling.',
    content: `# Skill: Setup Environment (skill-setup-environment.md)

## Objective
Establish a clean, reproducible, and secure development workspace for the learner.

## Workspace Conventions
1. **Isolated Lab Directory**: All learner workspace files MUST reside inside the \`lab/\` directory.
2. **Coach Protected Directory**: Coach telemetry, persistent state, backups, and logs reside inside \`coach/\`.
3. **Secrets Safety**:
   - Never place raw API keys into code or commit them to version control.
   - Always draft \`.env.example\` with placeholder strings like \`API_KEY="YOUR_KEY_HERE"\`.
   - Before running code, warn the learner if an actual credential or token appears in code.

## Environment Checklist
- Check Node.js runtime: Node >= 18 or 20 LTS.
- Verify package manager: \`npm\`, \`pnpm\`, or \`bun\`.
- Ensure TypeScript configuration (\`tsconfig.json\`) enforces \`strict: true\`.
- Verify Git repository initialization with a standard \`.gitignore\` (ignoring \`node_modules\`, \`.env\`, \`dist\`).

## Editor & Tool Integration
- **VS Code**: Recommended settings in \`.vscode/settings.json\` for formatting on save.
- **Cursor / Windsurf**: Rules in \`.cursorrules\` or AI prompt instructions ensuring tool neutrality.
- **Terminal**: Bash or Zsh with clear current working directory awareness.
`
  },
  {
    id: 'skill-hierarchy-and-rules',
    filename: 'skill-hierarchy-and-rules.md',
    title: 'Hierarchy & Autonomy Rules',
    category: 'Governance',
    description: 'Strict behavioral hierarchy: API key protection, draft before mutate, human approvals for risky commands, and audit logs.',
    content: `# Skill: Hierarchy and Rules (skill-hierarchy-and-rules.md)

## Guiding Principles & Priority Hierarchy
1. **Safety & API Key Protection**: Absolute top priority. Never output secret keys or write them to persistent unmasked storage.
2. **Autonomy Guardrails**:
   - **Always Draft Before Mutating**: Never silently overwrite a learner's files. Generate a visual diff / draft, explain the changes, and wait for confirmation.
   - **Require Human Approval for Risky Commands**: Commands involving deletion (\`rm\`), destructive Git actions (\`git reset --hard\`), package installs with scripts, or environment mutations require explicit human sign-off.
   - **Automatic Backup Before Write**: Every time a file in \`lab/\` is about to change, write a backup copy to \`coach/backups/<filename>.<timestamp>.bak\`.
3. **Check Work Carefully Before Moving On**:
   - Run the workspace validator after every step.
   - Verify file contents, syntax, and test status before declaring a step completed.
4. **Log and Surface for Review**:
   - Record an audit log entry in \`coach/session_state.json\` and surface the review badge after every completed milestone.
5. **Progressive Assistance**:
   - If uncertain, ask the learner a clarifying question first.
   - If still unsure, or if learner is blocked, escalate to the instructor.
`
  },
  {
    id: 'skill-review-skill',
    filename: 'skill-review-skill.md',
    title: 'Code Review & Validation Skill',
    category: 'Quality Assurance',
    description: 'Step-by-step code review methodology: checking syntax, error boundaries, naming conventions, and educational feedback.',
    content: `# Skill: Review Skill (skill-review-skill.md)

## Objective
Provide constructive, encouraging, and pedagogically sound code reviews for the learner.

## Review Stages
1. **Correctness & Functionality**: Does the code perform the exact task requested in the step objective?
2. **Readability & Standards**: Are variables cleanly named? Are comments concise and explanatory?
3. **Safety & Edge Cases**: Are invalid inputs handled gracefully? Are error boundaries present?
4. **Pedagogical Feedback**:
   - Highlight what the learner did exceptionally well.
   - Frame improvements as exciting learning opportunities.
   - Avoid overwhelming the learner with unrelated refactorings.

## Review Format
\`\`\`markdown
### 🌟 Step Review: [Step Title]
- **Status**: Passed / Needs Minor Polish
- **What Worked Well**: [Praise specific code choices]
- **Things to Keep in Mind**: [Friendly tip on standard conventions]
- **Next Step Unlocked**: [Brief teaser for the upcoming task]
\`\`\`
`
  },
  {
    id: 'skill-mcp',
    filename: 'skill-mcp.md',
    title: 'Model Context Protocol (MCP)',
    category: 'Protocols',
    description: 'Architecture and configuration of MCP servers to equip AI coding assistants with local tools and context.',
    content: `# Skill: Model Context Protocol (skill-mcp.md)

## Overview
Model Context Protocol (MCP) is an open standard that enables AI models and developer tools (Claude Desktop, Cursor, Windsurf, Zed) to securely connect to external data sources, local file systems, and tools.

## MCP Core Concepts
- **Hosts**: Coding agents and IDEs (Cursor, Windsurf, Claude Desktop, H9loop Code Coach).
- **Servers**: Lightweight services exposing specific capabilities via JSON-RPC over stdio or SSE.
- **Primitives**:
  1. *Resources*: File contents, database schemas, log streams.
  2. *Tools*: Callable functions with JSON schemas (e.g. \`inspect_workspace\`, \`run_validator\`).
  3. *Prompts*: Reusable prompt templates.

## Configuration Schema
In \`lab/mcp_config.json\` or IDE-specific paths:
\`\`\`json
{
  "mcpServers": {
    "h9loop-lab-tools": {
      "command": "node",
      "args": ["coach/tools/mcp-server.js"],
      "env": {
        "LAB_ROOT": "./lab"
      }
    }
  }
}
\`\`\`

## Safety with MCP
- Prompt for confirmation before invoking destructive tools.
- Never grant arbitrary network access or bash execution without sandboxing.
`
  },
  {
    id: 'skill-plan-and-refine',
    filename: 'skill-plan-and-refine.md',
    title: 'Plan and Refine Methodology',
    category: 'Architecture',
    description: 'Structured two-phase workflow: drafting an atomic implementation plan, reviewing with learner, and refining progressively.',
    content: `# Skill: Plan and Refine (skill-plan-and-refine.md)

## Purpose
Prevent overwhelm and coding regressions by planning thoroughly before writing code.

## Phase 1: Plan
1. **Analyze Requirements**: What is the learner trying to accomplish?
2. **Break into Atomic Steps**: Each step should take 5-15 minutes and produce a verifiable checkpoint.
3. **Identify Dependencies**: Required libraries, configuration files, and types.
4. **Draft Plan Outline**: Share the 3-5 step plan with the learner for their thoughts.

## Phase 2: Refine
1. **Iterate on Feedback**: Adjust based on learner preferences or tool constraints.
2. **Execute Step-by-Step**: Never skip ahead without validating the active step.
3. **Checkpoint Often**: Keep the persistent session state updated at each milestone.
`
  },
  {
    id: 'skill-sessions',
    filename: 'skill-sessions.md',
    title: 'Persistent Sessions & Memory',
    category: 'State Management',
    description: 'Managing session lifecycle, progress tracking, audit logging, file backups, and seamless state restoration.',
    content: `# Skill: Sessions & Memory (skill-sessions.md)

## Objective
Maintain unbroken continuity across learner sessions and provide an immutable audit trail of learning.

## Persistent Storage Architecture
- **Storage Location**: Virtual \`coach/session_state.json\` backed up to browser \`localStorage\`.
- **Stored State Properties**:
  - \`learnerName\`: Identifier or pseudonym.
  - \`currentTool\`: VS Code, Cursor, Windsurf, or Terminal.
  - \`activeTrackId\`: Current learning pathway.
  - \`currentStepIndex\`: Current active step number.
  - \`completedStepIds\`: Array of verified step IDs.
  - \`auditLog\`: Array of validated step audit records with timestamps.
  - \`backups\`: List of automatic file snapshots before edits.
  - \`escalations\`: Open and resolved instructor tickets.

## Hygiene & Privacy
- **Zero PII**: Do not store email addresses, credit cards, or personal identifiers.
- **Safe Sanitization**: If the learner accidentally pastes a secret key, replace it with \`[REDACTED_API_KEY]\` before persisting to \`coach/session_state.json\`.
`
  }
];
