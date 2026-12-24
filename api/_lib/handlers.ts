import { GoogleGenAI } from '@google/genai';
import {
  ApiRequest,
  ApiResponse,
  HttpError,
  checkRateLimit,
  enforceMethod,
  getClientIp,
  readJsonBody,
  resolveOptionalOrRequiredAuth,
  sendJson,
} from './httpAndAuth.ts';

const IST_DATE_FMT = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Kolkata',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

const IST_TIME_FMT = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Kolkata',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false,
});

const IST_WEEKDAY_FMT = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Asia/Kolkata',
  weekday: 'long',
});

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || !apiKey.trim()) {
    throw new HttpError(503, 'GEMINI_API_KEY is not configured in the server environment.');
  }
  return new GoogleGenAI({
    apiKey: apiKey.trim(),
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
    throw new HttpError(502, 'AI returned an unexpected response format. Please try again.');
  }
  return parsed as Record<string, unknown>;
}

function mapAiErrorStatus(err: unknown): { status: number; message: string } {
  if (err instanceof HttpError) {
    return { status: err.status, message: err.message };
  }
  const msg = err instanceof Error ? err.message : 'AI service request failed.';
  if (msg.includes('GEMINI_API_KEY')) return { status: 503, message: msg };
  if (msg.includes('API_KEY_INVALID') || msg.includes('PERMISSION_DENIED')) {
    return { status: 502, message: 'AI API key rejected by provider. Check GEMINI_API_KEY configuration.' };
  }
  if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('429')) {
    return { status: 429, message: 'AI quota reached temporarily. Please wait and retry.' };
  }
  if (msg.includes('503') || msg.includes('UNAVAILABLE') || msg.toLowerCase().includes('high demand')) {
    return { status: 503, message: 'AI coach is temporarily busy due to high demand. Please retry in a few seconds.' };
  }
  return { status: 500, message: msg };
}

function isTransientAiError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err || '');
  return (
    msg.includes('503') ||
    msg.includes('UNAVAILABLE') ||
    msg.toLowerCase().includes('high demand')
  );
}

async function createInteractionWithRetry(
  ai: GoogleGenAI,
  params: Parameters<GoogleGenAI['interactions']['create']>[0]
): Promise<{ output_text?: string }> {
  try {
    return (await ai.interactions.create(params)) as { output_text?: string };
  } catch (err) {
    if (!isTransientAiError(err)) throw err;
    await new Promise((r) => setTimeout(r, 700));
    return (await ai.interactions.create(params)) as { output_text?: string };
  }
}

function clampRating(val: unknown): number | string {
  const n = Number(val);
  if (!Number.isFinite(n)) return 'Not reported';
  return Math.min(5, Math.max(1, Math.round(n)));
}

