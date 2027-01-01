import { fromSavedSpark } from '$lib/api/adapters/savedSpark.adapter'
import { DEFAULT_DRAWS, sparkItemCount, writeSpark, type Spark } from '$lib/features/spark/spark'
import type { SavedSpark } from '$lib/types/api/savedSpark'

type Dated = Pick<SavedSpark, 'id' | 'sparkDate' | 'lastDrawnOn' | 'lastDrawnAt' | 'createdAt'>

/** The day a saved spark is listed under: when the player last drew on it */
export const lastDrawnOn = (saved: Dated) => saved.lastDrawnOn ?? saved.sparkDate

const time = (saved: Dated) => Date.parse(saved.lastDrawnAt ?? saved.createdAt)

/** Newest last draw first, in the same order as the API's pages (SavedSpark.newest_first) */
export const byLastDrawn = (a: Dated, b: Dated) =>
	lastDrawnOn(b).localeCompare(lastDrawnOn(a)) || time(b) - time(a) || (a.id < b.id ? 1 : -1)

/**
 * The saved spark to open the spark maker on: the one in progress last drawn
 * on, while its banner is active. `rows` is in the list's order. A link that
 * brought its own spark is kept, unless it is that same spark: the page writes
 * the board to its URL, so a reload picks the saved spark up again.
 */
export function sparkToResume(rows: readonly SavedSpark[], opened: Spark): SavedSpark | undefined {
	const current = rows.find((row) => row.inProgress)
	if (!current) return undefined
	const blank = sparkItemCount(opened) === 0 && opened.draws === DEFAULT_DRAWS
	const same = writeSpark(fromSavedSpark(current).spark) === writeSpark(opened)
	return blank || same ? current : undefined
}
