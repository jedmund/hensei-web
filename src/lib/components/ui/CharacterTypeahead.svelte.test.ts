import { afterEach, describe, expect, it, vi } from 'vitest'
import { flushSync, mount, unmount } from 'svelte'

vi.hoisted(() => {
	globalThis.ResizeObserver ??= class {
		observe() {}
		unobserve() {}
		disconnect() {}
	} as unknown as typeof ResizeObserver
})

import CharacterTypeahead from './CharacterTypeahead.svelte'

const miamint = { id: 'row-1', granblueId: '3040692000', label: 'Miamint' }
const narmaya = { id: 'row-2', granblueId: '3040000000', label: 'Narmaya' }

let mounted: ReturnType<typeof mount> | null = null

function render(initial: { value: string | null; initialCharacter: typeof miamint | null }) {
	const props = $state(initial)
	mounted = mount(CharacterTypeahead, {
		target: document.body,
		props: {
			get value() {
				return props.value
			},
			// The database form builds this inline, so every read is a new object:
			// that used to loop the component's sync effect
			get initialCharacter() {
				return props.initialCharacter && { ...props.initialCharacter }
			}
		}
	})
	flushSync()
	return props
}

afterEach(() => {
	if (mounted) unmount(mounted)
	mounted = null
	document.body.innerHTML = ''
})

describe('CharacterTypeahead', () => {
	it('shows the character it starts with', () => {
		render({ value: miamint.granblueId, initialCharacter: miamint })
		expect(document.body.textContent).toContain('Miamint')
	})

	it('follows its value from outside', () => {
		const props = render({ value: miamint.granblueId, initialCharacter: miamint })
		props.value = null
		flushSync()
		expect(document.body.textContent).not.toContain('Miamint')

		Object.assign(props, { value: narmaya.granblueId, initialCharacter: narmaya })
		flushSync()
		expect(document.body.textContent).toContain('Narmaya')
	})
})
