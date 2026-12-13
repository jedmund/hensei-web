import type { UnifiedSearchSeriesRef } from '$lib/api/adapters/search.adapter'

export type FilterItem =
	| { kind: 'element'; value: number; label: string; pinned?: boolean }
	| { kind: 'raid'; value: string; label: string; pinned?: boolean }
	| { kind: 'recency'; value: number; label: string; pinned?: boolean }
	| { kind: 'class'; value: string; label: string; pinned?: boolean }
	| {
			kind: 'entity'
			value: string
			label: string
			entityType: string
			granblueId: string
			mode: 'include' | 'exclude'
			element?: number
			pinned?: boolean
	  }
	| { kind: 'party'; value: string; label: string; pinned?: boolean }
	| { kind: 'boost'; value: string; label: string; pinned?: boolean }
	| { kind: 'side'; value: string; label: string; pinned?: boolean }
	| { kind: 'difficulty'; value: string; label: string; pinned?: boolean }
	/** Evoking Solomonis route Evoker, by character granblue_id */
	| { kind: 'evoker'; value: string; label: string; pinned?: boolean }
	/** Sticker label, by slug; the label text is the sticker's meaning */
	| { kind: 'label'; value: string; label: string; pinned?: boolean }

export interface FilterOption {
	kind: FilterItem['kind']
	value: string | number
	label: string
	category: string
	entityType?: string
	granblueId?: string
	element?: number
	season?: number | null
	series?: UnifiedSearchSeriesRef[] | null
}

export interface PlaceholderSuggestion {
	label: string
	category: string
	option?: FilterOption
}

/** Selected values per Collection filter group */
export interface CollectionFilterState {
	element: number[]
	rarity: number[]
	season: number[]
	/** Series filters - number[] for characters, string[] for weapons (UUIDs) */
	series: (number | string)[]
	race: number[]
	proficiency: number[]
	gender: number[]
	/** Perpetuity Ring: 1 for ringed, 0 for not (owned characters only) */
	perpetuity: number[]
}

export type CollectionFilterKey = keyof CollectionFilterState

/** One choice in a Collection filter group */
export interface CollectionFilterOption {
	value: number | string
	label: string
	color?: string
	image?: string
	imageBackground?: string
	imageRound?: boolean
	imageUncropped?: boolean
}

/** One Collection filter group as rendered by the inline pickers, More menu and mobile sheet */
export interface CollectionFilterConfig {
	key: CollectionFilterKey
	options: CollectionFilterOption[]
	value: (number | string)[]
	onChange: (value: (number | string)[]) => void
	placeholder: string
}
