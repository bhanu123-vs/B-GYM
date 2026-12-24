import assert from 'node:assert/strict';
import {
  handleAnalyzeSession,
  handleRescheduleAdvice,
  handleTimeRequest,
  handleTrainerChat,
  handleWeeklyReport,
} from '../api/_lib/handlers.ts';
import type { ApiRequest, ApiResponse } from '../api/_lib/httpAndAuth.ts';

function invoke(
  handler: (req: ApiRequest, res: ApiResponse) => Promise<void>,
  opts: { method: string; headers?: Record<string, string>; body?: unknown; ip?: string }
): Promise<{ status: number; headers: Record<string, string>; json: Record<string, unknown> }> {
  return new Promise((resolve) => {
    const headers: Record<string, string> = {};
    const req: ApiRequest = {
      method: opts.method,
      headers: {
        'x-forwarded-for': opts.ip || '127.0.0.10',
        ...(opts.headers || {}),
      },
      body: opts.body,
    };
    const res: ApiResponse = {
      statusCode: 200,
      setHeader(name: string, value: string | string[]) {
        headers[name.toLowerCase()] = Array.isArray(value) ? value.join(', ') : value;
      },
      end(chunk?: string) {
        let json: Record<string, unknown> = {};
        if (chunk) {
          try {
            json = JSON.parse(chunk);
          } catch {
            json = { raw: chunk };
          }
        }
        resolve({ status: res.statusCode, headers, json });
      },
    };
    void handler(req, res);
  });
}

async function run() {
  // 1. GET /api/time returns valid Asia/Kolkata clock
  const timeOk = await invoke(handleTimeRequest, { method: 'GET' });
  assert.equal(timeOk.status, 200);
  assert.equal(timeOk.json.targetTimezone, 'Asia/Kolkata');
  assert.match(String(timeOk.json.istDateIso), /^\d{4}-\d{2}-\d{2}$/);
  assert.match(String(timeOk.json.istFormattedTime), /^\d{2}:\d{2}:\d{2}$/);
  assert.equal(typeof timeOk.json.utcTimestampMs, 'number');

  // 2. Method enforcement (405)
  const timePost = await invoke(handleTimeRequest, { method: 'POST' });
  assert.equal(timePost.status, 405);
  assert.equal(timePost.headers.allow, 'GET');

  const chatGet = await invoke(handleTrainerChat, { method: 'GET' });
  assert.equal(chatGet.status, 405);
  assert.equal(chatGet.headers.allow, 'POST');

  const analyzeGet = await invoke(handleAnalyzeSession, { method: 'GET' });
  assert.equal(analyzeGet.status, 405);

  const weeklyGet = await invoke(handleWeeklyReport, { method: 'GET' });
  assert.equal(weeklyGet.status, 405);

  const rescheduleGet = await invoke(handleRescheduleAdvice, { method: 'GET' });
  assert.equal(rescheduleGet.status, 405);

  // 3. Invalid Bearer token rejected with 401
  const badAuth = await invoke(handleTrainerChat, {
    method: 'POST',
    headers: { authorization: 'Bearer not-a-real-jwt' },
    body: { message: 'Hello' },
    ip: '10.0.0.99',
  });
  assert.equal(badAuth.status, 401);

  const badAuthScheme = await invoke(handleTrainerChat, {
    method: 'POST',
    headers: { authorization: 'Basic abc' },
    body: { message: 'Hello' },
    ip: '10.0.0.99',
  });
  assert.equal(badAuthScheme.status, 401);

  // 4. Input validation (400)
  const emptyChat = await invoke(handleTrainerChat, {
    method: 'POST',
    body: { message: '   ' },
    ip: '10.0.0.100',
  });
  assert.equal(emptyChat.status, 400);

  const missingSession = await invoke(handleAnalyzeSession, {
    method: 'POST',
    body: {},
    ip: '10.0.0.101',
  });
  assert.equal(missingSession.status, 400);

  const missingReschedule = await invoke(handleRescheduleAdvice, {
    method: 'POST',
    body: { missedDay: 'Monday' },
    ip: '10.0.0.102',
  });
  assert.equal(missingReschedule.status, 400);

  // 5. Rate limiting (429 after 20 requests/min on trainer-chat)
  let saw429 = false;
  for (let i = 0; i < 22; i++) {
    const r = await invoke(handleTrainerChat, {
      method: 'POST',
      body: { message: '' },
      ip: '10.0.0.250',
    });
    if (r.status === 429) {
      saw429 = true;
      assert.ok(r.headers['retry-after']);
      break;
    }
  }
  assert.equal(saw429, true, 'Expected rate limiter to return HTTP 429');

  console.log(
    JSON.stringify(
      {
        status: 'PASS',
        tests: [
          'GET /api/time returns Asia/Kolkata fields',
          '405 method enforcement across all 5 endpoints',
          '401 rejection for malformed/invalid Bearer tokens',
          '400 validation errors for invalid payloads',
          '429 sliding-window rate limit with Retry-After',
        ],
      },
      null,
      2
    )
  );
}

void run();