function clampString(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

const AI_MODEL = 'gemini-helium';

export async function handleTimeRequest(req: ApiRequest, res: ApiResponse): Promise<void> {
  if (!enforceMethod(req, res, 'GET')) return;
  const nowMs = Date.now();
  const dt = new Date(nowMs);
  sendJson(res, 200, {
    utcTimestampMs: nowMs,
    utcIso: dt.toISOString(),
    targetTimezone: 'Asia/Kolkata',
    istDateIso: IST_DATE_FMT.format(dt),
    istFormattedTime: IST_TIME_FMT.format(dt),
    istWeekday: IST_WEEKDAY_FMT.format(dt),
    source: 'server-utc',
  });
}

export async function handleTrainerChat(req: ApiRequest, res: ApiResponse): Promise<void> {
  if (!enforceMethod(req, res, 'POST')) return;
  try {
    const authUser = await resolveOptionalOrRequiredAuth(req);
    const rateKey = `chat:${authUser?.uid || getClientIp(req)}`;
    if (!checkRateLimit(rateKey, res, 20, 60_000)) return;

    const body = await readJsonBody(req);
    const trimmedMessage = clampString(body.message, 1500);
    if (!trimmedMessage) {
      sendJson(res, 400, { error: 'Message is required.' });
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

    const recentSessions = Array.isArray(body.recentSessions) ? body.recentSessions.slice(0, 10) : [];
    const contextBlock = JSON.stringify(
      {
        athleteProfile: body.profile && typeof body.profile === 'object' ? body.profile : null,
        recoveryFeedback: clampString(body.recoveryFeedback, 600) || null,
        activeExercise: body.activeExercise && typeof body.activeExercise === 'object' ? body.activeExercise : null,
        recentWorkoutHistory: recentSessions,
      },
      null,
      2
    );

    const priorMessages = Array.isArray(body.history)
      ? body.history
          .slice(-8)
          .map((m) => {
            const msg = m && typeof m === 'object' ? (m as { role?: unknown; text?: unknown }) : {};
            const speaker = msg.role === 'user' ? 'User' : 'Coach';
            return `${speaker}: ${clampString(msg.text, 1000)}`;
          })
          .join('\n')
      : '';

    const prompt = `ATHLETE CONTEXT:\n${contextBlock}\n\n${priorMessages ? `RECENT CONVERSATION:\n${priorMessages}\n\n` : ''}USER QUESTION:\n${trimmedMessage}`;

    const interaction = await createInteractionWithRetry(ai, {
      model: AI_MODEL,
      input: prompt,
      system_instruction: systemInstruction,
      generation_config: { thinking_level: 'low' },
      store: false,
    });

    const reply = interaction.output_text?.trim();
    if (!reply) {
      sendJson(res, 502, { error: 'Unable to generate a coaching response right now.' });
      return;
    }

    sendJson(res, 200, {
      reply,
      usedHistoryCount: recentSessions.length,
    });
  } catch (error) {
    const { status, message } = mapAiErrorStatus(error);
    sendJson(res, status, { error: message });
  }
}

export async function handleAnalyzeSession(req: ApiRequest, res: ApiResponse): Promise<void> {
  if (!enforceMethod(req, res, 'POST')) return;
  try {
    const authUser = await resolveOptionalOrRequiredAuth(req);
    const rateKey = `analyze:${authUser?.uid || getClientIp(req)}`;
    if (!checkRateLimit(rateKey, res, 12, 60_000)) return;

    const body = await readJsonBody(req);
    if (!body.currentSession || typeof body.currentSession !== 'object' || Array.isArray(body.currentSession)) {
      sendJson(res, 400, { error: 'currentSession object is required.' });
      return;
    }

    const ai = getGeminiClient();
    const previousSessions = Array.isArray(body.previousSessions) ? body.previousSessions.slice(0, 12) : [];

    const interaction = await createInteractionWithRetry(ai, {
      model: AI_MODEL,
      input: `Analyze this completed B GYM workout session against the user's previous recorded sessions and recovery self-report.
RULES:
- Only cite comparisons from the actual provided sessions. If an exercise has no prior session, say "Baseline session recorded — no prior load comparison yet" and suggest consolidating technique before adding load.
- Do not automatically recommend weight increases unless target reps and recovery look solid.
- Never claim to measure physiological muscle recovery directly; refer transparently to self-reported soreness/energy and training volume overlap.

CURRENT SESSION:
${JSON.stringify(body.currentSession)}

PREVIOUS SESSIONS (most recent first):
${JSON.stringify(previousSessions)}

ATHLETE PROFILE:
${JSON.stringify(body.profile && typeof body.profile === 'object' ? body.profile : {})}

SELF-REPORTED RECOVERY:
Soreness (1-5): ${clampRating(body.sorenessRating)}, Energy (1-5): ${clampRating(body.energyRating)}`,
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            summary: { type: 'string', description: '2-3 sentence honest post-workout summary.' },
            progressiveOverloadRecommendations: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  exerciseId: { type: 'string' },
                  exerciseName: { type: 'string' },
                  category: { type: 'string', description: 'overload | recovery | volume | alternative' },
                  title: { type: 'string' },
                  reason: { type: 'string' },
                  suggestedWeightKg: { type: 'number' },
                  suggestedReps: { type: 'string' },
                },
                required: ['exerciseId', 'exerciseName', 'category', 'title', 'reason'],
              },
            },
            recoveryObservation: { type: 'string' },
            nextSessionFocus: { type: 'string' },
          },
          required: ['summary', 'progressiveOverloadRecommendations', 'recoveryObservation', 'nextSessionFocus'],
        },
      },
    });

    const parsed = safeParseJson(interaction.output_text);
    sendJson(res, 200, parsed);
  } catch (error) {
    const { status, message } = mapAiErrorStatus(error);
    sendJson(res, status, { error: message });
  }
}

