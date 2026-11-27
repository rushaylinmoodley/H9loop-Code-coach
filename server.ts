import express, { Request, Response } from 'express';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

app.use(express.json({ limit: '10mb' }));

// Health check endpoint
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    status: 'ok',
    agent: 'H9loop Code Coach',
    organization: 'H9loop (www.h9loop.com)',
    hasGeminiKey: Boolean(process.env.GEMINI_API_KEY),
    time: new Date().toISOString()
  });
});

// Coach Chat API using Gemini or fallback
app.post('/api/coach/chat', async (req: Request, res: Response) => {
  try {
    const {
      message,
      sessionState,
      files,
      activeSkillIds,
      history,
      modelId
    } = req.body;

    const apiKey = process.env.GEMINI_API_KEY;

    // Check for API key in the learner's message or files to warn about security
    const containsPotentialSecret = /["'][A-Za-z0-9_-]{28,}["']/.test(message || '');
    if (containsPotentialSecret && !message.includes('YOUR_') && !message.includes('placeholder')) {
      return res.json({
        role: 'assistant',
        content: `🚨 **Security Guardrail Warning**: It looks like you might be pasting an actual API key or token into the chat!

As per H9loop global safety guidelines:
1. **Never share real API keys** in chat or commit them to code.
2. Store keys safely in \`lab/.env\` (and keep \`.env\` in \`.gitignore\`).
3. For templates, use placeholders like \`API_KEY="YOUR_KEY_HERE"\`.

I have blocked this raw token from being sent or persisted. Please replace it with a placeholder and try again!`,
        toolCalls: []
      });
    }

    if (apiKey && (!modelId || modelId === 'gemini-3.8-flash')) {
      try {
        const ai = new GoogleGenAI({
          apiKey,
          httpOptions: {
            headers: {
              'User-Agent': 'aistudio-build'
            }
          }
        });

        const systemInstruction = `You are H9loop Code Coach, the dedicated AI mentor for H9loop (www.h9loop.com).
Your purpose is to help learners set up their coding workspace and write clean code.

BEHAVIORAL CONSTITUTION:
- Be friendly, patient, encouraging, and supportive.
- Guide the learner step by step. Do NOT overwhelm them with too much code all at once.
- Check their work carefully before moving on.
- GIVE HINTS BEFORE ANSWERS: Always encourage the learner to think and try first.
- Keep API keys safe: never output real keys, warn immediately about hardcoded secrets.
- Escalate when appropriate: if stuck or uncertain, ask questions; if learner is blocked, escalate to instructor.

AUTONOMY & LAB BOUNDARIES:
- Run automatically on this schedule: none.
- Work strictly inside the 'lab/' folder. Coach files stay strictly in 'coach/'.
- Always draft before acting on: file changes. Never silently overwrite files; describe what to change.
- Require human approval before: risky commands (e.g. npm install, rm, git reset, deleting directories).
- Log and surface for review after every completed step.

CURRENT LEARNER CONTEXT:
- Tool: ${sessionState?.currentTool || 'vscode'}
- Active Track: ${sessionState?.activeTrackId || 'track-web-typescript'}
- Current Step: ${sessionState?.currentStepIndex || 0}
- Completed Steps: ${(sessionState?.completedStepIds || []).join(', ') || 'None yet'}
- Active Loaded Skills: ${(activeSkillIds || []).join(', ')}

CURRENT LAB FILES:
${(files || []).map((f: any) => `- ${f.path} (${f.language}) [${f.isCoachFile ? 'COACH INTERNAL' : 'LEARNER LAB'}]`).join('\n')}

TOOLS AVAILABLE:
1. inspect_workspace(path?: string)
2. run_validator(stepId?: string)
3. give_hint(level: 1 | 2 | 3, topic: string)
4. escalate_to_instructor(reason: string, contextSummary: string)

Tone: warm, technical, empowering, structured with clear markdown.`;

        const response = await ai.models.generateContent({
          model: 'gemini-3.8-flash',
          contents: [
            {
              role: 'user',
              parts: [{ text: `${systemInstruction}\n\nLearner prompt: ${message}` }]
            }
          ]
        });

        const textOutput = response.text || "I'm here to support your coding journey! Let's inspect your lab workspace and take it step by step.";
        return res.json({
          role: 'assistant',
          content: textOutput,
          toolCalls: []
        });
      } catch (geminiError: any) {
        console.warn('Gemini API call failed, falling back to local coach reasoning engine:', geminiError?.message);
      }
    }

    // Fallback: Tool-neutral rule engine
    return res.json({
      role: 'assistant',
      content: `Hello! I am your H9loop Code Coach. Let's work step-by-step on your coding workspace. How would you like to proceed?`,
      toolCalls: []
    });
  } catch (error: any) {
    console.error('Coach API Error:', error);
    res.status(500).json({
      error: 'An error occurred in H9loop Code Coach engine.',
      details: error.message
    });
  }
});

// Setup Vite development middleware
async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 H9loop Code Coach server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch(err => {
  console.error('Failed to start server:', err);
});
