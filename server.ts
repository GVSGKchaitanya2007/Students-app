import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = 'gemini-4-hydrogen';

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in server environment.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function formatErrorStatus(err: unknown): { status: number; message: string } {
  const msg = err instanceof Error ? err.message : 'Unexpected server error';
  if (msg.includes('GEMINI_API_KEY')) {
    return { status: 503, message: 'AI service key is missing. Add GEMINI_API_KEY in Settings > Secrets.' };
  }
  if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')) {
    return { status: 429, message: 'AI request quota reached. Please wait a moment and try again.' };
  }
  if (msg.includes('403') || msg.includes('PERMISSION_DENIED') || msg.includes('API_KEY_INVALID')) {
    return { status: 403, message: 'Invalid or unauthorized Gemini API key. Check Settings > Secrets.' };
  }
  return { status: 500, message: msg };
}

interface StudentProfileInput {
  name: string;
  academicStage: string;
  major: string;
  institution?: string;
  targetRole: string;
  targetHorizon: string;
  weeklyHours: number;
  currentSkills: Array<{ name: string; level: string }>;
  learningStyle: string;
  biggestChallenge: string;
  motivation: string;
}

interface MilestoneInput {
  id: string;
  phase: string;
  title: string;
  description: string;
  whyItMatters: string;
  estimatedHours: number;
  skills: string[];
  status: string;
  dueLabel: string;
}

interface CheckInInput {
  date: string;
  energy: string;
  hoursLogged: number;
  summary: string;
  blocker?: string;
  mentorReply?: string;
}

interface InsightInput {
  category: string;
  observation: string;
}

