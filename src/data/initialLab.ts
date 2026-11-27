import { LabFile } from '../types';

export const INITIAL_LAB_FILES: LabFile[] = [
  {
    path: 'lab/package.json',
    name: 'package.json',
    language: 'json',
    isCoachFile: false,
    lastModified: Date.now(),
    content: `{
  "name": "h9loop-learner-lab",
  "version": "1.0.0",
  "description": "H9loop coding workspace sandbox",
  "type": "module",
  "scripts": {
    "dev": "tsx src/index.ts",
    "test": "tsx src/validator.ts"
  },
  "dependencies": {},
  "devDependencies": {
    "typescript": "^5.4.0",
    "tsx": "^4.7.0"
  }
}
`
  },
  {
    path: 'lab/.env.example',
    name: '.env.example',
    language: 'bash',
    isCoachFile: false,
    lastModified: Date.now(),
    content: `# H9loop Lab Environment Configuration Template
# KEEP API KEYS SAFE: Never commit real keys or paste them in shared code!
# Duplicate this file as .env and replace placeholders with your private credentials.

PORT=3000
ENVIRONMENT=development

# Simulated AI Service API key placeholder
API_KEY="YOUR_SECURE_API_KEY_HERE"
`
  },
  {
    path: 'lab/.gitignore',
    name: '.gitignore',
    language: 'bash',
    isCoachFile: false,
    lastModified: Date.now(),
    content: `# H9loop Safe Git Ignore Rules
node_modules/
.env
.env.local
*.bak
dist/
build/
.DS_Store
`
  },
  {
    path: 'lab/src/index.ts',
    name: 'index.ts',
    language: 'typescript',
    isCoachFile: false,
    lastModified: Date.now(),
    content: `/**
 * @file lab/src/index.ts
 * H9loop Learner Workspace Entrypoint
 */

export function main() {
  try {
    console.log("🚀 H9loop Workspace Initialized successfully!");
    console.log("Ready to build and refine code with H9loop Code Coach.");
  } catch (error) {
    console.error("An error occurred during startup:", error);
  }
}

// Run main
main();
`
  },
  {
    path: 'coach/session_state.json',
    name: 'session_state.json',
    language: 'json',
    isCoachFile: true,
    lastModified: Date.now(),
    content: `{
  "agent": "H9loop Code Coach",
  "organization": "H9loop (www.h9loop.com)",
  "learner": "Learner",
  "activeTrack": "track-web-typescript",
  "currentStep": 0,
  "completedSteps": [],
  "tool": "vscode",
  "autonomyRules": {
    "schedule": "none",
    "alwaysDraftBeforeActingOnFileChanges": true,
    "requireHumanApprovalBeforeRiskyCommands": true,
    "logAndSurfaceReviewAfterEveryCompletedStep": true,
    "escalateWhenUncertain": true
  },
  "lastUpdated": "${new Date().toISOString()}"
}
`
  },
  {
    path: 'coach/README.md',
    name: 'README.md',
    language: 'markdown',
    isCoachFile: true,
    lastModified: Date.now(),
    content: `# H9loop Code Coach Internal Directory

This directory (\`coach/\`) is managed by H9loop Code Coach.
All learner coding activity happens exclusively in \`lab/\`.

## Internal Contents
- \`session_state.json\`: Persistent memory tracking learner progress, tool, and completed steps.
- \`audit_log.json\`: Review summaries and verification stamps logged after every completed milestone.
- \`escalation_log.json\`: Instructor escalation records when learner needs senior guidance.
- \`backups/\`: Timestamped snapshots of files created before any mutation.
`
  },
  {
    path: 'coach/audit_log.json',
    name: 'audit_log.json',
    language: 'json',
    isCoachFile: true,
    lastModified: Date.now(),
    content: `[]
`
  },
  {
    path: 'coach/escalation_log.json',
    name: 'escalation_log.json',
    language: 'json',
    isCoachFile: true,
    lastModified: Date.now(),
    content: `[]
`
  }
];
