/**
 * Provisional units: weapons, characters and summons the gacha import added
 * from the game, which no editor has checked yet (GBF-309). The three
 * resources share this field and its filter.
 */
import { m } from '$lib/paraglide/messages'

export const provisionalField = {
	key: 'provisional',
	kind: 'boolean',
	label: m.db_field_provisional,
	sublabel: m.db_hint_provisional,
	// Units added by hand are already checked
	form: { create: false },
	// Only worth a row while there's something to check. The edit form always
	// shows it: a hidden field isn't sent, so switching it off wouldn't save
	detail: { when: (v: Record<string, unknown>) => v.provisional === true }
} as const

export const provisionalToggle = { key: 'provisional', label: m.db_field_provisional }
