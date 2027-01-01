<script lang="ts" generics="T extends string | number">
	import { Select as SelectPrimitive } from 'bits-ui'
	import Icon from '../Icon.svelte'

	interface Option {
		value: T
		label: string
		disabled?: boolean
		color?: string
		/** CSS color applied only to the check indicator, without rendering a color dot */
		indicatorColor?: string
		image?: string
		/** CSS background painted behind the image. When set, the image is wrapped
		 * in a placeholder container that always renders (even if `image` is empty),
		 * matching the visual treatment of catalog icons elsewhere in the app. */
		imageBackground?: string
		/** Makes the imageBackground container a circle */
		imageRound?: boolean
		/** Muted number after the label, e.g. how many results the option matches */
		count?: number
	}

	interface Props {
		options: Option[]
		value?: T[]
		onValueChange?: (value: T[]) => void
		placeholder?: string
		/** Override the trigger display text (bypasses default "N selected" logic) */
		displayText?: string
		/** Minimum number of items that must stay selected (default: 0) */
		minSelected?: number
		disabled?: boolean
		size?: 'small' | 'medium' | 'large'
		contained?: boolean
		fullWidth?: boolean
		class?: string
		/** Bindable open state — useful when the parent wants to close the
		 * dropdown imperatively (e.g. after the selection hits a cap). */
		open?: boolean
		/**
		 * Just the selected options' images (up to three, then a count) and a
		 * chevron, for a tight row; the menu is unchanged. The
		 * placeholder becomes the trigger's label.
		 */
		compact?: boolean
		/** The compact trigger's image when nothing is selected */
		placeholderImage?: string
	}

	let {
		options = [],
		value = $bindable([]),
		onValueChange,
		placeholder = 'Select...',
		displayText,
		minSelected = 0,
		disabled = false,
		size = 'small',
		contained = false,
		fullWidth = false,
		class: className = '',
		open = $bindable(false),
		compact = false,
		placeholderImage
	}: Props = $props()

	// Convert options to string values for Bits UI. When `minSelected` is the
	// active reason an option is disabled (the user is at the floor and the
	// option is one of the currently-selected items they'd remove), expose a
	// flag so the rendered item can surface a title explaining why.
	const stringOptions = $derived(
		options.map((opt) => {
			const atFloor = minSelected > 0 && value.length <= minSelected && value.includes(opt.value)
			return {
				...opt,
				value: String(opt.value),
				disabled: opt.disabled || atFloor,
				disabledReason: !opt.disabled && atFloor ? ('min' as const) : undefined
			}
		})
	)

	const minSelectedTitle = $derived(
		minSelected > 0 ? `At least ${minSelected} must remain selected` : ''
	)

	// Convert value array to string array for Bits UI
	const stringValue = $derived(value.map((v) => String(v)))

	// Get first selected option for display (image/color)
	const firstSelectedOption = $derived(
		value.length > 0 ? options.find((opt) => opt.value === value[0]) : undefined
	)

	// A compact trigger shows this many selected images, then a count
	const COMPACT_IMAGES = 3
	// In the menu's order, whatever order they were picked in
	const selectedImages = $derived(
		options.filter((opt) => value.includes(opt.value) && opt.image).map((opt) => opt.image ?? '')
	)

	// Get selected labels for display
	const selectedLabels = $derived.by(() => {
		if (value.length === 0) return null
		if (value.length === 1) {
			return options.find((opt) => opt.value === value[0])?.label
		}
		return `${value.length} selected`
	})

	const selectClasses = $derived(
		[
			'multi-select',
			size,
			contained && 'contained',
			fullWidth && 'full',
			disabled && 'disabled',
			compact && 'compact',
			value.length > 0 && 'has-value',
			className
		]
			.filter(Boolean)
			.join(' ')
	)

	function handleValueChange(newValue: string[]) {
		// Convert strings back to original type
		const typedValue = newValue.map((v) =>
			typeof options[0]?.value === 'number' ? Number(v) : v
		) as T[]
		value = typedValue
		onValueChange?.(typedValue)
	}
</script>

<SelectPrimitive.Root
	type="multiple"
	value={stringValue}
	onValueChange={handleValueChange}
	bind:open
	{disabled}
	items={stringOptions}
