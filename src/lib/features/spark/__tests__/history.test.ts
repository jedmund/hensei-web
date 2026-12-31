import { describe, expect, it } from 'vitest'
import { byLastDrawn } from '../history'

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
