<script lang="ts">
	import { m } from '$lib/paraglide/messages'
	import { mobileQuery } from '$lib/utils/viewport.svelte'
	import Select from '../Select.svelte'
	import MultiSelect from '../MultiSelect.svelte'
	import ElementPickerSegmented from './ElementPickerSegmented.svelte'
	import {
		ELEMENT_DISPLAY_ORDER,
		getElementLabel,
		getElementImage,
		getElementColor
	} from '$lib/utils/element'

	interface Props {
		value?: number | number[]
		onValueChange?: (value: number | number[]) => void
		multiple?: boolean
		includeAny?: boolean
		/** compact: a small trigger with just the element's icon, opening the dropdown's menu */
		mode?: 'auto' | 'segmented' | 'dropdown' | 'compact'
		contained?: boolean
		size?: 'small' | 'medium' | 'large'
		showClear?: boolean
		disabled?: boolean
		class?: string
	}

	let {
		value = $bindable(),
		onValueChange,
		multiple = false,
		includeAny = false,
		mode = 'auto',
		contained = false,
		size = 'medium',
		showClear = false,
		disabled = false,
		class: className = ''
	}: Props = $props()

	// Map size to segmented control size (small stays small, medium/large become regular)
	const segmentedSize = $derived(size === 'small' ? 'small' : 'regular')

	// Responsive detection for auto mode
	const isMobile = mobileQuery('(max-width: 640px)')

	// Determine if we should use dropdown mode
	const shouldUseDropdown = $derived(
		mode === 'dropdown' || mode === 'compact' || (mode === 'auto' && isMobile.current)
	)
	const compact = $derived(mode === 'compact')
	// Nothing picked shows the null element's icon, standing for any
	const anyImage = getElementImage(0)

	// Build element options for Select/MultiSelect
	const options = $derived.by(() => {
		const order = includeAny ? [0, ...ELEMENT_DISPLAY_ORDER] : ELEMENT_DISPLAY_ORDER
		return order.map((element) => ({
			value: element,
			label: getElementLabel(element),
			image: getElementImage(element),
			indicatorColor: getElementColor(element)
		}))
	})

	// Handle value changes for single-select dropdown
	function handleSingleChange(newValue: number | undefined) {
		if (newValue !== undefined) {
			value = newValue
			onValueChange?.(newValue)
		}
	}

	// Handle value changes for multi-select dropdown
	function handleMultipleChange(newValue: number[]) {
		value = newValue
		onValueChange?.(newValue)
	}

	// Handle value changes for segmented control
	function handleSegmentedChange(newValue: number | number[]) {
		value = newValue
		onValueChange?.(newValue)
	}
</script>

{#if shouldUseDropdown}
	{#if multiple}
		<MultiSelect
			{options}
			value={Array.isArray(value) ? value : value !== undefined ? [value] : []}
			onValueChange={handleMultipleChange}
			size="medium"
			{contained}
			{disabled}
			placeholder={m.placeholder_select_elements()}
			fullWidth={!compact}
			{compact}
			placeholderImage={anyImage}
			class={className}
		/>
	{:else}
		<Select
			{options}
			value={typeof value === 'number' ? value : undefined}
			onValueChange={handleSingleChange}
			size="medium"
			{contained}
			{disabled}
			placeholder={m.placeholder_select_element()}
			fullWidth={true}
			class={className}
		/>
	{/if}
{:else}
	<ElementPickerSegmented
		{value}
		onValueChange={handleSegmentedChange}
		{multiple}
		{includeAny}
		{contained}
		{showClear}
		size={segmentedSize}
		{disabled}
		class={className}
	/>
{/if}
