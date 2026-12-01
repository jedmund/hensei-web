import { describe, expect, it } from 'vitest'
import { collabsOn, inPool, poolOpenOn, poolTakesSeason, releasedBy } from '../pools'
import type { CatalogueCollab, CatalogueItem } from '$lib/types/gacha'

const item = (promotions: number[]) => ({ promotions }) as CatalogueItem

describe('inPool', () => {
	it('shows everything without a pool or season', () => {
		expect(inPool(item([2]), null)).toBe(true)
		expect(inPool(item([2]), 'nonsense')).toBe(true)
	})

	it('puts ordinary Premium items in every pool but Classic', () => {
		const ordinary = item([1])
		for (const pool of ['premium', 'flash', 'legend', 'collab']) {
			expect(inPool(ordinary, pool)).toBe(true)
		}
		expect(inPool(ordinary, 'classic')).toBe(false)
	})

	it('keeps limited items to their own pool', () => {
		const flashLimited = item([4])
		expect(inPool(flashLimited, 'flash')).toBe(true)
		expect(inPool(flashLimited, 'legend')).toBe(false)
		expect(inPool(flashLimited, 'premium')).toBe(false)
	})

	it('adds a season’s limited items to its pool', () => {
		const summer = item([7])
		expect(inPool(summer, 'premium', 'summer')).toBe(true)
		expect(inPool(summer, 'flash', 'summer')).toBe(true)
		expect(inPool(summer, 'premium', 'halloween')).toBe(false)
		expect(inPool(summer, 'premium')).toBe(false)
		// A season alone is the Premium pool's season
		expect(inPool(summer, null, 'summer')).toBe(true)
		expect(inPool(item([4]), null, 'summer')).toBe(false)
	})

	it('holds only its own items in a Classic pool, with no season', () => {
		expect(inPool(item([12]), 'classic_iii')).toBe(true)
		expect(inPool(item([1, 3]), 'classic_ii')).toBe(true)
		expect(inPool(item([1, 3]), 'classic')).toBe(false)
		expect(inPool(item([7]), 'classic', 'summer')).toBe(false)
	})

	it('offers seasons on Premium-type pools only', () => {
		expect(poolTakesSeason(null)).toBe(true)
		expect(poolTakesSeason('legend')).toBe(true)
		expect(poolTakesSeason('collab')).toBe(false)
		expect(poolTakesSeason('classic_ii')).toBe(false)
	})
})

describe('pools by date', () => {
	const classicII = item([3])

	it('opens each Classic pool on its day', () => {
		expect(poolOpenOn('classic', '2022-03-09')).toBe(false)
		expect(poolOpenOn('classic', '2022-03-10')).toBe(true)
		expect(poolOpenOn('classic_ii', '2025-01-01')).toBe(true)
		expect(poolOpenOn('classic_iii', '2025-01-01')).toBe(false)
		expect(poolOpenOn('classic_iii', '2026-03-10')).toBe(true)
	})

	it('keeps other pools, no pool and no date open', () => {
		expect(poolOpenOn('premium', '2015-01-01')).toBe(true)
		expect(poolOpenOn(null, '2015-01-01')).toBe(true)
		expect(poolOpenOn('classic', null)).toBe(true)
	})

	it('treats a Classic item as Premium before its pool opened', () => {
		for (const pool of ['premium', 'flash', 'legend']) {
			expect(inPool(classicII, pool, null, '2023-06-01')).toBe(true)
		}
		expect(inPool(classicII, 'premium', 'summer', '2023-06-01')).toBe(true)
	})

	it('keeps a Classic item to its pool once it opened', () => {
		expect(inPool(classicII, 'premium', null, '2024-03-10')).toBe(false)
		expect(inPool(classicII, 'classic_ii', null, '2024-03-10')).toBe(true)
		// Without a date, the pools are as they are now
		expect(inPool(classicII, 'premium')).toBe(false)
	})

	it('offers only what was released by the date', () => {
		const released = { promotions: [1], release_date: '2020-05-01' } as CatalogueItem
		expect(releasedBy(released, '2020-04-30')).toBe(false)
		expect(releasedBy(released, '2020-05-01')).toBe(true)
		expect(releasedBy(released, null)).toBe(true)
		expect(releasedBy(item([1]), '2015-01-01')).toBe(true)
	})
})

describe('collabs', () => {
	const collab = (id: string, startsAt: string): CatalogueCollab => ({
		id,
		name: { en: id, ja: null },
		starts_at: startsAt
	})
	// Slime began at 17:00 JST on 11/15, which is 08:00 UTC
	const slime = collab('slime', '2024-11-15T08:00:00Z')
	const bleach = collab('bleach', '2026-07-22T08:00:00Z')
	const weapon = (of: CatalogueCollab) => ({ promotions: [10], collab: of }) as CatalogueItem
	const ordinary = item([1, 4, 5, 6, 7, 8, 9, 10, 11])

	it("offers one collab's items, and the ordinary ones, once it's chosen", () => {
		expect(inPool(weapon(bleach), 'collab', null, null, 'bleach')).toBe(true)
		expect(inPool(weapon(slime), 'collab', null, null, 'bleach')).toBe(false)
		expect(inPool(ordinary, 'collab', null, null, 'bleach')).toBe(true)
	})

	it('offers no collab with none chosen, and ignores a collab on other pools', () => {
		expect(inPool(weapon(slime), 'collab')).toBe(false)
		expect(inPool(ordinary, 'collab')).toBe(true)
		expect(inPool(weapon(slime), null, null, null, 'bleach')).toBe(true)
	})

	it('lists the collabs begun by the date (JST), newest first, each once', () => {
		const items = [weapon(slime), weapon(bleach), weapon(bleach), ordinary]
		expect(collabsOn(items, null).map((entry) => entry.id)).toEqual(['bleach', 'slime'])
		expect(collabsOn(items, '2026-07-22').map((entry) => entry.id)).toEqual(['bleach', 'slime'])
		expect(collabsOn(items, '2026-07-21').map((entry) => entry.id)).toEqual(['slime'])
		expect(collabsOn(items, '2024-11-14')).toEqual([])
	})
})
