import { describe, it, expect } from 'vitest'
import {
	COLLECTION_FILTER_KEYS,
	GENDER_OPTIONS,
	MAX_VISIBLE_FILTERS,
	countSelectedValues,
	emptyCollectionFilterState,
	getCollectionSortOptions,
	resolveFilterVisibility,
	seriesToOptions,
	splitFilterConfigs,
	toggleFilterValue,
	weaponSeriesImage,
	weaponSeriesToOptions
} from '../collectionFilterOptions'
import type { CollectionFilterConfig, CollectionFilterKey } from '$lib/types/filter'

function config(key: CollectionFilterKey, value: (number | string)[] = []): CollectionFilterConfig {
	return { key, options: [], value, onChange: () => {}, placeholder: key }
}

describe('resolveFilterVisibility', () => {
	it('uses the entity defaults', () => {
		expect(resolveFilterVisibility('summon')).toEqual({
			element: true,
			rarity: true,
			season: false,
			series: true,
			race: false,
			proficiency: false,
			gender: false,
			perpetuity: false
		})
	})

	it('leaves the perpetuity filter off unless a page turns it on', () => {
		expect(resolveFilterVisibility('character').perpetuity).toBe(false)
		expect(resolveFilterVisibility('character', { perpetuity: true }).perpetuity).toBe(true)
	})

	it('lets explicit flags override the defaults', () => {
		const v = resolveFilterVisibility('character', { season: false, rarity: false })
		expect(v.season).toBe(false)
		expect(v.rarity).toBe(false)
		expect(v.race).toBe(true)
	})
})

describe('emptyCollectionFilterState', () => {
	it('has an empty array for every key', () => {
		const state = emptyCollectionFilterState()
		expect(Object.keys(state).sort()).toEqual([...COLLECTION_FILTER_KEYS].sort())
		expect(Object.values(state).every((v) => v.length === 0)).toBe(true)
	})

	it('returns a fresh object each time', () => {
		expect(emptyCollectionFilterState()).not.toBe(emptyCollectionFilterState())
	})
})

describe('getCollectionSortOptions', () => {
	it('includes proficiency sorts for characters and weapons', () => {
		for (const type of ['character', 'weapon'] as const) {
			const values = getCollectionSortOptions(type).map((o) => o.value)
			expect(values).toContain('proficiency_asc')
			expect(values).toContain('proficiency_desc')
			expect(values).toHaveLength(8)
		}
	})

	it('drops proficiency sorts for summons', () => {
		const values = getCollectionSortOptions('summon').map((o) => o.value)
		expect(values).toEqual([
			'name_asc',
			'name_desc',
			'element_asc',
			'element_desc',
			'release_date_asc',
			'release_date_desc'
		])
	})
})

describe('GENDER_OPTIONS', () => {
	it('leaves out Unknown', () => {
		expect(GENDER_OPTIONS.map((o) => o.value)).toEqual([1, 2, 3])
	})
})

describe('seriesToOptions', () => {
	it('returns [] while the list is loading', () => {
		expect(seriesToOptions(undefined)).toEqual([])
	})

	it('orders by display order without mutating the input', () => {
		const series = [
			{ id: 'b', order: 2, name: { en: 'Beta', ja: 'ベータ' } },
			{ id: 'a', order: 1, name: { en: 'Alpha', ja: 'アルファ' } }
		]
		const options = seriesToOptions(series)
		expect(options.map((o) => o.value)).toEqual(['a', 'b'])
		expect(series.map((s) => s.id)).toEqual(['b', 'a'])
	})
})

describe('weaponSeriesImage', () => {
	it('returns the icon for a series that has one', () => {
		expect(weaponSeriesImage('grand').image).toMatch(/\/icons\/weapon-series\/grand\.png$/)
	})

	it('returns a round placeholder for a series without one', () => {
		expect(weaponSeriesImage('gacha')).toEqual({
			imageBackground: 'var(--placeholder-bg)',
			imageRound: true
		})
	})
})

describe('weaponSeriesToOptions', () => {
	const series = (slug: string, order: number) => ({
		id: slug,
		slug,
		order,
		name: { en: slug, ja: slug }
	})

	it('uses the icon stored under the series slug', () => {
		const [option] = weaponSeriesToOptions([series('draconic-providence', 1)])
		expect(option?.image).toMatch(/\/icons\/weapon-series\/draconic-providence\.png$/)
		expect(option?.imageBackground).toBeUndefined()
	})

	it('gives Gacha and Event a grey circle instead of an icon', () => {
		for (const option of weaponSeriesToOptions([series('gacha', 1), series('event', 2)])) {
			expect(option.image).toBeUndefined()
			expect(option.imageBackground).toBe('var(--placeholder-bg)')
			expect(option.imageRound).toBe(true)
		}
	})
})

describe('toggleFilterValue', () => {
	it('adds a missing value', () => {
		expect(toggleFilterValue([1], 2)).toEqual([1, 2])
	})

	it('removes a present value', () => {
		expect(toggleFilterValue([1, 2, 3], 2)).toEqual([1, 3])
	})
})

describe('splitFilterConfigs', () => {
	const configs = COLLECTION_FILTER_KEYS.map((key) => config(key))

	it('keeps only visible groups, the first few inline and the rest under More', () => {
		const { active, visible, more } = splitFilterConfigs(
			configs,
			resolveFilterVisibility('character', { perpetuity: true })
		)
		expect(active.map((c) => c.key)).toEqual(COLLECTION_FILTER_KEYS)
		expect(visible.map((c) => c.key)).toEqual(['element', 'rarity', 'season'])
		expect(visible).toHaveLength(MAX_VISIBLE_FILTERS)
		expect(more.map((c) => c.key)).toEqual([
			'series',
			'race',
			'proficiency',
			'gender',
			'perpetuity'
		])
	})

	it('has no overflow when few groups are visible', () => {
		const { visible, more } = splitFilterConfigs(configs, resolveFilterVisibility('summon'))
		expect(visible.map((c) => c.key)).toEqual(['element', 'rarity', 'series'])
		expect(more).toEqual([])
	})
})

describe('countSelectedValues', () => {
	it('sums the selections across groups', () => {
		expect(countSelectedValues([config('element', [1, 2]), config('series', ['x'])])).toBe(3)
	})
})
