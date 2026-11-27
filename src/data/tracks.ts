import { LabFile, LabTrack } from '../types';

export const LAB_TRACKS: LabTrack[] = [
  {
    id: 'track-web-typescript',
    title: 'Modern TypeScript & Workspace Setup',
    category: 'Fundamentals',
    description: 'Learn to set up a clean, strict TypeScript environment with safe config, .gitignore, and zero leaked secrets.',
    steps: [
      {
        id: 'step-env-init',
        title: 'Step 1: Workspace Manifest & Secrets Security',
        objective: 'Create lab/package.json with basic metadata and a safe .env.example with placeholders. Never put real keys in code!',
        expectedFiles: ['lab/package.json', 'lab/.env.example', 'lab/.gitignore'],
        skillsRequired: ['skill-setup-environment.md', 'skill-hierarchy-and-rules.md'],
        hints: [
          'Level 1: Focus on the root configuration files. You need package.json with scripts and .env.example with placeholder keys.',
          'Level 2: Make sure lab/package.json has "name", "version", and "type": "module". In .env.example, specify API_KEY="YOUR_API_KEY_HERE".',
          'Level 3: Also ensure lab/.gitignore contains "node_modules", ".env", and "dist" to prevent committing secrets.'
        ],
        validate: (files: LabFile[]) => {
          const pkg = files.find(f => f.path === 'lab/package.json');
          const envEx = files.find(f => f.path === 'lab/.env.example');
          const gitignore = files.find(f => f.path === 'lab/.gitignore');

          const details: string[] = [];
          if (!pkg) {
            details.push('❌ Missing lab/package.json');
          } else {
            try {
              const parsed = JSON.parse(pkg.content);
              if (parsed.name && parsed.version) {
                details.push('✅ lab/package.json has valid name and version');
              } else {
                details.push('⚠️ lab/package.json is missing required "name" or "version"');
              }
            } catch {
              details.push('❌ lab/package.json has invalid JSON syntax');
            }
          }

          if (!envEx) {
            details.push('❌ Missing lab/.env.example template');
          } else {
            if (envEx.content.includes('AI') || envEx.content.includes('KEY') || envEx.content.includes('PORT')) {
              details.push('✅ lab/.env.example contains placeholder configuration variables');
            } else {
              details.push('⚠️ lab/.env.example should define sample environment variables');
            }
          }

          if (!gitignore) {
            details.push('❌ Missing lab/.gitignore');
          } else {
            if (gitignore.content.includes('.env') && gitignore.content.includes('node_modules')) {
              details.push('✅ lab/.gitignore correctly ignores .env and node_modules');
            } else {
              details.push('⚠️ lab/.gitignore should ignore .env and node_modules');
            }
          }

          const passed = details.length >= 3 && details.every(d => d.startsWith('✅'));
          return {
            passed,
            message: passed ? 'Workspace structure and secret safety initialized cleanly!' : 'Some requirements are not yet complete.',
            details
          };
        }
      },
      {
        id: 'step-tsconfig',
        title: 'Step 2: Strict TypeScript Configuration',
        objective: 'Configure lab/tsconfig.json with strict type checking, ES2022 target, and moduleResolution.',
        expectedFiles: ['lab/tsconfig.json'],
        skillsRequired: ['skill-setup-environment.md'],
        hints: [
          'Level 1: TypeScript needs a configuration file in lab/ with compilerOptions.',
          'Level 2: Ensure "strict": true and "target": "ES2022" are specified under compilerOptions.',
          'Level 3: Add "module": "ESNext", "moduleResolution": "bundler" or "node", and "skipLibCheck": true in lab/tsconfig.json.'
        ],
        validate: (files: LabFile[]) => {
          const tsconfig = files.find(f => f.path === 'lab/tsconfig.json');
          const details: string[] = [];

          if (!tsconfig) {
            details.push('❌ Missing lab/tsconfig.json');
            return { passed: false, message: 'tsconfig.json not found in lab folder', details };
          }

          try {
            const parsed = JSON.parse(tsconfig.content);
            const opts = parsed.compilerOptions || {};
            if (opts.strict === true) {
              details.push('✅ Strict mode enabled ("strict": true)');
            } else {
              details.push('❌ "strict": true is required in compilerOptions');
            }

            if (opts.target) {
              details.push(`✅ Target specified: ${opts.target}`);
            } else {
              details.push('⚠️ Consider specifying a target like "ES2022"');
            }

            const passed = opts.strict === true && Boolean(opts.target);
            return {
              passed,
              message: passed ? 'TypeScript compiler options verified and strict!' : 'TypeScript settings need adjustment.',
              details
            };
          } catch {
            details.push('❌ Invalid JSON in lab/tsconfig.json');
            return { passed: false, message: 'JSON syntax error in lab/tsconfig.json', details };
          }
        }
      },
      {
        id: 'step-app-entry',
        title: 'Step 3: Safe Application Entrypoint',
        objective: 'Create lab/src/index.ts that loads environment settings safely, includes an error handler, and logs a welcome message.',
        expectedFiles: ['lab/src/index.ts'],
        skillsRequired: ['skill-hierarchy-and-rules.md', 'skill-review-skill.md'],
        hints: [
          'Level 1: Create a source directory lab/src/ and add index.ts as your main module.',
          'Level 2: Implement a main() or startApp() function that checks for required environment variables with a try/catch block.',
          'Level 3: Ensure lab/src/index.ts exports or runs an entry function with polite logging and proper error catching.'
        ],
        validate: (files: LabFile[]) => {
          const entry = files.find(f => f.path === 'lab/src/index.ts');
          const details: string[] = [];

          if (!entry) {
            details.push('❌ Missing lab/src/index.ts');
            return { passed: false, message: 'Application entry file lab/src/index.ts missing', details };
          }

          const content = entry.content;
          if (content.length > 50) {
            details.push('✅ lab/src/index.ts has implementation code');
          } else {
            details.push('⚠️ lab/src/index.ts appears nearly empty');
          }

          if (content.includes('try') || content.includes('catch') || content.includes('Error')) {
            details.push('✅ Error handling pattern detected');
          } else {
            details.push('⚠️ Recommended: Add try/catch or error boundary handling');
          }

          if (content.includes('console.log') || content.includes('logger')) {
            details.push('✅ Logging output present');
          }

          // Check for hardcoded API keys
          const potentialSecrets = content.match(/["'][A-Za-z0-9_-]{25,}["']/);
          if (potentialSecrets && !content.includes('YOUR_') && !content.includes('placeholder')) {
            details.push('🚨 Warning: Potential hardcoded secret found! Keep API keys in .env only.');
            return { passed: false, message: 'Security check failed: Hardcoded key detected', details };
          }

          const passed = content.length > 50 && (content.includes('try') || content.includes('catch') || content.includes('Error'));
          return {
            passed,
            message: passed ? 'Entrypoint code verified with error handling and safe patterns!' : 'Entrypoint needs more robust error handling.',
            details
          };
        }
      },
      {
        id: 'step-validator',
        title: 'Step 4: Automated Verification Suite',
        objective: 'Create lab/src/validator.ts that provides a test or check function to verify application health.',
        expectedFiles: ['lab/src/validator.ts'],
        skillsRequired: ['skill-review-skill.md', 'skill-plan-and-refine.md'],
        hints: [
          'Level 1: Build a self-checking test script in lab/src/validator.ts.',
          'Level 2: Define and export a function `validateWorkspace(): { healthy: boolean, checks: string[] }`.',
          'Level 3: Run the check function and report any missing configs or runtime anomalies.'
        ],
        validate: (files: LabFile[]) => {
          const val = files.find(f => f.path === 'lab/src/validator.ts');
          const details: string[] = [];

          if (!val) {
            details.push('❌ Missing lab/src/validator.ts');
            return { passed: false, message: 'lab/src/validator.ts not found', details };
          }

          const c = val.content;
          if (c.includes('export') || c.includes('function') || c.includes('const validate')) {
            details.push('✅ Exports validator functions');
          } else {
            details.push('⚠️ Needs an exported validation routine');
          }

          if (c.includes('return') && (c.includes('boolean') || c.includes('true') || c.includes('status'))) {
            details.push('✅ Returns structured verification results');
          }

          const passed = details.length >= 2 && details.every(d => d.startsWith('✅'));
          return {
            passed,
            message: passed ? 'All 4 steps complete! Web workspace successfully configured.' : 'Validation script needs completion.',
            details
          };
        }
      }
    ]
  },
  {
    id: 'track-mcp-integration',
    title: 'Model Context Protocol (MCP) Setup',
    category: 'Agent Tooling',
    description: 'Build an MCP server configuration that exposes lab resources and validator tools to AI coding assistants.',
    steps: [
      {
        id: 'step-mcp-schema',
        title: 'Step 1: MCP Server Manifest & Schema',
        objective: 'Create lab/mcp_server.json declaring server name, capabilities, and tool schemas.',
        expectedFiles: ['lab/mcp_server.json'],
        skillsRequired: ['skill-mcp.md', 'skill-hierarchy-and-rules.md'],
        hints: [
          'Level 1: MCP servers declare their capabilities in a JSON file specifying tools and resources.',
          'Level 2: Define "name": "h9loop-mcp-lab" and "tools" array with "inspect_workspace" and "run_validator".',
          'Level 3: Follow standard JSON schema with inputSchema: { type: "object", properties: { ... } }.'
        ],
        validate: (files: LabFile[]) => {
          const mcp = files.find(f => f.path === 'lab/mcp_server.json');
          const details: string[] = [];
          if (!mcp) {
            details.push('❌ Missing lab/mcp_server.json');
            return { passed: false, message: 'mcp_server.json not found in lab', details };
          }

          try {
            const parsed = JSON.parse(mcp.content);
            if (parsed.name) details.push(`✅ MCP Server Name: ${parsed.name}`);
            if (Array.isArray(parsed.tools) && parsed.tools.length > 0) {
              details.push(`✅ ${parsed.tools.length} tool definitions registered`);
            } else {
              details.push('⚠️ Declare at least one tool in "tools" array');
            }
            const passed = Boolean(parsed.name && Array.isArray(parsed.tools) && parsed.tools.length > 0);
            return { passed, message: passed ? 'MCP server schema defined!' : 'Incomplete MCP server definition', details };
          } catch {
            return { passed: false, message: 'Invalid JSON in lab/mcp_server.json', details: ['❌ Syntax error in JSON'] };
          }
        }
      },
      {
        id: 'step-mcp-inspector',
        title: 'Step 2: Workspace Inspector Resource',
        objective: 'Create lab/src/mcp_inspector.ts to read file structures inside lab/ safely without traversing outside.',
        expectedFiles: ['lab/src/mcp_inspector.ts'],
        skillsRequired: ['skill-mcp.md', 'skill-setup-environment.md'],
        hints: [
          'Level 1: Create an inspector script that reads the lab directory.',
          'Level 2: Ensure path traversal checks prevent accessing files outside lab/.',
          'Level 3: Export an `inspect(directory: string)` method that returns file stats.'
        ],
        validate: (files: LabFile[]) => {
          const insp = files.find(f => f.path === 'lab/src/mcp_inspector.ts');
          const details: string[] = [];
          if (!insp) {
            return { passed: false, message: 'lab/src/mcp_inspector.ts missing', details: ['❌ Missing file'] };
          }
          if (insp.content.includes('inspect') || insp.content.includes('workspace')) {
            details.push('✅ Inspector functions implemented');
          }
          if (insp.content.includes('..') || insp.content.includes('resolve') || insp.content.includes('path')) {
            details.push('✅ Safe path handling included');
          }
          return { passed: details.length >= 2, message: 'Inspector resource ready!', details };
        }
      }
    ]
  }
];
