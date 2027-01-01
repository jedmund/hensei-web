import { fromSavedSpark } from '$lib/api/adapters/savedSpark.adapter'
import { isClassicPool } from '$lib/features/spark/pools'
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
 * on, while its banner is active. Classic is left out, since it only resets
 * once a year and a few stray draws would open it on every visit. `rows` is in
 * the list's order.
 *
 * A link that brought its own spark is kept, unless it is a spark in progress:
 * the page writes the board to its URL, so a reload picks the saved spark up
 * again, Classic or not.
 */
export function sparkToResume(rows: readonly SavedSpark[], opened: Spark): SavedSpark | undefined {
	const current = rows.filter((row) => row.inProgress)
	const link = writeSpark(opened)
	const reloaded = current.find((row) => writeSpark(fromSavedSpark(row).spark) === link)
	if (reloaded) return reloaded
	const blank = sparkItemCount(opened) === 0 && opened.draws === DEFAULT_DRAWS
	return blank ? current.find((row) => !isClassicPool(row.pool)) : undefined
}
