import { BaseAdapter } from './base.adapter'
import type { Party } from '$lib/types/api/party'
import type { SupportSummon } from '$lib/types/api/supportSummon'
import type { QueryParams, RequestOptions } from './types'
import { DEFAULT_ADAPTER_CONFIG } from './config'
import type { SocialProvider } from '$lib/auth/socialProviders'

/**
 * API response for user data (already camelCased by BaseAdapter.transformResponse)
 * Note: BaseAdapter automatically transforms snake_case to camelCase,
 * so we receive granblueId, showGamertag, etc.
 */
interface ApiUserResponse {
	id: string
	username: string
	displayName?: string | null // transformed from display_name
	description?: string | null
	language: string
	private: boolean
	gender: number
	theme: string
	role: number
	granblueId?: number | string | null // API returns number, transformed to camelCase
	showGamertag?: boolean // transformed from show_gamertag
	wikiProfile?: string | null // transformed from wiki_profile
	youtube?: string | null
	collectionPrivacy?: number // transformed from collection_privacy (0=everyone, 1=crew_only, 2=private)
	collectionAccessible?: boolean // transformed from collection_accessible (only present when ?check_collection=true)
	supportSummonsAccessible?: boolean // transformed from support_summons_accessible (only present when ?check_support_summons=true)
	importWeapons?: boolean // transformed from import_weapons
	sparkCapture?: boolean // transformed from spark_capture
	defaultImportVisibility?: number // transformed from default_import_visibility
	simplePortraits?: boolean // transformed from simple_portraits
	defaultRepView?: string // transformed from default_rep_view
	timezone?: string
	gamertag?: string
	crewName?: string
	email?: string // Only included in settings view
	emailVerified?: boolean // Only included in settings view
	hasPassword?: boolean // Only included in settings view
	passwordPromptDismissed?: boolean // Only included in settings view
	wikiExportGuidelinesAccepted?: boolean // Only included in settings view
	avatar: {
		picture: string
		element: string
	}
}

/**
 * Transformed user info (camelCase for frontend)
 * Uses our preferred naming convention (showCrewGamertag, crewGamertag)
 */
export interface UserInfo {
	id: string
	username: string
	displayName?: string | null
	description?: string
	language: string
	private: boolean
	gender: number
	theme: string
	role: number
	granblueId?: string
	showCrewGamertag?: boolean
	wikiProfile?: string
	youtube?: string
	collectionPrivacy?: number
	collectionAccessible?: boolean
	supportSummonsAccessible?: boolean
	importWeapons?: boolean
	sparkCapture?: boolean
	defaultImportVisibility?: number
	simplePortraits?: boolean
	defaultRepView?: string
	timezone?: string
	crewGamertag?: string
	crewName?: string
	avatar: {
		picture: string
		element: string
	}
}

/**
 * User settings info - includes email (only returned by /users/me endpoint)
 */
export interface UserSettings extends UserInfo {
	email: string
	emailVerified: boolean
	hasStoredEditKeys?: boolean
	/** False for accounts created with a provider that haven't set a password. */
	hasPassword: boolean
	passwordPromptDismissed: boolean
	/** Accepted the notice on the gbf.wiki export; asked once per account */
	wikiExportGuidelinesAccepted: boolean
}

/** A provider linked to the current user (`GET /users/me/identities`). */
export interface UserIdentity {
	provider: SocialProvider
	email: string | null
	isPrivateEmail: boolean
	createdAt: string
}

export interface UserProfile extends UserInfo {
	parties?: Party[]
}

export interface UserProfileResponse {
	user: UserProfile
	items: Party[]
	page: number
	total?: number
	totalPages?: number
	perPage?: number
}

/**
 * Transform API user response to frontend UserInfo format
 * Renames API fields to our preferred naming convention
 */
