import type { SavedSpark } from '$lib/types/api/savedSpark'

type Dated = Pick<SavedSpark, 'id' | 'sparkDate' | 'lastDrawnOn' | 'lastDrawnAt' | 'createdAt'>

/** The day a saved spark is listed under: when the player last drew on it */
export const lastDrawnOn = (saved: Dated) => saved.lastDrawnOn ?? saved.sparkDate

const time = (saved: Dated) => Date.parse(saved.lastDrawnAt ?? saved.createdAt)

/** Newest last draw first, in the same order as the API's pages (SavedSpark.newest_first) */
export const byLastDrawn = (a: Dated, b: Dated) =>
	lastDrawnOn(b).localeCompare(lastDrawnOn(a)) || time(b) - time(a) || (a.id < b.id ? 1 : -1)
