import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '1mb' }));

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in the server environment.');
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

function safeParseJson(raw: string | undefined): Record<string, unknown> {
  const cleaned = (raw || '{}')
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/, '')
    .trim();
  const parsed = JSON.parse(cleaned || '{}');
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('AI returned an unexpected response format. Please try again.');
  }
  return parsed as Record<string, unknown>;
}

function getAiErrorStatus(msg: string): number {
  return msg.includes('GEMINI_API_KEY') ? 503 : 500;
}

function clampRating(val: unknown): number | string {
  const n = Number(val);
  if (!Number.isFinite(n)) return 'Not reported';
  return Math.min(5, Math.max(1, Math.round(n)));
}

// Authoritative Server UTC Timestamp Endpoint (synchronized to Asia/Kolkata on client)
app.get('/api/time', (_req, res) => {
  const nowMs = Date.now();
  res.setHeader('Cache-Control', 'no-store, max-age=0');
  res.json({
    utcTimestampMs: nowMs,
    utcIso: new Date(nowMs).toISOString(),
    targetTimezone: 'Asia/Kolkata',
    source: 'server-utc',
  });
});

// AI Personal Trainer Conversational Coach
app.post('/api/ai/trainer-chat', async (req, res) => {
  try {
    const { message, history, profile, recentSessions, activeExercise, recoveryFeedback } = req.body ?? {};
    const trimmedMessage = typeof message === 'string' ? message.trim() : '';
    if (!trimmedMessage) {
      res.status(400).json({ error: 'Message is required.' });
      return;
    }

    const ai = getGeminiClient();

    const systemInstruction = `You are the B GYM AI Personal Trainer — an evidence-based strength & conditioning coach, biomechanics educator, and motivational partner.

STRICT SAFETY & ACCURACY RULES:
1. NEVER fabricate or invent the user's past workout weights, reps, dates, or stats. Rely ONLY on the provided JSON context. If recentSessions is empty or lacks data for an exercise, explicitly state that no recorded history exists yet for that lift and provide general coaching guidance clearly labeled as general advice.
2. Distinguish clearly between:
   - Personalized assessment (grounded in the user's actual logged sessions/profile)
   - General strength & conditioning guidance
3. NEVER diagnose medical injuries or advise training through sharp pain. If the user mentions sharp pain, joint instability, numbness, or dizziness, instruct them to stop the movement immediately and consult a qualified healthcare professional or physiotherapist.
4. Never falsely claim a single exercise isolates one muscle head 100% when muscles share common tendons.
5. Keep tone encouraging, direct, practical, and free of shaming or unrealistic promises. Never use hype/filler.`;

    const contextBlock = JSON.stringify(
      {
        athleteProfile: profile ?? null,
        recoveryFeedback: recoveryFeedback ?? null,
        activeExercise: activeExercise ?? null,
        recentWorkoutHistory: Array.isArray(recentSessions) ? recentSessions.slice(0, 10) : [],
      },
      null,
      2
    );

    const priorMessages = Array.isArray(history)
      ? history
          .slice(-8)
          .map((m: { role?: string; text?: string }) => `${m.role === 'user' ? 'User' : 'Coach'}: ${String(m.text || '')}`)
          .join('\n')
      : '';

    const prompt = `ATHLETE CONTEXT:\n${contextBlock}\n\n${priorMessages ? `RECENT CONVERSATION:\n${priorMessages}\n\n` : ''}USER QUESTION:\n${trimmedMessage.slice(0, 1500)}`;

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        systemInstruction,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    });

    res.json({
      reply: response.text || 'Unable to generate a coaching response right now.',
      usedHistoryCount: Array.isArray(recentSessions) ? recentSessions.length : 0,
    });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'AI trainer error';
    res.status(getAiErrorStatus(msg)).json({ error: msg });
  }
});