>
	<SelectPrimitive.Trigger
		class={selectClasses}
		data-placeholder={value.length === 0}
		aria-label={compact ? (selectedLabels ?? placeholder) : undefined}
	>
		{#if compact}
			{@const images = selectedImages.length > 0 ? selectedImages : [placeholderImage ?? '']}
			{#each images.slice(0, COMPACT_IMAGES).filter(Boolean) as image, index (index)}
				<img src={image} alt="" class="trigger-image" />
			{/each}
			{#if value.length > COMPACT_IMAGES}
				<span class="more">+{value.length - COMPACT_IMAGES}</span>
			{/if}
		{:else if !displayText}
			{#if firstSelectedOption?.imageBackground}
				<span
					class="trigger-image-container"
					class:round={firstSelectedOption.imageRound}
					style="background-color: {firstSelectedOption.imageBackground}"
				>
					{#if firstSelectedOption.image}
						<img src={firstSelectedOption.image} alt="" />
					{/if}
				</span>
			{:else if firstSelectedOption?.image}
				<img src={firstSelectedOption.image} alt="" class="trigger-image" />
			{:else if firstSelectedOption?.color}
				<span class="trigger-color-dot" style="background-color: {firstSelectedOption.color}"
				></span>
			{/if}
		{/if}
		{#if !compact}
			<span class="text">{displayText ?? selectedLabels ?? placeholder}</span>
		{/if}
		<Icon name="chevron-down-small" size={14} class="chevron" />
	</SelectPrimitive.Trigger>

	<SelectPrimitive.Content class="multi-content{compact ? ' compact' : ''}">
		<SelectPrimitive.Viewport>
			{#each stringOptions as option (option.value)}
				<SelectPrimitive.Item
					value={option.value}
					label={option.label}
					disabled={option.disabled}
					title={option.disabledReason === 'min' ? minSelectedTitle : undefined}
					class="multi-item"
					style={option.indicatorColor
						? `--option-color: ${option.indicatorColor}`
						: option.color
							? `--option-color: ${option.color}`
							: ''}
				>
					{#snippet children({ selected })}
						{#if option.imageBackground}
							<span
								class="item-image-container"
								class:round={option.imageRound}
								style="background-color: {option.imageBackground}"
							>
								{#if option.image}
									<img src={option.image} alt="" />
								{/if}
							</span>
						{:else if option.image}
							<img src={option.image} alt="" class="item-image" />
						{/if}
						<span
							class="label"
							class:has-color={!!option.color && !option.image && !option.imageBackground}
							class:selected
						>
							{option.label}
						</span>
						{#if option.count !== undefined}
							<span class="count">{option.count.toLocaleString()}</span>
						{/if}
						<span class="indicator">
							<Icon name="check" size={12} class="check-icon {selected ? 'visible' : ''}" />
						</span>
					{/snippet}
				</SelectPrimitive.Item>
			{/each}
		</SelectPrimitive.Viewport>
	</SelectPrimitive.Content>
</SelectPrimitive.Root>

<style lang="scss">
	@use '$src/themes/spacing' as *;
	@use '$src/themes/colors' as *;
	@use '$src/themes/typography' as *;
	@use '$src/themes/layout' as *;
	@use '$src/themes/mixins' as *;
	@use '$src/themes/effects' as *;

	// Trigger styling - base styles
	:global([data-select-trigger].multi-select) {
		all: unset;
		box-sizing: border-box;
		-webkit-font-smoothing: antialiased;
		align-items: center;
		background-color: var(--input-bg);
		border-radius: $input-corner;
		// Matches Input: 2px reserved for the focus border
		border: 2px solid transparent;
		color: var(--text-primary);
		cursor: pointer;
		display: inline-flex;
		font-family: var(--font-family);
		gap: $unit-half;
		@include smooth-transition($duration-quick, background-color, border-color, box-shadow);

		&:hover:not(.disabled) {
			background-color: var(--input-bg-hover);
		}

		&:focus-visible {
			@include focus-ring($blue);
		}

		&.disabled {
			cursor: not-allowed;
			background-color: var(--input-bg-disabled, var(--input-bg));
			color: var(--text-tertiary);

			.text {
				color: var(--text-tertiary);
			}

			:global(.chevron) {
				color: var(--text-tertiary);
				opacity: 0.6;
			}

			.trigger-image-container {
				opacity: 0.5;
			}
		}

		&[data-placeholder='true'] .text {
			color: var(--text-secondary);
		}

		&.has-value {
			border-color: var(--accent-color, $blue);
			background-color: rgba($blue, 0.08);
		}

		.text {
			flex: 1;
			text-align: left;
			white-space: nowrap;
			overflow: hidden;
			text-overflow: ellipsis;
			color: var(--text-primary);
		}

		.trigger-image {
			width: $unit-3x;
			height: $unit-3x;
			flex-shrink: 0;
			object-fit: contain;
		}

		.trigger-image-container {
			display: inline-flex;
			align-items: center;
			justify-content: center;
			width: $unit-3x;
			height: $unit-3x;
			flex-shrink: 0;
			margin-right: $unit-half;
			border-radius: $item-corner;
			overflow: hidden;

			img {
				width: 100%;
				height: 100%;
				object-fit: contain;
			}

			&.round {
				border-radius: 50%;
			}
		}

		.trigger-color-dot {
			width: 10px;
			height: 10px;
			border-radius: 50%;
			flex-shrink: 0;
		}

		:global(.chevron) {
			flex-shrink: 0;
			color: var(--text-tertiary);
		}
	}

	// Size: small
	:global([data-select-trigger].multi-select.small) {
		padding: $unit-half $unit;
		font-size: $font-small;
		min-height: $unit-3x;
	}

	// Size: medium (default for standalone use)
	:global([data-select-trigger].multi-select.medium) {
		padding: $unit calc($unit * 1.5);
		font-size: $font-regular;
		min-height: $unit-4x;
	}

	// Variant: contained
	:global([data-select-trigger].multi-select.contained) {
		background-color: var(--input-bound-bg);

		&:hover:not(.disabled) {
			background-color: var(--input-bound-bg-hover);
		}
	}

	// Variant: full width
	:global([data-select-trigger].multi-select.full) {
		width: 100%;
	}

	// Variant: compact, an image and a chevron. No height of its own, so a
	// row can stretch it to the field beside it.
	:global([data-select-trigger].multi-select.compact) {
		flex: none;
		min-height: 0;
		padding-block: 0;

		:global(.more) {
			color: var(--text-secondary);
			font-size: $font-small;
			font-weight: $medium;
			font-variant-numeric: tabular-nums;
		}
	}

	// A compact trigger is narrower than its labels, so the menu takes their width
	:global([data-select-content].multi-content.compact) {
		min-width: max(var(--bits-select-anchor-width), calc($unit * 22));
	}

	// Dropdown content
	:global([data-select-content].multi-content) {
		background: var(--dialog-bg);
		border-radius: $card-corner;
		border: 1px solid rgba(0, 0, 0, 0.1);
		box-shadow: var(--shadow-lg);
		padding: $unit-half;
		min-width: var(--bits-select-anchor-width);
		max-height: 280px;
		overflow: auto;
		z-index: $z-popover;
		animation: fadeIn $duration-opacity-fade ease-out;

		@keyframes fadeIn {
			from {
				opacity: 0;
				transform: translateY(-4px);
			}
			to {
				opacity: 1;
				transform: translateY(0);
			}
		}
	}

	// Dropdown items
	:global([data-select-item].multi-item) {
		align-items: center;
		border-radius: $item-corner;
		color: var(--text-primary);
		cursor: pointer;
		display: flex;
		gap: $unit;
		padding: $unit calc($unit * 1.5);
		user-select: none;
		font-size: $font-small;
		font-weight: $normal;
		@include smooth-transition($duration-quick, background-color);

		&:hover {
			background-color: var(--select-contained-bg-hover);
		}

		&[data-disabled] {
			color: var(--text-tertiary);
			cursor: not-allowed;
			opacity: 0.5;
		}

		&:first-child {
			border-top-left-radius: $item-corner;
			border-top-right-radius: $item-corner;
		}

		&:last-child {
			border-bottom-left-radius: $item-corner;
			border-bottom-right-radius: $item-corner;
		}

		.item-image {
			width: $unit-3x;
			height: $unit-3x;
			flex-shrink: 0;
			object-fit: contain;
		}

		.item-image-container {
			display: inline-flex;
			align-items: center;
			justify-content: center;
			width: $unit-3x;
			height: $unit-3x;
			flex-shrink: 0;
			border-radius: $item-corner;
			overflow: hidden;

			img {
				width: 100%;
				height: 100%;
				object-fit: contain;
			}

			&.round {
				border-radius: 50%;
			}
		}

		:global(.check-icon) {
			opacity: 0;
			transition: opacity $duration-quick ease;
			color: inherit;
		}

		:global(.check-icon.visible) {
			opacity: 1;
		}

		.label {
			flex: 1;
			min-width: $unit-8x;

			&.selected {
				font-weight: $medium;
			}

			&.has-color {
				&::before {
					content: '';
					display: inline-block;
					width: 10px;
					height: 10px;
					border-radius: 50%;
					background: var(--option-color);
					margin-right: $unit;
				}
			}
		}

		.count {
			color: var(--text-tertiary);
			font-variant-numeric: tabular-nums;
		}

		:global(.indicator) {
			margin-left: auto;
			color: var(--option-color, var(--text-tertiary));
		}
	}

	// Highlighted state (separate global selector for typeahead)
	:global([data-select-item].multi-item[data-highlighted]) {
		background-color: var(--option-bg-hover);
	}
</style>