function transformUserResponse(apiUser: ApiUserResponse): UserInfo {
	return {
		id: apiUser.id,
		username: apiUser.username,
		displayName: apiUser.displayName ?? undefined,
		description: apiUser.description ?? undefined,
		language: apiUser.language,
		private: apiUser.private,
		gender: apiUser.gender,
		theme: apiUser.theme,
		role: apiUser.role,
		// granblueId comes as number from API, convert to string
		granblueId: apiUser.granblueId != null ? String(apiUser.granblueId) : undefined,
		// Rename showGamertag to showCrewGamertag
		showCrewGamertag: apiUser.showGamertag,
		wikiProfile: apiUser.wikiProfile ?? undefined,
		youtube: apiUser.youtube ?? undefined,
		collectionPrivacy: apiUser.collectionPrivacy,
		collectionAccessible: apiUser.collectionAccessible,
		supportSummonsAccessible: apiUser.supportSummonsAccessible,
		importWeapons: apiUser.importWeapons,
		sparkCapture: apiUser.sparkCapture,
		defaultImportVisibility: apiUser.defaultImportVisibility,
		simplePortraits: apiUser.simplePortraits,
		defaultRepView: apiUser.defaultRepView,
		timezone: apiUser.timezone,
		// Rename gamertag to crewGamertag
		crewGamertag: apiUser.gamertag,
		crewName: apiUser.crewName,
		avatar: apiUser.avatar
	}
}

/**
 * Transform API user response to frontend UserSettings format (includes email)
 */
function transformSettingsResponse(
	apiUser: ApiUserResponse & { hasStoredEditKeys?: boolean }
): UserSettings {
	return {
		...transformUserResponse(apiUser),
		email: apiUser.email ?? '',
		emailVerified: apiUser.emailVerified ?? false,
		hasStoredEditKeys: apiUser.hasStoredEditKeys ?? false,
		// Default to "has a password" so the banner never shows on missing data
		hasPassword: apiUser.hasPassword ?? true,
		passwordPromptDismissed: apiUser.passwordPromptDismissed ?? false,
		wikiExportGuidelinesAccepted: apiUser.wikiExportGuidelinesAccepted ?? false
	}
}

/**
 * Adapter for user-related API operations
 */
export class UserAdapter extends BaseAdapter {
	/**
	 * Search users by username prefix
	 */
	async searchUsers(query: string, options?: RequestOptions): Promise<UserInfo[]> {
		const response = await this.request<{ users: ApiUserResponse[] }>('/users/search', {
			...options,
			params: { query }
		})
		return response.users.map(transformUserResponse)
	}

	/**
	 * Get user information.
	 *
	 * Pass `checkCollection: true` to have the backend include
	 * `collection_accessible` so the caller can decide whether to render the
	 * private state. `checkSupportSummons: true` does the same for support
	 * summons via the `support_summons_accessible` field.
	 */
	async getInfo(
		username: string,
		options?: RequestOptions & { checkCollection?: boolean; checkSupportSummons?: boolean }
	): Promise<UserInfo> {
		const { checkCollection, checkSupportSummons, query, ...rest } = options ?? {}
		const mergedQuery: QueryParams = { ...(query ?? {}) }
		if (checkCollection) mergedQuery.check_collection = true
		if (checkSupportSummons) mergedQuery.check_support_summons = true
		const hasQuery = Object.keys(mergedQuery).length > 0
		const result = await this.request<ApiUserResponse>(
			`/users/info/${encodeURIComponent(username)}`,
			{ ...rest, ...(hasQuery ? { query: mergedQuery } : {}) }
		)
		return transformUserResponse(result)
	}

	/**
	 * List a user's support summons. Returns up to 22 slots (3 per element
	 * section + 4 misc). 403s when the user has their support summons set to
	 * private and the viewer isn't the owner.
	 */
	async getSupportSummons(username: string, options?: RequestOptions): Promise<SupportSummon[]> {
		const response = await this.request<{ supportSummons: SupportSummon[] }>(
			`/users/${encodeURIComponent(username)}/support_summons`,
			options
		)
		return response.supportSummons ?? []
	}

	/**
	 * Get user profile with their parties
	 */
	async getProfile(
		username: string,
		page = 1,
		options?: RequestOptions
	): Promise<UserProfileResponse> {
		const params = page > 1 ? { page } : undefined
		const response = await this.request<{
			profile: ApiUserResponse & { parties?: Party[] }
			meta?: {
				count?: number
				total_pages?: number
				totalPages?: number
				per_page?: number
				perPage?: number
			}
		}>(`/users/${encodeURIComponent(username)}`, { params, ...options })

		const items = Array.isArray(response.profile?.parties) ? response.profile.parties : []

		// Transform API response to frontend format
		const user: UserProfile = {
			...transformUserResponse(response.profile),
			parties: items
		}

		const result: UserProfileResponse = {
			user,
			items,
			page
		}

		if (response.meta?.count !== undefined) {
			result.total = response.meta.count
		}
		const totalPages = response.meta?.total_pages ?? response.meta?.totalPages
		if (totalPages !== undefined) {
			result.totalPages = totalPages
		}
		const perPage = response.meta?.per_page ?? response.meta?.perPage
		if (perPage !== undefined) {
			result.perPage = perPage
		}

		return result
	}

