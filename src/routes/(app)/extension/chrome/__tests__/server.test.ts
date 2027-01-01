import { describe, expect, it } from 'vitest'
import { CHROME_STORE_URL } from '$lib/extensionStore'
import { GET } from '../+server'

describe('GET /extension/chrome', () => {
	it('redirects to the store listing without being remembered', () => {
		expect(() => GET({} as Parameters<typeof GET>[0])).toThrow(
			expect.objectContaining({ status: 302, location: CHROME_STORE_URL })
		)
	})
})
