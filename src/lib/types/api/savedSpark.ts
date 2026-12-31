import type { SparkMark } from '$lib/features/spark/spark'

/**
 * A spark saved to the signed-in user's account: the spark maker's `Spark`
 * plus the day they sparked. Private to its owner.
 */
export interface SavedSpark {
	id: string
	/** The day they sparked, as YYYY-MM-DD with no time zone */
	sparkDate: string
	characters: string[]
	moons: string[]
	summons: string[]
	/** The sparked items, in column order */
	sparkedMarks: SparkMark[]
	draws: number
	/** The gacha it was on, as the spark maker's pool and season values */
	pool: string | null
	season: string | null
	/** On the Collab pool, the collab event it was on */
	collabEventId: string | null
	/**
	 * A spark the extension builds from the player's draws (GBF-329): whether
	 * its spark window is still open, when it ends, the game's spark points as
	 * last seen, and how many draws were counted without their items
	 */
	inProgress?: boolean
	endsAt?: string | null
	gamePoints?: number | null
	missingDraws?: number
	/**
	 * When the player last drew, for a spark the extension builds, and that day
	 * as YYYY-MM-DD in the game's time. A spark entered by hand has no time, and
	 * its day is its sparkDate.
	 */
	lastDrawnAt?: string | null
	lastDrawnOn?: string
	/** Bumped on every change; sent back on save so a stale page can't overwrite draws */
	lockVersion?: number
	createdAt: string
	updatedAt: string
}

/** What create and update send (camelCase; the adapter snake-cases it) */
export type SavedSparkPayload = Pick<
	SavedSpark,
	| 'sparkDate'
	| 'characters'
	| 'moons'
	| 'summons'
	| 'sparkedMarks'
	| 'draws'
	| 'pool'
	| 'season'
	| 'collabEventId'
>
