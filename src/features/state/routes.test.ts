// Boundary tests: invalid input must be rejected with 400 before any DB access (no DATABASE_URL needed).
import { describe, it, expect } from 'vitest';
import { DELETE, POST } from '@/features/scenarios/route';
import { PUT } from './route';

const json = (body: unknown) =>
  new Request('http://localhost/api', { method: 'POST', body: JSON.stringify(body) });

describe('API validation', () => {
  it('POST /api/scenarios rejects invalid payload', async () => {
    const res = await POST(json({ id: 'x', name: 'x', leaseMonths: 15 }));
    expect(res.status).toBe(400);
    expect((await res.json()).issues.length).toBeGreaterThan(0);
  });

  it('POST /api/scenarios rejects non-JSON body', async () => {
    const res = await POST(new Request('http://localhost/api', { method: 'POST', body: 'nope' }));
    expect(res.status).toBe(400);
  });

  it('DELETE /api/scenarios requires id', async () => {
    const res = await DELETE(new Request('http://localhost/api/scenarios', { method: 'DELETE' }));
    expect(res.status).toBe(400);
  });

  it('PUT /api/state rejects invalid payload', async () => {
    const res = await PUT(json({ propType: 'house' }));
    expect(res.status).toBe(400);
  });
});