export async function handleWeeklyReport(req: ApiRequest, res: ApiResponse): Promise<void> {
  if (!enforceMethod(req, res, 'POST')) return;
  try {
    const authUser = await resolveOptionalOrRequiredAuth(req);
    const rateKey = `weekly:${authUser?.uid || getClientIp(req)}`;
    if (!checkRateLimit(rateKey, res, 10, 60_000)) return;

    const body = await readJsonBody(req);
    const weekSessions = Array.isArray(body.weekSessions) ? body.weekSessions.slice(0, 30) : [];
    const sorenessNotes = clampString(body.sorenessNotes, 1000) || 'None provided';

    const ai = getGeminiClient();

    const interaction = await createInteractionWithRetry(ai, {
      model: AI_MODEL,
      input: `Generate a grounded Weekly B GYM Training Report based STRICTLY on the recorded sessions below.
If zero sessions were recorded this week, clearly state that no sessions have been logged yet and outline how to start cleanly without inventing fake numbers.

WEEK SESSIONS:
${JSON.stringify(weekSessions)}

ATHLETE PROFILE:
${JSON.stringify(body.profile && typeof body.profile === 'object' ? body.profile : {})}

RECOVERY NOTES:
${sorenessNotes}`,
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            consistencyAssessment: { type: 'string' },
            strengthProgression: { type: 'string' },
            muscleVolumeBalance: { type: 'string' },
            recoveryObservation: { type: 'string' },
            keyImprovements: { type: 'array', items: { type: 'string' } },
            nextWeekAdjustments: { type: 'array', items: { type: 'string' } },
          },
          required: [
            'consistencyAssessment',
            'strengthProgression',
            'muscleVolumeBalance',
            'recoveryObservation',
            'keyImprovements',
            'nextWeekAdjustments',
          ],
        },
      },
    });

    const parsed = safeParseJson(interaction.output_text);
    sendJson(res, 200, parsed);
  } catch (error) {
    const { status, message } = mapAiErrorStatus(error);
    sendJson(res, status, { error: message });
  }
}

export async function handleRescheduleAdvice(req: ApiRequest, res: ApiResponse): Promise<void> {
  if (!enforceMethod(req, res, 'POST')) return;
  try {
    const authUser = await resolveOptionalOrRequiredAuth(req);
    const rateKey = `reschedule:${authUser?.uid || getClientIp(req)}`;
    if (!checkRateLimit(rateKey, res, 15, 60_000)) return;

    const body = await readJsonBody(req);
    const missedDay = clampString(body.missedDay, 20);
    const missedTitle = clampString(body.missedTitle, 120);
    const currentDay = clampString(body.currentDay, 20);
    if (!missedDay || !currentDay) {
      sendJson(res, 400, { error: 'missedDay and currentDay are required.' });
      return;
    }

    const availableRaw = Number(body.availableMinutes);
    const availableMinutes = Number.isFinite(availableRaw)
      ? Math.min(180, Math.max(20, Math.round(availableRaw)))
      : 75;

    const ai = getGeminiClient();

    const interaction = await createInteractionWithRetry(ai, {
      model: AI_MODEL,
      input: `The athlete missed ${missedDay} (${missedTitle || 'Scheduled Workout'}). Today is ${currentDay}.
Evaluate overlapping muscle fatigue with upcoming days and available time (${availableMinutes} min).
NEVER advise forcing yesterday's entire workout into today's session on top of today's lifts. Either recommend skipping cleanly to protect recovery and continuing the normal schedule, OR moving key priorities to the Wednesday Rest Day / adjusting volume thoughtfully.

UPCOMING SCHEDULE:
${JSON.stringify(Array.isArray(body.upcomingSchedule) ? body.upcomingSchedule.slice(0, 10) : [])}

RECENT SESSIONS:
${JSON.stringify(Array.isArray(body.recentSessions) ? body.recentSessions.slice(0, 5) : [])}`,
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            recommendedAction: { type: 'string', description: 'reschedule | skip' },
            suggestedTargetDay: { type: 'string' },
            recoveryReasoning: { type: 'string' },
            fatigueOverlapWarning: { type: 'string' },
          },
          required: ['recommendedAction', 'suggestedTargetDay', 'recoveryReasoning', 'fatigueOverlapWarning'],
        },
      },
    });

    const parsed = safeParseJson(interaction.output_text);
    sendJson(res, 200, parsed);
  } catch (error) {
    const { status, message } = mapAiErrorStatus(error);
    sendJson(res, status, { error: message });
  }
}
