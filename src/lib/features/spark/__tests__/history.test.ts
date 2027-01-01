import { describe, expect, it } from 'vitest'
import { byLastDrawn, sparkToResume } from '../history'
import { emptySpark } from '../spark'
import type { SavedSpark } from '$lib/types/api/savedSpark'

const spark = (id: string, sparkDate: string, lastDrawnAt: string | null = null, on?: string) => ({
	id,
	sparkDate,
	lastDrawnAt,
	lastDrawnOn: on ?? sparkDate,
	createdAt: `${sparkDate}T12:00:00.000Z`
})
const order = (sparks: ReturnType<typeof spark>[]) =>
	[...sparks].sort(byLastDrawn).map((entry) => entry.id)

describe('byLastDrawn', () => {
	it('puts a gala sparked yesterday above a Classic spark left alone', () => {
		const classic = spark('classic', '2026-12-21', '2026-12-21T05:03:06.000Z')
		const gala = spark('gala', '2026-12-28', '2026-12-30T07:08:34.000Z', '2026-12-30')
		expect(order([classic, gala])).toEqual(['gala', 'classic'])
	})

	it('brings an old Classic spark back up once it is drawn on', () => {
		const classic = spark('classic', '2026-12-21', '2027-02-10T05:00:00.000Z', '2027-02-10')
		const gala = spark('gala', '2026-12-31')
		expect(order([gala, classic])).toEqual(['classic', 'gala'])
	})

	it('orders one day by when each was drawn on, or saved when entered by hand', () => {
		const early = spark('early', '2026-12-21', '2026-12-21T05:03:06.000Z')
		const late = spark('late', '2026-12-21', '2026-12-21T13:00:00.000Z')
		const byHand = spark('hand', '2026-12-21')
		expect(order([early, byHand, late])).toEqual(['late', 'hand', 'early'])
	})

	it('uses the spark date when the API sends no last draw', () => {
		const old = { id: 'old', sparkDate: '2026-12-01', createdAt: '2026-12-01T00:00:00.000Z' }
		const recent = { id: 'new', sparkDate: '2026-12-02', createdAt: '2026-12-02T00:00:00.000Z' }
		expect([old, recent].sort(byLastDrawn)[0]).toBe(recent)
	})
})

describe('sparkToResume', () => {
	const row = (id: string, inProgress: boolean): SavedSpark => ({
		id,
		sparkDate: '2026-12-30',
		characters: ['1040000100'],
		moons: [],
		summons: [],
		sparkedMarks: [],
		draws: 40,
		pool: 'flash',
		season: null,
		collabEventId: null,
		inProgress,
		createdAt: '2026-12-30T12:00:00.000Z',
		updatedAt: '2026-12-30T12:00:00.000Z'
	})
	const blank = { ...emptySpark(), date: '2026-12-31' }

	it('takes the in-progress spark last drawn on', () => {
		const rows = [row('ended', false), row('latest', true), row('classic', true)]
		expect(sparkToResume(rows, blank)?.id).toBe('latest')
	})

	it.each(['classic', 'classic_ii', 'classic_iii'])('skips %s on a plain visit', (pool) => {
		const classic = { ...row('classic', true), pool }
		expect(sparkToResume([classic], blank)).toBeUndefined()
		expect(sparkToResume([classic, row('gala', true)], blank)?.id).toBe('gala')
	})

	it('keeps a Classic spark the player opened after a reload', () => {
		const classic = { ...row('classic', true), pool: 'classic' }
		const reloaded = {
			...blank,
			characters: ['1040000100'],
			draws: 40,
			date: '2026-12-30',
			pool: 'classic'
		}
		expect(sparkToResume([row('gala', true), classic], reloaded)?.id).toBe('classic')
	})

	it('takes nothing when every banner has ended', () => {
		expect(sparkToResume([row('ended', false)], blank)).toBeUndefined()
	})

	it("keeps a link's own spark", () => {
		const link = { ...blank, summons: ['2040000100'] }
		expect(sparkToResume([row('latest', true)], link)).toBeUndefined()
		expect(sparkToResume([row('latest', true)], { ...blank, draws: 90 })).toBeUndefined()
	})

	it('picks the saved spark up again after a reload', () => {
		const reloaded = {
			...blank,
			characters: ['1040000100'],
			draws: 40,
			date: '2026-12-30',
			pool: 'flash'
		}
		expect(sparkToResume([row('latest', true)], reloaded)?.id).toBe('latest')
	})
})
