/**
 * Saved Spark Adapter
 *
 * The signed-in user's saved sparks: list (newest spark date first), get,
 * create, update and delete, plus conversion between a saved spark and the
 * spark maker's `Spark`.
 *
 * @module adapters/savedSpark
 */

import { BaseAdapter } from './base.adapter'
import { DEFAULT_ADAPTER_CONFIG } from './config'
import type { ApiPaginationMeta, PaginatedResponse, RequestOptions } from './types'
import { fitMarks, readSpark, writeSpark, type Spark } from '$lib/features/spark/spark'
import type { SavedSpark, SavedSparkPayload } from '$lib/types/api/savedSpark'

const BASE = '/sparks'
const DEFAULT_PER_PAGE = 15

const SPARK_DATE = /^(\d{4})-(\d{2})-(\d{2})$/

// The game's day: en-CA writes dates as YYYY-MM-DD
const JST_DAY = new Intl.DateTimeFormat('en-CA', {
	timeZone: 'Asia/Tokyo',
	year: 'numeric',
	month: '2-digit',
	day: '2-digit'
})

/** Today in JST, the game's time: the default spark date, and the latest one to offer */
export const todaySparkDate = (now: Date = new Date()) => JST_DAY.format(now)

/** True for a real calendar day written as YYYY-MM-DD */
export function isSparkDate(value: string): boolean {
	const match = value.match(SPARK_DATE)
	if (!match) return false
	const [year, month, day] = match.slice(1).map(Number) as [number, number, number]
	const date = new Date(year, month - 1, day)
	return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day
}

/** The request body for a spark and its date */
export function toSavedSparkPayload(spark: Spark, sparkDate: string): SavedSparkPayload {
	return {
		sparkDate,
		characters: [...spark.characters],
		moons: [...spark.moons],
		summons: [...spark.summons],
		sparkedMarks: fitMarks(spark.sparked, spark.draws),
		draws: spark.draws,
		pool: spark.pool,
		season: spark.season,
		collabEventId: spark.collab
	}
}

/**
 * A saved spark as the spark maker's `Spark` and its date. It goes through the
 * URL codec so it gets the same validation as a shared link: anything invalid
 * is dropped rather than breaking the page.
 */
export function fromSavedSpark(saved: SavedSpark): { spark: Spark; sparkDate: string } {
	return {
		spark: readSpark(
			new URLSearchParams(
				writeSpark({
					...saved,
					sparked: saved.sparkedMarks ?? [],
					date: saved.sparkDate,
					// Saved before collabs were kept
					collab: saved.collabEventId ?? null
				})
			)
		),
		sparkDate: saved.sparkDate
	}
}

export class SavedSparkAdapter extends BaseAdapter {
	/** The current user's sparks, newest spark date first */
	async list(
		params: { page?: number; perPage?: number } = {},
		options?: RequestOptions
	): Promise<PaginatedResponse<SavedSpark>> {
		const page = params.page ?? 1
		const response = await this.request<{ results: SavedSpark[]; meta?: ApiPaginationMeta }>(BASE, {
			...options,
			query: { page },
			headers: {
				...options?.headers,
				...(params.perPage ? { 'X-Per-Page': String(params.perPage) } : {})
			}
		})
		return this.toPaginatedResponse(
			response.results,
			response.meta,
			page,
			params.perPage ?? DEFAULT_PER_PAGE
		)
	}

	async get(id: string, options?: RequestOptions): Promise<SavedSpark> {
		const response = await this.request<{ spark: SavedSpark }>(`${BASE}/${id}`, options)
		return response.spark
	}

	async create(spark: Spark, sparkDate: string, options?: RequestOptions): Promise<SavedSpark> {
		const response = await this.request<{ spark: SavedSpark }>(BASE, {
			...options,
			method: 'POST',
			body: { spark: toSavedSparkPayload(spark, sparkDate) }
		})
		return response.spark
	}

	/**
	 * Replaces the saved spark's contents and date. With the lockVersion it
	 * was loaded at, a spark changed since (draws the extension added) is a
	 * ConflictError instead of being overwritten.
	 */
	async update(
		id: string,
		spark: Spark,
		sparkDate: string,
		options?: RequestOptions & { lockVersion?: number }
	): Promise<SavedSpark> {
		const { lockVersion, ...rest } = options ?? {}
		const payload = toSavedSparkPayload(spark, sparkDate)
		const response = await this.request<{ spark: SavedSpark }>(`${BASE}/${id}`, {
			...rest,
			method: 'PATCH',
			body: { spark: lockVersion === undefined ? payload : { ...payload, lockVersion } }
		})
		return response.spark
	}

	async destroy(id: string, options?: RequestOptions): Promise<void> {
		return this.request<void>(`${BASE}/${id}`, { ...options, method: 'DELETE' })
	}
}

export const savedSparkAdapter = new SavedSparkAdapter(DEFAULT_ADAPTER_CONFIG)
