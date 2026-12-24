import { handleRescheduleAdvice } from '../_lib/handlers.ts';
import type { ApiRequest, ApiResponse } from '../_lib/httpAndAuth.ts';

export default async function handler(req: ApiRequest, res: ApiResponse) {
  await handleRescheduleAdvice(req, res);
}
