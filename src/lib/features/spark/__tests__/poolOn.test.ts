import { describe, expect, it, vi } from 'vitest'
import { fetchPoolOn } from '../poolOn'

const answer = (body: unknown, ok = true) =>
	vi.fn().mockResolvedValue({ ok, json: async () => body }) as unknown as typeof fetch

describe('fetchPoolOn', () => {
	it("asks for the day's pool and season", async () => {
		const fetch = answer({ pool: 'legend', season: null })
		await expect(fetchPoolOn(fetch, '/api', '2026-11-30')).resolves.toEqual({
			pool: 'legend',
			season: null
		})
		expect(vi.mocked(fetch).mock.calls[0]?.[0]).toBe('/api/gacha/pool_on?date=2026-11-30')
	})

	it('keeps a season the spark maker knows', async () => {
		const fetch = answer({ pool: 'premium', season: 'halloween' })
		await expect(fetchPoolOn(fetch, '/api', '2026-10-24')).resolves.toEqual({
			pool: 'premium',
			season: 'halloween'
		})
	})

	it('is nothing without a date, on a failure, or for values it does not know', async () => {
		await expect(fetchPoolOn(answer({}), '/api', null)).resolves.toBeNull()
		await expect(fetchPoolOn(answer({}, false), '/api', '2026-11-30')).resolves.toBeNull()
		await expect(fetchPoolOn(answer({ pool: 'mystery' }), '/api', '2026-11-30')).resolves.toBeNull()
		const failing = vi.fn().mockRejectedValue(new Error('offline')) as unknown as typeof fetch
		await expect(fetchPoolOn(failing, '/api', '2026-11-30')).resolves.toBeNull()
	})
})
