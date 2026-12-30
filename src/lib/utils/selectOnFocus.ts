const selecting = new WeakSet<HTMLElement>()

/**
 * Selects all of a field's text from its focus handler. On iOS, select() can
 * fire focus again before it returns, which would call the handler forever.
 *
 * Returns false for that nested focus, so the handler can ignore it.
 */
export function selectOnFocus(field: HTMLInputElement | HTMLTextAreaElement): boolean {
	if (selecting.has(field)) return false
	selecting.add(field)
	try {
		field.select()
	} finally {
		selecting.delete(field)
	}
	return true
}