// Post-Workout Progressive Overload & Recovery Analysis
app.post('/api/ai/analyze-session', async (req, res) => {
  try {
    const { currentSession, previousSessions, profile, sorenessRating, energyRating } = req.body ?? {};
    if (!currentSession) {
      res.status(400).json({ error: 'currentSession is required.' });
      return;
    }

    const ai = getGeminiClient();

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Analyze this completed B GYM workout session against the user's previous recorded sessions and recovery self-report.
RULES:
- Only cite comparisons from the actual provided sessions. If an exercise has no prior session, say "Baseline session recorded — no prior load comparison yet" and suggest consolidating technique before adding load.
- Do not automatically recommend weight increases unless target reps and recovery look solid.
- Never claim to measure physiological muscle recovery directly; refer transparently to self-reported soreness/energy and training volume overlap.

CURRENT SESSION:
${JSON.stringify(currentSession)}

PREVIOUS SESSIONS (most recent first):
${JSON.stringify(Array.isArray(previousSessions) ? previousSessions.slice(0, 12) : [])}

ATHLETE PROFILE:
${JSON.stringify(profile ?? {})}

SELF-REPORTED RECOVERY:
Soreness (1-5): ${clampRating(sorenessRating)}, Energy (1-5): ${clampRating(energyRating)}`,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING, description: '2-3 sentence honest post-workout summary.' },
            progressiveOverloadRecommendations: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  exerciseId: { type: Type.STRING },
                  exerciseName: { type: Type.STRING },
                  category: { type: Type.STRING, description: 'overload | recovery | volume | alternative' },
                  title: { type: Type.STRING },
                  reason: { type: Type.STRING },
                  suggestedWeightKg: { type: Type.NUMBER },
                  suggestedReps: { type: Type.STRING },
                },
              },
            },
            recoveryObservation: { type: Type.STRING },
            nextSessionFocus: { type: Type.STRING },
          },
        },
      },
    });

    const parsed = safeParseJson(response.text);
    res.json(parsed);
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Session analysis error';
    res.status(getAiErrorStatus(msg)).json({ error: msg });
  }
});

// Weekly AI Report
app.post('/api/ai/weekly-report', async (req, res) => {
  try {
    const { weekSessions, profile, sorenessNotes } = req.body ?? {};
    const ai = getGeminiClient();

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Generate a grounded Weekly B GYM Training Report based STRICTLY on the recorded sessions below.
If zero sessions were recorded this week, clearly state that no sessions have been logged yet and outline how to start cleanly without inventing fake numbers.

WEEK SESSIONS:
${JSON.stringify(Array.isArray(weekSessions) ? weekSessions : [])}

ATHLETE PROFILE:
${JSON.stringify(profile ?? {})}

RECOVERY NOTES:
${String(sorenessNotes || 'None provided')}`,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            consistencyAssessment: { type: Type.STRING },
            strengthProgression: { type: Type.STRING },
            muscleVolumeBalance: { type: Type.STRING },
            recoveryObservation: { type: Type.STRING },
            keyImprovements: { type: Type.ARRAY, items: { type: Type.STRING } },
            nextWeekAdjustments: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
        },
      },
    });

    const parsed = safeParseJson(response.text);
    res.json(parsed);
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Weekly report error';
    res.status(getAiErrorStatus(msg)).json({ error: msg });
  }
});

// Missed Workout Reschedule & Recovery Evaluator
app.post('/api/ai/reschedule-advice', async (req, res) => {
  try {
    const { missedDay, missedTitle, currentDay, upcomingSchedule, recentSessions, availableMinutes } = req.body ?? {};
    const ai = getGeminiClient();

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `The athlete missed ${missedDay} (${missedTitle}). Today is ${currentDay}.
Evaluate overlapping muscle fatigue with upcoming days and available time (${availableMinutes ?? 75} min).
NEVER advise forcing yesterday's entire workout into today's session on top of today's lifts. Either recommend skipping cleanly to protect recovery and continuing the normal schedule, OR moving key priorities to the Wednesday Rest Day / adjusting volume thoughtfully.

UPCOMING SCHEDULE:
${JSON.stringify(upcomingSchedule ?? [])}

RECENT SESSIONS:
${JSON.stringify(Array.isArray(recentSessions) ? recentSessions.slice(0, 5) : [])}`,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            recommendedAction: { type: Type.STRING, description: 'reschedule | skip' },
            suggestedTargetDay: { type: Type.STRING },
            recoveryReasoning: { type: Type.STRING },
            fatigueOverlapWarning: { type: Type.STRING },
          },
        },
      },
    });

    const parsed = safeParseJson(response.text);
    res.json(parsed);
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Reschedule evaluation error';
    res.status(getAiErrorStatus(msg)).json({ error: msg });
  }
});

// Return JSON 404 for unknown API endpoints instead of SPA HTML fallback
app.all('/api/*', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

async function startServer() {
  const PORT = Number(process.env.PORT) || 3000;
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`B GYM server running on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
