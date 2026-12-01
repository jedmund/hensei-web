import { findPromotion, SPARK_POOLS, SPARK_SEASONS } from '$lib/features/spark/pools'

/** The pool and season of the main draw on a day, as the spark maker's values */
export interface SparkKind {
	pool: string | null
	season: string | null
}

/**
 * The pool and season of the banner running on a day: the API's
 * GET /gacha/pool_on (BannerHistory::Kind), a gala if one ran that day.
 *
 * Best-effort: a failure, or values the spark maker doesn't know, is null.
 */
export async function fetchPoolOn(
	fetch: typeof globalThis.fetch,
	base: string,
	date: string | null,
	signal?: AbortSignal
): Promise<SparkKind | null> {
	if (!date) return null
	try {
		const response = await fetch(`${base}/gacha/pool_on?${new URLSearchParams({ date })}`, {
			signal
		})
		if (!response.ok) return null
		const body = (await response.json()) as { pool?: unknown; season?: unknown }
		const pool = typeof body.pool === 'string' ? body.pool : null
		const season = typeof body.season === 'string' ? body.season : null
		if (!findPromotion(SPARK_POOLS, pool)) return null
		return { pool, season: findPromotion(SPARK_SEASONS, season) ? season : null }
	} catch {
		return null
	}
}