function buildStudentContextBlock(
  profile: StudentProfileInput,
  milestones: MilestoneInput[] = [],
  checkIns: CheckInInput[] = [],
  insights: InsightInput[] = []
): string {
  const completedCount = milestones.filter((m) => m.status === 'completed').length;
  const activeMilestones = milestones.filter((m) => m.status === 'in_progress' || m.status === 'up_next');
  const skillsSummary = profile.currentSkills
    .map((s) => `${s.name} (${s.level})`)
    .join(', ');
  const recentCheckIns = checkIns
    .slice(0, 5)
    .map(
      (c) =>
        `- ${c.date} [Energy: ${c.energy}, ${c.hoursLogged}h]: ${c.summary}${c.blocker ? ` | Blocker: ${c.blocker}` : ''}`
    )
    .join('\n');
  const insightsText = insights.map((i) => `- [${i.category}] ${i.observation}`).join('\n');

  return [
    `STUDENT PROFILE:`,
    `Name: ${profile.name}`,
    `Stage: ${profile.academicStage} in ${profile.major}${profile.institution ? ` at ${profile.institution}` : ''}`,
    `Target Career Goal: ${profile.targetRole} (Horizon: ${profile.targetHorizon})`,
    `Available Weekly Study Time: ${profile.weeklyHours} hrs/week`,
    `Current Skills: ${skillsSummary || 'Not specified yet'}`,
    `Learning Style: ${profile.learningStyle}`,
    `Primary Challenge: ${profile.biggestChallenge}`,
    `Core Motivation: ${profile.motivation}`,
    ``,
    `COMPANION UNDERSTANDING (MEMORY):`,
    insightsText || '- Initial discovery phase; building baseline understanding.',
    ``,
    `ROADMAP PROGRESS: ${completedCount} of ${milestones.length} milestones completed.`,
    `NEXT / ACTIVE MILESTONES:`,
    activeMilestones
      .slice(0, 5)
      .map((m) => `- [${m.status}] ${m.title} (${m.phase}, ~${m.estimatedHours}h): ${m.description}`)
      .join('\n') || '- No active milestones yet.',
    ``,
    `RECENT CHECK-INS:`,
    recentCheckIns || '- No check-ins logged yet.',
  ].join('\n');
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // 1. Generate or recalibrate personalized career roadmap + initial student understanding
  app.post('/api/companion/roadmap', async (req, res) => {
    try {
      const { profile, existingMilestones = [], checkIns = [], insights = [], recalibrationNote } = req.body as {
        profile: StudentProfileInput;
        existingMilestones?: MilestoneInput[];
        checkIns?: CheckInInput[];
        insights?: InsightInput[];
        recalibrationNote?: string;
      };

      if (!profile || !profile.name || !profile.targetRole) {
        res.status(400).json({ error: 'Student profile name and target role are required.' });
        return;
      }

      const ai = getAiClient();
      const contextBlock = buildStudentContextBlock(profile, existingMilestones, checkIns, insights);

      const prompt = recalibrationNote
        ? `Recalibrate this student's career roadmap based on their updated reality and request: "${recalibrationNote}". Keep completed milestones in mind and generate an updated forward plan of 6 to 8 realistic, concrete milestones across 3 clear phases that fit their ${profile.weeklyHours} hrs/week capacity.`
        : `Design a realistic, deeply personalized career roadmap for this student from where they are today to their goal (${profile.targetRole} within ${profile.targetHorizon}). Respect their ${profile.weeklyHours} hrs/week study budget, their learning style (${profile.learningStyle}), and their primary challenge (${profile.biggestChallenge}). Create 6 to 8 concrete, non-generic milestones distributed across 3 progressive phases.`;

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: `${contextBlock}\n\nTASK:\n${prompt}`,
        config: {
          systemInstruction:
            'You are Wayfinder, a deeply perceptive, pragmatic personal career mentor for students. Avoid generic platitudes. Ground every milestone in tangible deliverables, real skills, and realistic weekly time budgets.',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              companionWelcome: {
                type: Type.STRING,
                description:
                  'A warm, perceptive 2-3 sentence note directly addressing the student by name, showing you understand their situation, constraints, and starting edge.',
              },
              strategicFocus: {
                type: Type.STRING,
                description: 'One concise sentence defining their highest-leverage focus right now.',
              },
              insights: {
                type: Type.ARRAY,
                description: '3 to 4 concise insights about how the student learns, what motivates them, and key watchouts.',
                items: {
                  type: Type.OBJECT,
                  properties: {
                    category: {
                      type: Type.STRING,
                      description: 'One of: Learning Pattern, Core Edge, Risk Watchout, Motivation',
                    },
                    observation: {
                      type: Type.STRING,
                      description: 'Specific 1-sentence observation tailored to this student.',
                    },
                  },
                  required: ['category', 'observation'],
                },
              },
              milestones: {
                type: Type.ARRAY,
                description: '6 to 8 ordered milestones across 3 phases.',
                items: {
                  type: Type.OBJECT,
                  properties: {
                    phase: {
                      type: Type.STRING,
                      description: 'Phase title, e.g. Phase 1: Foundations, Phase 2: Applied Proof, Phase 3: Market Readiness',
                    },
                    title: {
                      type: Type.STRING,
                      description: 'Specific, action-oriented milestone title (under 10 words).',
                    },
                    description: {
                      type: Type.STRING,
                      description: 'Concrete deliverable and approach (1-2 sentences).',
                    },
                    whyItMatters: {
                      type: Type.STRING,
                      description: 'Why this directly unlocks their specific target role.',
                    },
                    estimatedHours: {
                      type: Type.INTEGER,
                      description: 'Realistic total hours to complete (between 3 and 25).',
                    },
                    skills: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                      description: '1 to 3 core skills practiced.',
                    },
                    dueLabel: {
                      type: Type.STRING,
                      description: 'Relative timeframe label such as Weeks 1-2, Weeks 3-5, Month 2, etc.',
                    },
                  },
                  required: ['phase', 'title', 'description', 'whyItMatters', 'estimatedHours', 'skills', 'dueLabel'],
                },
              },
            },
            required: ['companionWelcome', 'strategicFocus', 'insights', 'milestones'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json(parsed);
    } catch (err) {
      const { status, message } = formatErrorStatus(err);
      res.status(status).json({ error: message });
    }
  });

  // 2. Process student check-in and return adaptive coaching + optional insight/roadmap tweak
  app.post('/api/companion/checkin', async (req, res) => {
    try {
      const { profile, milestones, checkIns, insights, newCheckIn } = req.body as {
        profile: StudentProfileInput;
        milestones: MilestoneInput[];
        checkIns: CheckInInput[];
        insights: InsightInput[];
        newCheckIn: CheckInInput;
      };

      const ai = getAiClient();
      const contextBlock = buildStudentContextBlock(profile, milestones, checkIns, insights);

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: `${contextBlock}\n\nNEW STUDENT CHECK-IN (${newCheckIn.date}):\nEnergy: ${newCheckIn.energy}\nHours invested: ${newCheckIn.hoursLogged}h\nUpdate: ${newCheckIn.summary}\n${newCheckIn.blocker ? `Blocker / Friction: ${newCheckIn.blocker}` : 'No blocker reported.'}`,
        config: {
          systemInstruction:
            'You are Wayfinder, the student’s personal AI career companion. Respond to their check-in with high emotional intelligence and sharp tactical advice. Acknowledge their actual energy level and blockers—never shame them for low-energy weeks. Give them one realistic next step.',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              mentorReply: {
                type: Type.STRING,
                description: '2 to 3 concise, grounded sentences responding directly to their update and energy level.',
              },
              nextSmallStep: {
                type: Type.STRING,
                description: 'One concrete, low-friction 20 to 45 minute action they can take next.',
              },
              newInsight: {
                type: Type.OBJECT,
                description: 'Optional new understanding gained from this check-in.',
                properties: {
                  category: {
                    type: Type.STRING,
                    description: 'Learning Pattern, Core Edge, Risk Watchout, or Motivation',
                  },
                  observation: {
                    type: Type.STRING,
                    description: 'Concise 1-sentence insight learned from this check-in.',
                  },
                },
                required: ['category', 'observation'],
              },
              suggestedFocusAdjustment: {
                type: Type.STRING,
                description: 'Short updated strategic focus sentence if needed, or empty string if unchanged.',
              },
            },
            required: ['mentorReply', 'nextSmallStep', 'newInsight', 'suggestedFocusAdjustment'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json(parsed);
    } catch (err) {
      const { status, message } = formatErrorStatus(err);
      res.status(status).json({ error: message });
    }
  });

  // 3. Streaming contextual mentor conversation
  app.post('/api/companion/chat', async (req, res) => {
    try {
      const { profile, milestones, checkIns, insights, history, message } = req.body as {
        profile: StudentProfileInput;
        milestones: MilestoneInput[];
        checkIns: CheckInInput[];
        insights: InsightInput[];
        history: Array<{ role: 'user' | 'assistant'; content: string }>;
        message: string;
      };

      if (!message || !message.trim()) {
        res.status(400).json({ error: 'Message cannot be empty.' });
        return;
      }

      const ai = getAiClient();
      const contextBlock = buildStudentContextBlock(profile, milestones, checkIns, insights);

      const recentHistory = (history ?? [])
        .slice(-10)
        .map((m) => `${m.role === 'user' ? profile.name : 'Wayfinder'}: ${m.content}`)
        .join('\n\n');

      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');

      const stream = await ai.models.generateContentStream({
        model: MODEL_NAME,
        contents: `${contextBlock}\n\nCONVERSATION SO FAR:\n${recentHistory || 'No prior messages.'}\n\n${profile.name}: ${message}`,
        config: {
          systemInstruction:
            'You are Wayfinder, a dedicated personal AI career companion for a student. You know their background, weekly bandwidth, energy patterns, and target goal. Be warm, direct, specific, and practical. Use clean short paragraphs or crisp bullet points when breaking down plans. Keep responses focused (around 120-250 words unless they ask for a deep mock interview or detailed review). Never use generic corporate clichés.',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      for await (const chunk of stream) {
        const text = chunk.text;
        if (text) {
          res.write(`data: ${JSON.stringify({ text })}\n\n`);
        }
      }

      res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
      res.end();
    } catch (err) {
      const { status, message } = formatErrorStatus(err);
      if (!res.headersSent) {
        res.status(status).json({ error: message });
      } else {
        res.write(`data: ${JSON.stringify({ error: message })}\n\n`);
        res.end();
      }
    }
  });

  // 4. Analyze a target job/internship posting or syllabus against the student's profile
  app.post('/api/companion/analyze-opportunity', async (req, res) => {
    try {
      const { profile, milestones, opportunityTitle, targetText } = req.body as {
        profile: StudentProfileInput;
        milestones: MilestoneInput[];
        opportunityTitle: string;
        targetText: string;
      };

      if (!targetText || targetText.trim().length < 20) {
        res.status(400).json({ error: 'Please paste a job description, internship listing, or course syllabus (at least 20 characters).' });
        return;
      }

      const ai = getAiClient();
      const contextBlock = buildStudentContextBlock(profile, milestones, [], []);

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: `${contextBlock}\n\nTARGET OPPORTUNITY (${opportunityTitle || 'Target Role / Listing'}):\n${targetText}`,
        config: {
          systemInstruction:
            'Compare the student’s current skills and roadmap progress against the pasted opportunity. Be honest, encouraging, and concrete. Recommend 2 to 4 actionable bridging milestones they can immediately add to their roadmap.',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              readinessLabel: {
                type: Type.STRING,
                description: 'One of: Strong Fit, Promising with Targeted Gaps, Early Foundation Stage',
              },
              alignmentSummary: {
                type: Type.STRING,
                description: '2-3 sentences summarizing how close the student is and their biggest advantage.',
              },
              matchedStrengths: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '2 to 4 strengths or skills the student already brings.',
              },
              criticalGaps: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '2 to 4 concrete skills or proof points currently missing.',
              },
              bridgingMilestones: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    phase: { type: Type.STRING },
                    title: { type: Type.STRING },
                    description: { type: Type.STRING },
                    whyItMatters: { type: Type.STRING },
                    estimatedHours: { type: Type.INTEGER },
                    skills: { type: Type.ARRAY, items: { type: Type.STRING } },
                    dueLabel: { type: Type.STRING },
                  },
                  required: ['phase', 'title', 'description', 'whyItMatters', 'estimatedHours', 'skills', 'dueLabel'],
                },
              },
            },
            required: ['readinessLabel', 'alignmentSummary', 'matchedStrengths', 'criticalGaps', 'bridgingMilestones'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json(parsed);
    } catch (err) {
      const { status, message } = formatErrorStatus(err);
      res.status(status).json({ error: message });
    }
  });

  // Vite dev middleware or static dist serving
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Wayfinder server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Wayfinder server:', err);
  process.exit(1);
});
