import { describe, expect, it, vi } from 'vitest';
import { healthResponseSchema } from '@numis/shared';

vi.mock('next/server', () => ({ connection: vi.fn(async () => undefined) }));

const { GET } = await import('./route');

describe('GET /api/v1/health', () => {
  it('answers ok with the API version', async () => {
    const res = await GET();
    expect(res.status).toBe(200);
    const body = healthResponseSchema.parse(await res.json());
    expect(body.version).toMatch(/^\d+\.\d+\.\d+$/);
  });
});
