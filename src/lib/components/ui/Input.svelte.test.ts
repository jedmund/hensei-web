import { describe, it, expect, afterEach, vi } from 'vitest'
import { mount, unmount } from 'svelte'
import Input from './Input.svelte'

let component: ReturnType<typeof mount> | undefined

afterEach(() => {
	if (component) unmount(component)
	component = undefined
	document.body.innerHTML = ''
	vi.restoreAllMocks()
})

function setup() {
	const handleFocus = vi.fn()
	component = mount(Input, { target: document.body, props: { value: 'text', handleFocus } })
	return { handleFocus, input: document.querySelector('input')! }
}

describe('Input', () => {
	it('selects its text on every focus', () => {
		const select = vi.spyOn(HTMLInputElement.prototype, 'select')
		const { handleFocus, input } = setup()
		input.focus()
		input.blur()
		input.focus()
		expect(select).toHaveBeenCalledTimes(2)
		expect(handleFocus).toHaveBeenCalledTimes(2)
	})

	it('handles focus once when select() fires focus again, as iOS WebKit can', () => {
		let refires = 0
		const select = vi.spyOn(HTMLInputElement.prototype, 'select').mockImplementation(function (
			this: HTMLInputElement
		) {
			// Capped so a regression fails the assertions, not the stack
			if (refires++ < 5) this.dispatchEvent(new FocusEvent('focus'))
		})
		const { handleFocus, input } = setup()
		input.focus()
		expect(select).toHaveBeenCalledTimes(1)
		expect(handleFocus).toHaveBeenCalledTimes(1)
	})
})
