<script lang="ts">
	import { m } from '$lib/paraglide/messages'
	import type { PageData } from './$types'
	import type { CollectionCharacter, CollectionSortKey } from '$lib/types/api/collection'
	import { getContext, onDestroy, untrack } from 'svelte'
	import { createInfiniteQuery } from '@tanstack/svelte-query'
	import { page } from '$app/stores'
	import { goto } from '$app/navigation'
	import { collectionQueries } from '$lib/api/queries/collection.queries'
	import CollectionFilters from '$lib/components/collection/CollectionFilters.svelte'
	import type { CollectionFilterState } from '$lib/types/filter'
	import CollectionCharacterPane from '$lib/components/collection/CollectionCharacterPane.svelte'
	import { useUpdateCollectionCharacter } from '$lib/api/mutations/collection.mutations'
	import CollectionCharacterCard from '$lib/components/collection/CollectionCharacterCard.svelte'
	import CollectionCharacterRow from '$lib/components/collection/CollectionCharacterRow.svelte'
	import CollectionContextMenu from '$lib/components/collection/CollectionContextMenu.svelte'
	import SelectableCollectionCard from '$lib/components/collection/SelectableCollectionCard.svelte'
	import SelectableCollectionRow from '$lib/components/collection/SelectableCollectionRow.svelte'
	import Icon from '$lib/components/Icon.svelte'
	import { sidebar } from '$lib/stores/sidebar.svelte'
	import {
		collectionFilters,
		COLLECTION_FILTER_DEFAULTS
	} from '$lib/stores/collectionFilters.svelte'
	import { collectionTeamsPane } from '$lib/stores/collectionTeamsPane.svelte'
	import { viewMode } from '$lib/stores/viewMode.svelte'
	import { LOADED_IDS_KEY, type LoadedIdsContext } from '$lib/stores/selectionMode.svelte'
	import { useInfiniteLoader } from '$lib/stores/loaderState.svelte'
	import { localizedName } from '$lib/utils/locale'
	import { canAccessDatabase, getDatabaseUrl } from '$lib/utils/database'

	const { data }: { data: PageData } = $props()

	// Get loaded IDs context from layout
	const loadedIdsContext = getContext<LoadedIdsContext | undefined>(LOADED_IDS_KEY)

	// User's element for elemental styling
	const userElement = $derived(
		data.user?.avatar?.element as 'wind' | 'fire' | 'water' | 'earth' | 'dark' | 'light' | undefined
	)

	// Filter state: owners load saved filters from localStorage; non-owners start from defaults
	const initialFilters = data.isOwner
		? collectionFilters.characters
		: COLLECTION_FILTER_DEFAULTS.characters
	let elementFilters = $state<number[]>(initialFilters.element)
	let rarityFilters = $state<number[]>(initialFilters.rarity)
	let seriesFilters = $state<string[]>(initialFilters.series)
	let raceFilters = $state<number[]>(initialFilters.race)
	let proficiencyFilters = $state<number[]>(initialFilters.proficiency)
	let genderFilters = $state<number[]>(initialFilters.gender)
	let perpetuityFilters = $state<number[]>(initialFilters.perpetuity)
	let searchQuery = $state('')
	let unowned = $state(false)

	// Sort state, shared with the other item tabs
	const sortBy = $derived(collectionFilters.getItemSort(data.isOwner))

	// Sentinel for infinite scroll
	let sentinelEl = $state<HTMLElement>()

	// Build filters for query - all filters are now server-side for everyone
	const queryFilters = $derived({
		element: elementFilters.length > 0 ? elementFilters : undefined,
		rarity: rarityFilters.length > 0 ? rarityFilters : undefined,
		series: seriesFilters.length > 0 ? seriesFilters : undefined,
		race: raceFilters.length > 0 ? raceFilters : undefined,
		proficiency: proficiencyFilters.length > 0 ? proficiencyFilters : undefined,
		gender: genderFilters.length > 0 ? genderFilters : undefined,
		// Missing characters have no ring, so the filter only applies to owned ones
		perpetuity: !unowned && perpetuityFilters.length > 0 ? perpetuityFilters : undefined,
		search: searchQuery.length > 0 ? searchQuery : undefined,
		sort: sortBy,
		unowned: unowned ? 'true' : undefined
	})

	// Unified query for any user's collection (privacy enforced server-side)
	const collectionQuery = createInfiniteQuery(() => {
		const userId = data.user.id
		const filters = queryFilters
		return collectionQueries.characters(userId, filters)
	})

	// State-gated infinite scroll (inspired by svelte-infinite)
	// Encapsulates intersection observer, state machine, and all reactive effects
	const loader = useInfiniteLoader(
		() => collectionQuery,
		() => sentinelEl
	)

	// Flatten all characters from pages
	const allCharacters = $derived.by((): CollectionCharacter[] => {
		if (!collectionQuery.data?.pages) {
			return []
		}
		return collectionQuery.data.pages.flatMap((page) => page.results ?? [])
	})

	// Provide loaded IDs to layout for "Select all"
	$effect(() => {
		const ids = allCharacters.map((c) => c.id)
		loadedIdsContext?.setIds(ids)
	})

	// Reset loader state when filters change
	$effect(() => {
		void queryFilters
		loader.reset()
	})

	// Cleanup on destroy
	onDestroy(() => loader.destroy())

	const isLoading = $derived(collectionQuery.isLoading)
	const isEmpty = $derived(!isLoading && allCharacters.length === 0)

	// Current view mode from store
	const currentViewMode = $derived(viewMode.collectionView)

	function handleFiltersChange(filters: CollectionFilterState) {
		elementFilters = filters.element
		rarityFilters = filters.rarity
		seriesFilters = filters.series as string[]
		raceFilters = filters.race
		proficiencyFilters = filters.proficiency
		genderFilters = filters.gender
		perpetuityFilters = filters.perpetuity
	}

	// Persist filter state — owners only (don't pollute viewer's saved state on others' pages)
	$effect(() => {
		const filters = {
			element: elementFilters,
			rarity: rarityFilters,
			series: seriesFilters,
			race: raceFilters,
			proficiency: proficiencyFilters,
			gender: genderFilters,
			perpetuity: perpetuityFilters
		}
		if (!data.isOwner) return
		untrack(() => collectionFilters.setCharacters(filters))
	})

	// Collection update mutation for inline editing
	const updateMutation = useUpdateCollectionCharacter()

	// Derived state for context menu
	const canAccessDb = $derived(canAccessDatabase($page.data.account?.role))
	const isTeamsPaneOpen = $derived(collectionTeamsPane.isOpen)

	function openCharacterDetails(character: CollectionCharacter) {
		const characterName = localizedName(character.character?.name)

		sidebar.openWithComponent(characterName, CollectionCharacterPane, {
			character,
			isOwner: data.isOwner,
			onClose: () => sidebar.close()
		})
	}

	function openCharacterEdit(character: CollectionCharacter) {
		const characterName = localizedName(character.character?.name)

		sidebar.openWithComponent(characterName, CollectionCharacterPane, {
			character,
			isOwner: data.isOwner,
			initialEdit: true,
			onClose: () => sidebar.close()
		})
	}

	function viewTeamsWithCharacter(character: CollectionCharacter) {
		if (!character.character) return
		collectionTeamsPane.openTeamsPaneForEntity(character.character, 'character')
	}

	function addCharacterToTeamsView(character: CollectionCharacter) {
		if (!character.character) return
		collectionTeamsPane.addEntityToTeamsView(character.character, 'character')
	}

	function viewCharacterInDatabase(character: CollectionCharacter) {
		const charData = character.character
		if (!charData) return
		goto(getDatabaseUrl('character', charData.granblueId, charData.styleSwap))
	}
