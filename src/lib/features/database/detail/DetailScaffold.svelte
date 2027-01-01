<script lang="ts">
	import { DropdownMenu as DropdownMenuBase } from 'bits-ui'
	import DetailsHeader, { type DetailEntityType } from '$lib/components/ui/DetailsHeader.svelte'
	import SegmentedControl from '$lib/components/ui/segmented-control/SegmentedControl.svelte'
	import Segment from '$lib/components/ui/segmented-control/Segment.svelte'
	import Button from '$lib/components/ui/Button.svelte'
	import DropdownMenu from '$lib/components/ui/DropdownMenu.svelte'
	import type { Snippet } from 'svelte'

	export type DetailTab = 'info' | 'skills' | 'images' | 'raw' | 'picks'

	interface Props {
		/** Picks the placeholder image and the labels under the name */
		type?: DetailEntityType
		// eslint-disable-next-line @typescript-eslint/no-explicit-any -- dynamic entity shape from API
		item: any
		/** Without one the header shows only the name */
		image?: string
		fallbackImage?: string
		showEdit?: boolean
		editUrl?: string
		editMode?: boolean
		isSaving?: boolean
		saveSuccess?: boolean
		saveError?: string | null
		onSave?: () => void
		onCancel?: () => void
		// Tab navigation
		currentTab?: DetailTab
		onTabChange?: (tab: DetailTab) => void
		showTabs?: boolean
		/** Show the Raw Data tab (editor-only for characters, weapons and summons) */
		showRaw?: boolean
		/** The tabs after Info, replacing Skills/Images/Raw Data and their flags */
		tabs?: Array<{ value: DetailTab; label: string }>
		// Image download handlers
		onDownloadAllImages?: (force: boolean) => Promise<void>
		onDownloadSize?: (size: string) => Promise<void>
		availableSizes?: string[]
	}

	let {
		type,
		item,
		image,
		fallbackImage,
		showEdit = false,
		editUrl,
		editMode = false,
		isSaving = false,
		saveSuccess = false,
		saveError = null,
		onSave,
		onCancel,
		currentTab = 'info',
		onTabChange,
		showTabs = true,
		showRaw = true,
		tabs,
		onDownloadAllImages,
		onDownloadSize,
		availableSizes = [],
		children
	}: Props & { children: Snippet } = $props()

	let isDownloading = $state(false)
	let dropdownOpen = $state(false)

	function handleTabChange(value: string) {
		onTabChange?.(value as DetailTab)
	}

	async function handleDownloadAll(force: boolean) {
		if (!onDownloadAllImages) return
		isDownloading = true
		dropdownOpen = false
		try {
			await onDownloadAllImages(force)
		} finally {
			isDownloading = false
		}
	}

	async function handleDownloadSize(size: string) {
		if (!onDownloadSize) return
		isDownloading = true
		dropdownOpen = false
		try {
			await onDownloadSize(size)
		} finally {
			isDownloading = false
		}
	}

	// Show download button when on images tab and can edit
	const showDownloadDropdown = $derived(
		showEdit && currentTab === 'images' && onDownloadAllImages && !editMode
	)
</script>

<div class="content">
	<DetailsHeader
		{type}
		{item}
		{image}
		{fallbackImage}
		{editMode}
		{showEdit}
		{editUrl}
		onSave={onSave ?? (() => {})}
		onCancel={onCancel ?? (() => {})}
		{isSaving}
	/>

	{#if showTabs && !editMode}
		<div class="tab-navigation">
			<SegmentedControl
				value={currentTab}
				onValueChange={handleTabChange}
				variant="background"
				size="small"
			>
				<Segment value="info">Info</Segment>
				{#if tabs}
					{#each tabs as tab (tab.value)}
						<Segment value={tab.value}>{tab.label}</Segment>
					{/each}
				{:else}
					<Segment value="images">Images</Segment>
					{#if showRaw}
						<Segment value="raw">Raw Data</Segment>
					{/if}
				{/if}
			</SegmentedControl>

			{#if showDownloadDropdown}
				<div class="download-dropdown">
					<DropdownMenu bind:open={dropdownOpen} align="center">
						{#snippet trigger({ props })}
							<Button {...props} variant="secondary" size="small" disabled={isDownloading}>
								{isDownloading ? 'Downloading...' : 'Download Images'}
							</Button>
						{/snippet}
						{#snippet menu()}
							<DropdownMenuBase.Item
								class="dropdown-menu-item"
								onclick={() => handleDownloadAll(false)}
							>
								Download All Images
							</DropdownMenuBase.Item>
							<DropdownMenuBase.Item
								class="dropdown-menu-item"
								onclick={() => handleDownloadAll(true)}
							>
								Re-download All Images
							</DropdownMenuBase.Item>
							{#if availableSizes.length > 0}
								<DropdownMenuBase.Separator class="dropdown-menu-separator" />
								{#each availableSizes as size (size)}
									<DropdownMenuBase.Item
										class="dropdown-menu-item"
										onclick={() => handleDownloadSize(size)}
									>
										Download All "{size}" Images
									</DropdownMenuBase.Item>
								{/each}
							{/if}
						{/snippet}
					</DropdownMenu>
				</div>
			{/if}
		</div>
	{/if}

	{#if saveSuccess || saveError}
		<div class="edit-controls">
			{#if saveSuccess}
				<span class="success-message">Changes saved successfully!</span>
			{/if}
			{#if saveError}
				<span class="error-message">{saveError}</span>
			{/if}
		</div>
	{/if}

	{@render children?.()}
</div>

<style lang="scss">
	@use '$src/themes/spacing' as spacing;
	@use '$src/themes/typography' as typography;
	@use '$src/themes/effects' as effects;

	.content {
		overflow: visible;
		position: relative;
	}

	.tab-navigation {
		padding: spacing.$unit-2x;
		display: flex;
		justify-content: space-between;
		align-items: center;
		flex-wrap: wrap;
		gap: spacing.$unit;
	}

	.download-dropdown {
		margin-left: auto;
	}

	.edit-controls {
		padding: spacing.$unit-2x;
		border-bottom: 1px solid var(--border-medium);
		display: flex;
		gap: spacing.$unit;
		align-items: center;

		.success-message {
			color: var(--text-primary);
			font-size: typography.$font-small;
			animation: fadeIn effects.$duration-opacity-fade ease-in;
		}

		.error-message {
			color: var(--danger);
			font-size: typography.$font-small;
			animation: fadeIn effects.$duration-opacity-fade ease-in;
		}
	}

	@keyframes fadeIn {
		from {
			opacity: 0;
		}
		to {
			opacity: 1;
		}
	}
</style>