	/**
	 * Get user profile parties (for infinite scroll)
	 * Returns in standard paginated format
	 */
	async getProfileParties(
		username: string,
		page = 1
	): Promise<{
		results: Party[]
		page: number
		total: number
		totalPages: number
		perPage: number
	}> {
		const response = await this.getProfile(username, page)
		return {
			results: response.items,
			page: response.page,
			total: response.total || 0,
			totalPages: response.totalPages || 1,
			perPage: response.perPage || 20
		}
	}

	/**
	 * Get user's favorite parties
	 */
	async getFavorites(options: { page?: number } = {}): Promise<{
		items: Party[]
		page: number
		total: number
		totalPages: number
		perPage: number
	}> {
		const { page = 1 } = options
		const params = page > 1 ? { page } : undefined

		const response = await this.request<{
			results: Party[]
			total: number
			total_pages?: number
			totalPages?: number
			per?: number
		}>('/parties/favorites', { params })

		return {
			items: response.results,
			page,
			total: response.total,
			totalPages: response.total_pages || response.totalPages || 1,
			perPage: response.per || 20
		}
	}

	/**
	 * Check username availability
	 */
	async checkUsernameAvailability(username: string): Promise<{ available: boolean }> {
		return this.request<{ available: boolean }>(`/check/username`, {
			method: 'POST',
			body: JSON.stringify({ username })
		})
	}

	/**
	 * Check email availability
	 */
	async checkEmailAvailability(email: string): Promise<{ available: boolean }> {
		return this.request<{ available: boolean }>(`/check/email`, {
			method: 'POST',
			body: JSON.stringify({ email })
		})
	}

	/**
	 * Update user profile
	 */
	async updateProfile(updates: Partial<UserInfo>): Promise<UserInfo> {
		// Wrap updates in 'user' key as required by Rails backend
		const result = await this.request<ApiUserResponse>('/users/me', {
			method: 'PUT',
			body: JSON.stringify({ user: updates })
		})

		// Clear cache for current user after update
		this.clearCache('/users/me')

		return transformUserResponse(result)
	}

	/**
	 * Resend email verification
	 */
	async resendVerificationEmail(): Promise<{ message: string }> {
		return this.request<{ message: string }>('/email_verifications', {
			method: 'POST'
		})
	}

	/**
	 * Get current user settings (includes email - only for settings modal)
	 */
	async getCurrentUser(): Promise<UserSettings> {
		const result = await this.request<ApiUserResponse>('/users/me')
		return transformSettingsResponse(result)
	}

	/**
	 * List the providers linked to the current user
	 */
	async getIdentities(): Promise<UserIdentity[]> {
		return this.request<UserIdentity[]>('/users/me/identities')
	}

	/**
	 * Unlink a provider. The API refuses (422 last_login_method) when it's
	 * the account's only way to log in.
	 */
	async unlinkIdentity(provider: SocialProvider): Promise<void> {
		await this.request<void>(`/users/me/identities/${encodeURIComponent(provider)}`, {
			method: 'DELETE'
		})
	}

	/**
	 * Hide the "set a password" banner for good
	 */
	async dismissPasswordPrompt(): Promise<void> {
		await this.request<unknown>('/users/me', {
			method: 'PUT',
			body: { user: { passwordPromptDismissed: true } }
		})
		this.clearCache('/users/me')
	}

	/**
	 * Record that the user accepted the gbf.wiki export notice, for good
	 */
	async acceptWikiExportGuidelines(): Promise<void> {
		await this.request<unknown>('/users/me', {
			method: 'PUT',
			body: { user: { wikiExportGuidelinesAccepted: true } }
		})
		this.clearCache('/users/me')
	}

	/**
	 * Send the password reset email, which also sets a first password
	 */
	async requestPasswordReset(email: string): Promise<void> {
		await this.request<unknown>('/password_resets', {
			method: 'POST',
			body: { email }
		})
	}

	/**
	 * Deposit edit keys to the server for safekeeping
	 */
	async depositEditKeys(
		editKeys: Array<{ shortcode: string; editKey: string }>
	): Promise<{ deposited: number }> {
		return this.request<{ deposited: number }>('/users/edit_keys', {
			method: 'POST',
			body: { editKeys }
		})
	}
}

export const userAdapter = new UserAdapter(DEFAULT_ADAPTER_CONFIG)
