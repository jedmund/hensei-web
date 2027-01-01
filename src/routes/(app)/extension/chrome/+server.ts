/**
 * The address the extension opens for its Chrome Web Store listing:
 * GET /extension/chrome. Installed copies can't be changed, so if the listing
 * moves, this is what sends them to the new one. Keep the route, and keep the
 * redirect temporary so browsers don't remember the old target.
 */

import { redirect } from '@sveltejs/kit'
import { CHROME_STORE_URL } from '$lib/extensionStore'
import type { RequestHandler } from './$types'

export const GET: RequestHandler = () => {
	redirect(302, CHROME_STORE_URL)
}