</script>

<div class="collection-page">
	<!-- Action bar -->
	<div class="action-bar">
		<CollectionFilters
			bind:elementFilters
			bind:rarityFilters
			bind:seriesFilters
			bind:raceFilters
			bind:proficiencyFilters
			bind:genderFilters
			bind:perpetuityFilters
			bind:searchQuery
			bind:sortBy={
				() => sortBy, (sort: CollectionSortKey) => collectionFilters.setItemSort(data.isOwner, sort)
			}
			bind:unowned
			onFiltersChange={handleFiltersChange}
			showFilters={{
				element: true,
				rarity: true,
				season: false,
				series: true,
				race: true,
				proficiency: true,
				gender: true,
				perpetuity: !unowned
			}}
			showUnowned
			element={userElement}
		/>
	</div>

	<!-- Collection grid -->
	<div class="grid-area">
		{#if isLoading}
			<div class="loading-state">
				<Icon name="loader-2" size={32} />
				<p>{m.collection_loading()}</p>
			</div>
		{:else if isEmpty}
			<div class="empty-state">
				{#if unowned}
					<Icon name="check-circle" size={48} />
					<h3>
						{data.isOwner ? m.collection_empty_unowned() : m.collection_empty_unowned_other()}
					</h3>
					<p>
						{data.isOwner
							? m.collection_empty_unowned_hint()
							: m.collection_empty_unowned_other_hint()}
					</p>
				{:else if data.isOwner}
					<Icon name="users" size={48} />
					<h3>{m.collection_empty_characters()}</h3>
					<p>{m.collection_empty_characters_hint()}</p>
				{:else}
					<Icon name="lock" size={48} />
					<p>{m.collection_empty_private()}</p>
				{/if}
			</div>
		{:else if currentViewMode === 'grid'}
			<div class="character-grid">
				{#each allCharacters as character, i (i)}
					{#if unowned}
						<CollectionCharacterCard {character} unowned={true} />
					{:else}
						<CollectionContextMenu
							itemType="character"
							onView={() => openCharacterDetails(character)}
							onEdit={() => openCharacterEdit(character)}
							canEdit={data.isOwner}
							{isTeamsPaneOpen}
							onViewTeams={() => viewTeamsWithCharacter(character)}
							onAddToTeamsView={() => addCharacterToTeamsView(character)}
							{canAccessDb}
							onViewInDatabase={() => viewCharacterInDatabase(character)}
						>
							<SelectableCollectionCard
								id={character.id}
								onClick={() => openCharacterDetails(character)}
							>
								<CollectionCharacterCard
									{character}
									editable={data.isOwner}
									onUncapChange={async (level) => {
										const input: Record<string, number> = { uncapLevel: level }
										if (level < 6 && character.transcendenceStep > 0) input.transcendenceStep = 0
										const updated = await updateMutation.mutateAsync({ id: character.id, input })
										if (sidebar.paneStack.currentPane?.props?.character?.id === character.id) {
											sidebar.paneStack.updateCurrentProps({ character: updated })
										}
									}}
									onTranscendenceChange={async (stage) => {
										const input: Record<string, number> = { transcendenceStep: stage }
										if (stage > 0) input.uncapLevel = 6
										const updated = await updateMutation.mutateAsync({ id: character.id, input })
										if (sidebar.paneStack.currentPane?.props?.character?.id === character.id) {
											sidebar.paneStack.updateCurrentProps({ character: updated })
										}
									}}
								/>
							</SelectableCollectionCard>
						</CollectionContextMenu>
					{/if}
				{/each}
			</div>
		{:else}
			<div class="character-list">
				{#each allCharacters as character, i (i)}
					{#if unowned}
						<CollectionCharacterRow {character} />
					{:else}
						<CollectionContextMenu
							itemType="character"
							onView={() => openCharacterDetails(character)}
							onEdit={() => openCharacterEdit(character)}
							canEdit={data.isOwner}
							{isTeamsPaneOpen}
							onViewTeams={() => viewTeamsWithCharacter(character)}
							onAddToTeamsView={() => addCharacterToTeamsView(character)}
							{canAccessDb}
							onViewInDatabase={() => viewCharacterInDatabase(character)}
						>
							<SelectableCollectionRow
								id={character.id}
								onClick={() => openCharacterDetails(character)}
							>
								<CollectionCharacterRow
									{character}
									editable={data.isOwner}
									onUncapChange={async (level) => {
										const input: Record<string, number> = { uncapLevel: level }
										if (level < 6 && character.transcendenceStep > 0) input.transcendenceStep = 0
										const updated = await updateMutation.mutateAsync({ id: character.id, input })
										if (sidebar.paneStack.currentPane?.props?.character?.id === character.id) {
											sidebar.paneStack.updateCurrentProps({ character: updated })
										}
									}}
									onTranscendenceChange={async (stage) => {
										const input: Record<string, number> = { transcendenceStep: stage }
										if (stage > 0) input.uncapLevel = 6
										const updated = await updateMutation.mutateAsync({ id: character.id, input })
										if (sidebar.paneStack.currentPane?.props?.character?.id === character.id) {
											sidebar.paneStack.updateCurrentProps({ character: updated })
										}
									}}
								/>
							</SelectableCollectionRow>
						</CollectionContextMenu>
					{/if}
				{/each}
			</div>
		{/if}

		{#if !isLoading && !isEmpty}
			<!-- Sentinel always in DOM to avoid Svelte block tracking issues during rapid updates -->
			<div
				class="load-more-sentinel"
				bind:this={sentinelEl}
				class:hidden={!collectionQuery.hasNextPage}
			></div>

			{#if collectionQuery.isFetchingNextPage}
				<div class="loading-more">
					<Icon name="loader-2" size={20} />
					<span>{m.loading_more()}</span>
				</div>
			{/if}
		{/if}
	</div>
</div>

<style lang="scss">
	@use '$src/themes/spacing' as *;
	@use '$src/themes/colors' as *;
	@use '$src/themes/typography' as *;

	.collection-page {
		display: flex;
		flex-direction: column;
		gap: $unit-2x;
	}

	.action-bar {
		display: flex;
		justify-content: space-between;
		align-items: flex-start;
		gap: $unit-2x;
		flex-wrap: wrap;
	}

	.grid-area {
		min-height: 400px;
	}

	.character-grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(144px, 1fr));
		gap: $unit-4x $unit-2x;

		@media (max-width: 600px) {
			grid-template-columns: repeat(3, 1fr);
			gap: $unit-2x $unit;
		}
	}

	.character-list {
		display: flex;
		flex-direction: column;
		gap: $unit;
	}

	.loading-state,
	.empty-state {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		min-height: 300px;
		color: var(--text-secondary, #666);
		gap: $unit;

		:global(svg) {
			color: var(--icon-secondary, #999);
		}

		p {
			margin: 0;
		}
	}

	.empty-state h3 {
		margin: 0;
		color: var(--text-primary, #333);
	}

	.loading-state :global(svg) {
		animation: spin 1s linear infinite;
	}

	.load-more-sentinel {
		height: 1px;
		margin-top: $unit;

		&.hidden {
			display: none;
		}
	}

	.loading-more {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: $unit;
		padding: $unit-2x;
		color: var(--text-secondary, #666);

		:global(svg) {
			animation: spin 1s linear infinite;
		}
	}

	@keyframes spin {
		from {
			transform: rotate(0deg);
		}
		to {
			transform: rotate(360deg);
		}
	}
</style>
