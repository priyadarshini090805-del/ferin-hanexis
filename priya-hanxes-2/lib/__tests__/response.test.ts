import { successResponse, errorResponse } from '@/lib/response';

describe('API response envelope (forensic audit BUG #2)', () => {
  it('successResponse returns a populated, single-wrapped body', async () => {
    const res = successResponse({ items: [1, 2] }, 'ok');
    const json = await (res as Response).json();
    expect(json.success).toBe(true);
    expect(json.data).toEqual({ items: [1, 2] }); // NOT an empty {}
    expect(json.message).toBe('ok');
  });
  it('errorResponse sets the HTTP status', async () => {
    const res = errorResponse('Unauthorized', 401) as Response;
    expect(res.status).toBe(401);
    const json = await res.json();
    expect(json.success).toBe(false);
    expect(json.error).toBe('Unauthorized');
  });
});
