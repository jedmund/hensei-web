<script lang="ts">
	import { onMount } from 'svelte'
	import { replaceState } from '$app/navigation'
	import { page } from '$app/state'
	import { DropdownMenu as DropdownMenuBase } from 'bits-ui'
	import ContextMenuWrapper from '$lib/components/ui/menu/ContextMenuWrapper.svelte'
	import { toast } from 'svelte-sonner'
	import PageMeta from '$lib/components/PageMeta.svelte'
	import Button from '$lib/components/ui/Button.svelte'
	import Tooltip from '$lib/components/ui/Tooltip.svelte'
	import ConfirmDialog from '$lib/components/ui/ConfirmDialog.svelte'
	import DropdownMenu from '$lib/components/ui/DropdownMenu.svelte'
	import Input from '$lib/components/ui/Input.svelte'
	import Select from '$lib/components/ui/Select.svelte'
	import {
		COLLAB_POOL,
		collabsOn,
		poolOpenOn,
		poolTakesSeason,
		SPARK_POOLS,
		SPARK_SEASONS
	} from '$lib/features/spark/pools'
	import DatePicker from '$lib/components/ui/DatePicker.svelte'
	import {
		fromSavedSpark,
		isSparkDate,
		savedSparkAdapter,
		todaySparkDate
	} from '$lib/api/adapters/savedSpark.adapter'
	import SparkHistory from '$lib/components/spark/SparkHistory.svelte'
	import SparkResultDialog from '$lib/components/spark/SparkResultDialog.svelte'
	import type { SavedSpark } from '$lib/types/api/savedSpark'
	import SparkBoard, { type SparkBoardTile } from '$lib/components/spark/SparkBoard.svelte'
	import SparkPickerPane from '$lib/components/spark/SparkPickerPane.svelte'
	import SparkTileMenuItems from '$lib/components/spark/SparkTileMenuItems.svelte'
	import { setDragDropContext } from '$lib/composables/drag-drop.svelte'
	import { createSparkDrag } from '$lib/features/spark/drag'
	import { collectionAdapter } from '$lib/api/adapters/collection.adapter'
	import { useAddCharactersToCollection } from '$lib/api/mutations/collection.mutations'
	import { sparkImageHeight, SPARK_IMAGE_WIDTH } from '$lib/components/spark/SparkImage.svelte'
	import { readJson } from '$lib/features/gacha/api'
	import { fetchRateUps } from '$lib/features/spark/rateUps'
	import { fetchPoolOn } from '$lib/features/spark/poolOn'
	import { byLastDrawn, sparkToResume } from '$lib/features/spark/history'
	import { SPARK_COLUMN_HEADINGS } from '$lib/features/spark/labels'
	import {
		addItem,
		duplicateItem,
		insertItem,
		MAX_DRAWS,
		moveItem,
		newCollectionCharacters,
		readSpark,
		removeItem,
		resolveSpark,
		SPARK_COLUMNS,
		sparkItemCount,
		toggleSparked,
		canMarkSparked,
		writeSpark,
		type Spark,
		type SparkColumn,
		type SparkMark
	} from '$lib/features/spark/spark'
	import { m } from '$lib/paraglide/messages'
	import { getLocale } from '$lib/paraglide/runtime'
	import { gachaItemName, gachaItemThumbnail, newestGachaItemsFirst } from '$lib/utils/gacha'
	import { copySparkImage, copySparkLink, saveSparkImage } from '$lib/features/spark/share'
	import { sidebar } from '$lib/stores/sidebar.svelte'
	import { MOBILE_QUERY, touchQuery } from '$lib/utils/viewport.svelte'
	import type { CatalogueItem } from '$lib/types/gacha'

	let { data } = $props()

	// A spark without a date is dated today
	const initial = (() => {
		const read = readSpark(page.url.searchParams)
		return read.date ? read : { ...read, date: todaySparkDate() }
	})()
	let spark = $state<Spark>(initial)
	// Whether the pool and season are the player's: picked, or brought by a
	// link or a saved spark. Until then, the date's banner fills them in.
	const initialKindChosen = initial.pool !== null || initial.season !== null
	let kindChosen = $state(initialKindChosen)
	let items = $state<CatalogueItem[]>([])
	let loading = $state(true)
	let failure = $state('')
	let mounted = $state(false)
	// The tile whose menu is open, as `column:index`
	let openTile = $state<string | null>(null)
	// The pool and season the spark was on (part of the spark); the picker shows
	// only what they offer
	// Classic pools appear from the day they opened
	const poolOptions = $derived([
		{ value: '', label: m.spark_pool_all() },
		...SPARK_POOLS.filter((entry) => poolOpenOn(entry.value, spark.date)).map((entry) => ({
			value: entry.value,
			label: entry.label()
		}))
	])
	const seasonOptions = [
		{ value: '', label: m.spark_season_none() },
		...SPARK_SEASONS.map((entry) => ({ value: entry.value, label: entry.label() }))
	]
	const seasonAvailable = $derived(poolTakesSeason(spark.pool))
	// The Collab pool runs one collab at a time; the ones that had begun by
	// the spark's date take the season's place
	const collabPool = $derived(spark.pool === COLLAB_POOL)
	const collabOptions = $derived([
		...collabsOn(items, spark.date).map((collab) => ({
			value: collab.id,
			label:
				(getLocale() === 'ja'
					? collab.name.ja || collab.name.en
					: collab.name.en || collab.name.ja) ?? ''
		}))
	])

	function setPool(value: string) {
		kindChosen = true
		const pool = value || null
		// Classic and Collab pools have no seasons, and only Collab has collabs
		spark = {
			...spark,
			pool,
			season: poolTakesSeason(pool) ? spark.season : null,
			collab: pool === COLLAB_POOL ? spark.collab : null
		}
	}

	// A date before the chosen Classic pool opened clears the pool, and one
	// before the chosen collab began clears the collab
	function setDate(value: string | null | undefined) {
		const date = value ?? null
		const pool = poolOpenOn(spark.pool, date) ? spark.pool : null
		const collab =
			pool === COLLAB_POOL && collabsOn(items, date).some((entry) => entry.id === spark.collab)
				? spark.collab
				: null
		spark = { ...spark, date, pool, collab }
	}

	function setCollab(value: string) {
		spark = { ...spark, collab: value || null }
	}

	function setSeason(value: string) {
		kindChosen = true
		spark = { ...spark, season: value || null }
	}
	// The signed-in player's characters (granblue ids), so what they add goes
	// where the game would put it: characters they had become gold moons
	let owned = $state.raw<ReadonlySet<string>>(new Set())
	// The field's own text, so clearing it to type a new number doesn't snap back
	let drawsInput = $state<string | number>(initial.draws)
	const today = todaySparkDate()

	// Touch screens get no tooltips, which a tap can't show well
	const touch = touchQuery()

	// Where a tile's menu can move it: characters between new and gold moons;
	// summons stay put
	const OTHER_COLUMN: Record<SparkColumn, SparkColumn | undefined> = {
		characters: 'moons',
		moons: 'characters',
		summons: undefined
	}

	// Saved sparks, for signed-in players: the one being edited, the list
	// under the board, and the one open in the dialog
	const signedIn = !!page.data.account?.userId
	const userElement = $derived(
		(data?.currentUser?.element as 'wind' | 'fire' | 'water' | 'earth' | 'dark' | 'light') ??
			undefined
	)
	let savedId = $state<string | null>(null)
	// The saved spark as it was loaded or last saved, and its version: a save
	// sends the version, and a spark the extension added draws to since is a
	// conflict rather than overwritten
	let loadedSpark = $state<Spark | null>(null)
	let savedLockVersion = $state<number | undefined>(undefined)
	// Whether the spark being edited is one the extension is still building
	let editingInProgress = $state(false)
	let saving = $state(false)
	let confirmingClear = $state(false)
	// Pool and season fold away on phones until asked for; desktop
	// always shows them (the fold is CSS, so the server's markup fits both)
	let settingsOpen = $state(false)
	const addCharacters = useAddCharactersToCollection()
	let saved = $state<SavedSpark[]>([])
	let savedPage = $state(1)
	let savedPages = $state(1)
	let loadingSaved = $state(false)
	let savedFailed = $state(false)
	let viewing = $state<SavedSpark | null>(null)
	let viewingOpen = $state(false)
	// The rate-ups for the saved spark open in the dialog
	let viewingRateUps = $state<string[]>([])
	$effect(() => {
		if (!viewing) return
		const { date, pool } = fromSavedSpark(viewing).spark
		const controller = new AbortController()
		viewingRateUps = []
		void fetchRateUps(fetch, '/api', date, pool, controller.signal).then((ids) => {
			if (!controller.signal.aborted) viewingRateUps = ids
		})
		return () => controller.abort()
	})

	// One drag-and-drop context for the board and the picker pane
	const drag = createSparkDrag({
		onMove: (from, to) => (spark = moveItem(spark, from, to)),
		onInsert: (item, to) => insert(item, to),
		itemLabel: (item) => gachaItemName(item, getLocale())
	})
	setDragDropContext(drag)

	const byId = $derived(new Map(items.map((item) => [item.granblue_id, item])))
	// The rate-ups on the banner the spark was drawn on, for its date and pool
	let rateUps = $state<string[]>([])
	$effect(() => {
		const { date, pool } = spark
		const controller = new AbortController()
		void fetchRateUps(fetch, '/api', date, pool, controller.signal).then((ids) => {
			if (!controller.signal.aborted) rateUps = ids
		})
		return () => controller.abort()
	})

	const resolved = $derived({ ...resolveSpark(spark, byId).data, rateUps })

	// The date's banner fills in the pool and season until the player has
	// their own (GBF-330): a gala if one ran that day, and its season. Read
	// through a derived date so filling them in doesn't ask again.
	const sparkDate = $derived(spark.date)
	$effect(() => {
		const date = sparkDate
		if (kindChosen || !date) return
		const controller = new AbortController()
		void fetchPoolOn(fetch, '/api', date, controller.signal).then((kind) => {
			if (controller.signal.aborted || !kind || kindChosen || spark.date !== date) return
			const pool = poolOpenOn(kind.pool, date) ? kind.pool : null
			spark = {
				...spark,
				pool,
				season: poolTakesSeason(pool) ? kind.season : null,
				collab: null
			}
		})
		return () => controller.abort()
	})

	/** Rate-up thumbnails shown beside the date before the rest are counted */
	const RATE_UP_THUMBNAILS = 10
	// The rate-up items, newest first, characters before summons
	const rateUpItems = $derived(
		rateUps
			.flatMap((id) => byId.get(id) ?? [])
			.sort(newestGachaItemsFirst(getLocale()))
			.sort((a, b) => Number(a.drawable_type === 'Summon') - Number(b.drawable_type === 'Summon'))
	)
	const query = $derived(writeSpark(spark))
	const hasItems = $derived(sparkItemCount(spark) > 0)

	onMount(() => {
		mounted = true
		// The sidebar would cover the board on a phone; there, slots open it
		if (!window.matchMedia(MOBILE_QUERY).matches) openPicker()
		const userId = page.data.account?.userId
		// The extension links a spark it's building as ?saved=<id>
		const openId = page.url.searchParams.get('saved')
		if (userId) {
			void loadSaved(1).then(() => {
				if (!openId) resumeInProgress()
			})
		}
		if (userId && openId) {
			savedSparkAdapter
				.get(openId)
				.then(editSaved)
				.catch(() => toast.error(m.spark_open_failed()))
		}
		if (userId) {
			collectionAdapter
				.getCollectedCharacterGranblueIds(userId)
				.then((ids) => (owned = new Set(ids)))
				.catch(() => {
					// Adding still works; characters just start out as new
				})
		}
		const controller = new AbortController()
		fetch('/api/gacha/catalogue?mode=all', { signal: controller.signal })
			.then(readJson)
			.then((body: { items: CatalogueItem[] }) => {
				items = body.items
				// Drop ids from the link that aren't in the catalogue, so what's
				// kept is what the image shows
				spark = resolveSpark(spark, byId).spark
			})
			.catch((error: unknown) => {
				if (error instanceof DOMException && error.name === 'AbortError') return
				failure = error instanceof Error ? error.message : m.gacha_error()
			})
			.finally(() => (loading = false))
		return () => controller.abort()
	})

	// The spark lives in the URL, so the address is always a link to it
	$effect(() => {
		if (mounted) syncUrl(query)
	})

	function syncUrl(wanted: string) {
		const search = wanted ? `?${wanted}` : ''
		if (search === window.location.search) return
		try {
			replaceState(`${window.location.pathname}${search}`, page.state)
		} catch {
			// Right after hydration the router may not accept history updates yet
			setTimeout(() => syncUrl(query), 50)
		}
	}

	function add(item: CatalogueItem) {
		const character = item.recruits?.granblue_id
		const next = addItem(spark, item.granblue_id, !!character && owned.has(character))
		if (next === spark) {
			toast.error(m.spark_column_full())
			return
		}
		spark = next
		// On phones the pane is a sheet over the board; close it to show what
		// was added
		if (window.matchMedia(MOBILE_QUERY).matches) sidebar.close()
	}

	// The party editor's sidebar, with a pane of every character and summon
	function openPicker(initialTab: 'character' | 'summon' = 'character') {
		sidebar.openWithComponent(
			m.spark_picker_title(),
			SparkPickerPane,
			{
				items: () => items,
				loading: () => loading,
				onAdd: add,
				drag,
				initialTab,
				pool: () => ({
					pool: spark.pool,
					season: spark.season,
					date: spark.date,
					collab: spark.collab
				}),
				userElement: () => userElement
			},
			{ scrollable: false }
		)
	}

	function insert(item: CatalogueItem, to: SparkMark) {
		const next = insertItem(spark, item.granblue_id, to)
		if (next === spark) toast.error(m.spark_column_full())
		else spark = next
	}

	/** A saved spark with its items resolved, for its thumbnails and image */
	const resolveSaved = (row: SavedSpark) => resolveSpark(fromSavedSpark(row).spark, byId).data

	/** Saved sparks load 15 at a time as the list scrolls */
	const SAVED_PER_PAGE = 15

	async function loadSaved(pageNumber: number) {
		loadingSaved = true
		try {
			const response = await savedSparkAdapter.list({ page: pageNumber, perPage: SAVED_PER_PAGE })
			const known = new Set(saved.map((row) => row.id))
			saved = [...saved, ...response.results.filter((row) => !known.has(row.id))]
			savedPage = pageNumber
			savedPages = response.totalPages
		} catch {
			// The list is extra; the maker works without it. Stop loading pages,
			// so the scroll doesn't retry over and over.
			savedFailed = true
		} finally {
			loadingSaved = false
		}
	}

	/** Save the spark to the account: new the first time, then updates */
	async function saveSpark() {
		const sparkDate = spark.date
		if (!sparkDate || !isSparkDate(sparkDate)) {
			toast.error(m.spark_date_invalid())
			return
		}
		saving = true
		try {
			const row = savedId
				? await savedSparkAdapter.update(savedId, spark, sparkDate, {
						lockVersion: savedLockVersion
					})
				: await savedSparkAdapter.create(spark, sparkDate)
			savedId = row.id
			loadedSpark = spark
			savedLockVersion = row.lockVersion
			saved = [row, ...saved.filter((entry) => entry.id !== row.id)].sort(byLastDrawn)
			await addNewCharacters()
		} catch (error) {
			// Adapters throw plain AdapterError objects, so the status tells them
			// apart. The API names the fields it rejected; only the date is the
			// player's to fix.
			const { status, details } = (error ?? {}) as { status?: number; details?: unknown }
			const errors =
				status === 422
					? (details as { errors?: Record<string, string[]> } | undefined)?.errors
					: undefined
			if (status === 409 && savedId) await reloadChanged(savedId)
			else if (status === 401) toast.error(m.spark_sign_in_again())
			else toast.error(errors?.spark_date ? m.spark_date_invalid() : m.spark_save_failed())
		} finally {
			saving = false
		}
	}

	/**
	 * After a save, add the spark's new characters to the collection; a player
	 * owns each character once, so the API skips any already there
	 */
	async function addNewCharacters() {
		const ids = newCollectionCharacters(spark, byId, owned)
		if (ids.length === 0) {
			toast.success(m.spark_saved())
			return
		}
		try {
			const added = await addCharacters.mutateAsync(ids.map((characterId) => ({ characterId })))
			owned = new Set([...owned, ...added.map((entry) => entry.character.granblueId)])
			toast.success(
				added.length === 1
					? m.spark_saved_collection_one()
					: added.length > 1
						? m.spark_saved_collection({ count: added.length })
						: m.spark_saved()
			)
		} catch {
			toast.error(m.spark_collection_failed())
		}
	}

	/** Put a saved spark on the board, as it is now on the account */
	function loadRow(row: SavedSpark) {
		const loaded = fromSavedSpark(row)
		spark = loaded.spark
		drawsInput = loaded.spark.draws
		savedId = row.id
		loadedSpark = loaded.spark
		kindChosen = true
		savedLockVersion = row.lockVersion
		editingInProgress = row.inProgress ?? false
	}

	/** Open on the spark in progress, unless the player has started on something */
	function resumeInProgress() {
		const untouched =
			!savedId &&
			kindChosen === initialKindChosen &&
			spark.draws === initial.draws &&
			spark.date === initial.date &&
			SPARK_COLUMNS.every((column) => spark[column].join() === initial[column].join())
		const row = untouched ? sparkToResume(saved, initial) : undefined
		if (row) loadRow(row)
	}

	/** Load a saved spark into the maker to change it */
	function editSaved(row: SavedSpark) {
		loadRow(row)
		viewingOpen = false
		window.scrollTo({ top: 0, behavior: 'smooth' })
	}

	/** Keep a fetched row in the list, and in the dialog if it's open there */
	function replaceRow(row: SavedSpark) {
		saved = saved.map((entry) => (entry.id === row.id ? row : entry)).sort(byLastDrawn)
		if (viewing?.id === row.id) viewing = row
	}

	/**
	 * The extension added draws while this spark was open with changes: the
	 * save would have erased them, so the spark is loaded as it is now
	 */
	async function reloadChanged(id: string) {
		try {
			const row = await savedSparkAdapter.get(id)
			loadRow(row)
			replaceRow(row)
			toast.error(m.spark_changed_reloaded())
		} catch {
			toast.error(m.spark_save_failed())
		}
	}

	// The saved row being edited, as last fetched
	const editingRow = $derived(saved.find((row) => row.id === savedId))

	// Whether the board differs from the saved spark it was loaded from, read
	// as the catalogue resolves both so cleaning up a link isn't an edit
	const edited = $derived(
		!loadedSpark ||
			writeSpark(resolveSpark(spark, byId).spark) !==
				writeSpark(resolveSpark(loadedSpark, byId).spark)
	)

	// Sparks the extension is building update as the player draws: while the
	// tab is visible, the open spark and the list's in-progress rows are
	// fetched again every few seconds
	const LIVE_INTERVAL = 5000
	const liveIds = $derived(
		[
			...new Set([
				...saved.filter((row) => row.inProgress).map((row) => row.id),
				...(savedId && editingInProgress ? [savedId] : [])
			])
		].join(',')
	)
	$effect(() => {
		const ids = liveIds ? liveIds.split(',') : []
		if (ids.length === 0) return
		let stopped = false
		const refresh = async () => {
			if (document.visibilityState !== 'visible') return
			for (const id of ids) {
				const row = await savedSparkAdapter.get(id).catch(() => null)
				if (stopped || !row) continue
				replaceRow(row)
				if (row.id !== savedId) continue
				// New draws show on the board unless the player has changes of
				// their own; saving those reports the conflict and reloads
				if (row.lockVersion !== savedLockVersion && !edited) loadRow(row)
				else editingInProgress = row.inProgress ?? false
			}
		}
		const timer = setInterval(() => void refresh(), LIVE_INTERVAL)
		return () => {
			stopped = true
			clearInterval(timer)
		}
	})

	async function deleteSaved(row: SavedSpark) {
		try {
			await savedSparkAdapter.destroy(row.id)
			saved = saved.filter((entry) => entry.id !== row.id)
			if (savedId === row.id) {
				savedId = null
				editingInProgress = false
			}
			toast.success(m.spark_deleted())
		} catch {
			toast.error(m.spark_delete_failed())
			throw new Error('delete failed')
		}
	}

	/** Start over: an empty spark, dated today, not tied to a saved one */
	function clearSpark() {
		spark = {
			...spark,
			characters: [],
			moons: [],
			summons: [],
			sparked: [],
			date: todaySparkDate()
		}
		savedId = null
		loadedSpark = null
		savedLockVersion = undefined
		editingInProgress = false
		kindChosen = false
	}

	function setDraws(value: string | number) {
		const draws = Math.trunc(Number(value))
		// Marks past what the draws allow are kept but not shown, so typing a
		// new count doesn't lose them on the way
		if (Number.isFinite(draws) && draws > 0) spark = { ...spark, draws: Math.min(draws, MAX_DRAWS) }
	}
</script>

<PageMeta
	title={m.page_title_spark()}
	description={m.page_desc_spark()}
	image={data.ogImage ?? undefined}
	imageWidth={SPARK_IMAGE_WIDTH}
	imageHeight={sparkImageHeight(
		{
			characters: initial.characters.length,
			moons: initial.moons.length,
			summons: initial.summons.length
		},
		!!(initial.date || initial.pool)
	)}
/>

{#snippet tile({ column, index, item, sparked, art }: SparkBoardTile)}
	{@const key = `${column}:${index}`}
	{@const toggle = () => (spark = toggleSparked(spark, column, index))}
	{@const duplicate = () => {
		const next = duplicateItem(spark, column, index)
		if (next === spark) toast.error(m.spark_column_full())
		else spark = next
	}}
	{@const remove = () => (spark = removeItem(spark, column, index))}
	{@const other = OTHER_COLUMN[column]}
	{@const moveLabel =
		column === 'moons'
			? m.spark_mark_new()
			: other
				? m.spark_move_to({ column: SPARK_COLUMN_HEADINGS[other]() })
				: undefined}
	<!-- A character is only new once -->
	{@const canMove = column !== 'moons' || !spark.characters.includes(item.granblue_id)}
	{@const move = () => {
		if (!other) return
		const next = moveItem(spark, { column, index }, { column: other, index: spark[other].length })
		if (next === spark) toast.error(m.spark_column_full())
		else spark = next
	}}
	<ContextMenuWrapper>
		{#snippet trigger()}
			<DropdownMenu bind:open={() => openTile === key, (open) => (openTile = open ? key : null)}>
				{#snippet trigger({ props })}
					<!-- Opens on click, not on press, so pressing a tile can start a drag -->
					<button
						{...props}
						onpointerdown={() => {}}
						onclick={() => (openTile = key)}
						type="button"
						class="tile-button"
						aria-label={m.spark_item_actions({ name: gachaItemName(item, getLocale()) })}
					>
						{@render art()}
					</button>
				{/snippet}
				{#snippet menu()}
					<SparkTileMenuItems
						variant="dropdown"
						{sparked}
						canMark={canMarkSparked(spark)}
						onToggleSparked={toggle}
						onDuplicate={duplicate}
						onRemove={remove}
						{moveLabel}
						{canMove}
						onMove={move}
					/>
				{/snippet}
			</DropdownMenu>
		{/snippet}
		{#snippet menu()}
			<SparkTileMenuItems
				variant="context"
				{sparked}
				canMark={canMarkSparked(spark)}
				onToggleSparked={toggle}
				onDuplicate={duplicate}
				onRemove={remove}
				{moveLabel}
				{canMove}
				onMove={move}
			/>
		{/snippet}
	</ContextMenuWrapper>
{/snippet}

<!-- The spark's settings; the board places them -->
{#snippet fields()}
	<div class="configure">
		<!-- Draws, the date, and the rate-ups of the banner running that day -->
		<div class="date-row">
			<div class="draws">
				<Input
					contained
					label={m.spark_draws()}
					type="number"
					min="1"
					max={String(MAX_DRAWS)}
					bind:value={drawsInput}
					handleInput={() => setDraws(drawsInput)}
					fullWidth
				/>
			</div>
			<div class="date">
				<DatePicker
					label={m.spark_date()}
					bind:value={() => spark.date, setDate}
					maxValue={today}
					locale={getLocale()}
					contained
				/>
			</div>
			<div class="rate-ups">
				<span class="field-label">{m.spark_rate_ups()}</span>
				{#if rateUpItems.length > 0}
					<ul class="rate-up-items">
						{#each rateUpItems.slice(0, RATE_UP_THUMBNAILS) as item (item.identity)}
							<li>
								{#if touch.current}
									<img src={gachaItemThumbnail(item)} alt={gachaItemName(item, getLocale())} />
								{:else}
									<Tooltip content={gachaItemName(item, getLocale())}>
										<img src={gachaItemThumbnail(item)} alt={gachaItemName(item, getLocale())} />
									</Tooltip>
								{/if}
							</li>
						{/each}
						{#if rateUpItems.length > RATE_UP_THUMBNAILS}
							<li class="more">+{rateUpItems.length - RATE_UP_THUMBNAILS}</li>
						{/if}
					</ul>
				{:else}
					<span class="none">{m.spark_rate_ups_none()}</span>
				{/if}
			</div>
		</div>
		<!-- Phones only: folds the pool and season below -->
		<div class="settings-toggle">
			<Button
				variant="secondary"
				size="small"
				fullWidth
				rightIcon={settingsOpen ? 'chevron-up' : 'chevron-down'}
				aria-expanded={settingsOpen}
				aria-controls="spark-settings"
				type="button"
				onclick={() => (settingsOpen = !settingsOpen)}
			>
				{settingsOpen ? m.spark_hide_settings() : m.spark_show_settings()}
			</Button>
		</div>
		<div class="settings" class:folded={!settingsOpen} id="spark-settings">
			<div class="pool">
				<Select
					contained
					label={m.spark_pool()}
					options={poolOptions}
					value={spark.pool ?? ''}
					onValueChange={(value) => setPool(value ?? '')}
					fullWidth
				/>
			</div>
			<div class="season">
				{#if collabPool}
					<Select
						contained
						label={m.spark_collab()}
						options={collabOptions}
						placeholder={m.spark_collab_choose()}
						value={spark.collab ?? ''}
						onValueChange={(value) => setCollab(value ?? '')}
						fullWidth
					/>
				{:else}
					<Select
						contained
						label={m.spark_season()}
						options={seasonOptions}
						value={spark.season ?? ''}
						onValueChange={(value) => setSeason(value ?? '')}
						disabled={!seasonAvailable}
						fullWidth
					/>
				{/if}
			</div>
		</div>
	</div>
{/snippet}

<!-- Clearing, sharing and saving, along the bottom of the card -->
{#snippet actions()}
	<div class="configure">
		<div class="actions">
			<Button
				variant="destructive-ghost"
				size="small"
				disabled={!hasItems}
				onclick={() => (confirmingClear = true)}
			>
				{m.spark_clear()}
			</Button>
			<div class="buttons">
				<DropdownMenu align="end">
					{#snippet trigger({ props })}
						<Button
							{...props}
							variant="ghost"
							size="small"
							rightIcon="chevron-down-small"
							disabled={!hasItems}
						>
							{m.gacha_copy()}
						</Button>
					{/snippet}
					{#snippet menu()}
						<DropdownMenuBase.Item class="dropdown-menu-item" onSelect={() => copySparkLink(query)}>
							{m.spark_copy_link()}
						</DropdownMenuBase.Item>
						<DropdownMenuBase.Item
							class="dropdown-menu-item"
							onSelect={() => copySparkImage(query, userElement)}
						>
							{m.spark_copy_image()}
						</DropdownMenuBase.Item>
					{/snippet}
				</DropdownMenu>
				<Button
					variant={signedIn ? 'ghost' : 'primary'}
					size="small"
					disabled={!hasItems}
					onclick={() => saveSparkImage(query, userElement)}
				>
					{m.spark_save_image()}
				</Button>
				{#if signedIn}
					<Button variant="primary" size="small" disabled={!hasItems || saving} onclick={saveSpark}>
						{savedId ? m.spark_save_changes() : m.spark_save()}
					</Button>
				{/if}
			</div>
		</div>
		{#if failure}
			<p class="failure" role="alert">{failure}</p>
		{/if}
		<!-- A spark the extension is building: it updates as the player draws -->
		{#if savedId && editingInProgress}
			<p class="live-note">
				{[
					m.spark_in_progress_detail(),
					...(editingRow?.missingDraws
						? [m.spark_missing_draws({ count: editingRow.missingDraws })]
						: [])
				].join(' · ')}
			</p>
		{/if}
	</div>
{/snippet}

<div class="spark-page">
	<SparkBoard
		settings={fields}
		footer={actions}
		data={resolved}
		{tile}
		onSlotClick={(column) => openPicker(column === 'summons' ? 'summon' : 'character')}
	/>

	{#if saved.length > 0}
		<SparkHistory
			sparks={saved}
			resolve={resolveSaved}
			onOpen={(row) => {
				viewing = row
				viewingOpen = true
			}}
			hasMore={savedPage < savedPages && !savedFailed}
			loadingMore={loadingSaved}
			onLoadMore={() => loadSaved(savedPage + 1)}
		/>
	{/if}
</div>

<ConfirmDialog
	bind:open={confirmingClear}
	title={m.spark_clear_title()}
	message={m.spark_clear_message()}
	confirmLabel={m.spark_clear()}
	confirmVariant="destructive"
	onconfirm={() => {
		clearSpark()
		confirmingClear = false
	}}
/>

<SparkResultDialog
	bind:open={viewingOpen}
	title={m.spark_saved_title()}
	data={viewing ? { ...resolveSaved(viewing), rateUps: viewingRateUps } : null}
	onEdit={() => viewing && editSaved(viewing)}
	onDelete={() => (viewing ? deleteSaved(viewing) : Promise.resolve())}
	query={viewing ? writeSpark(fromSavedSpark(viewing).spark) : ''}
	{userElement}
/>

<style lang="scss">
	@use '$src/themes/spacing' as *;
	@use '$src/themes/colors' as *;
	@use '$src/themes/typography' as *;
	@use '$src/themes/layout' as *;

	.spark-page {
		max-width: var(--main-max-width);
		margin: 0 auto;
		display: flex;
		flex-direction: column;
		gap: $unit-2x;
	}

	.configure {
		display: flex;
		flex-direction: column;
		gap: $unit-2x;
	}

	// Draws, then the date at its own width, then the date's rate-ups; on
	// phones the rate-ups go below
	.date-row {
		display: grid;
		// Draws holds at most five digits and its stepper
		grid-template-columns: calc($unit * 12) auto minmax(0, 1fr);
		grid-template-areas: 'draws date rate-ups';
		align-items: start;
		gap: $unit-2x;

		@media (max-width: 640px) {
			grid-template-columns: calc($unit * 12) minmax(0, 1fr);
			grid-template-areas:
				'draws date'
				'rate-ups rate-ups';
		}

		.draws {
			grid-area: draws;
		}

		.date {
			grid-area: date;
		}

		.rate-ups {
			grid-area: rate-ups;
		}

		// As tall as the date picker
		.draws :global(input) {
			box-sizing: border-box;
			min-height: calc($unit * 5.5);
		}
	}

	// A row of its own under the rate-ups; only phones fold the settings
	.settings-toggle {
		display: none;

		@media (max-width: 640px) {
			display: block;
		}
	}

	.rate-ups {
		display: flex;
		flex-direction: column;
		gap: $unit-half;
		min-width: 0;
	}

	// As the date picker labels its field
	.field-label {
		color: var(--text-primary);
		font-size: $font-small;
		font-weight: $medium;
		margin-bottom: $unit-half;
	}

	// One row as tall as the date field
	.rate-up-items {
		display: flex;
		align-items: center;
		gap: $unit-half;
		min-height: calc($unit * 5.5);
		margin: 0;
		padding: 0;
		list-style: none;
		overflow: hidden;

		img {
			display: block;
			width: calc($unit * 5);
			height: calc($unit * 5);
			border-radius: $item-corner-small;
			object-fit: cover;
		}
	}

	// The count past the thumbnails, in a tile the size of one
	.more {
		display: flex;
		align-items: center;
		justify-content: center;
		flex: none;
		width: calc($unit * 5);
		height: calc($unit * 5);
		border-radius: $item-corner-small;
		background: var(--placeholder-bg);
		color: var(--text-secondary);
		font-size: $font-small;
		font-weight: $bold;
	}

	.none {
		display: flex;
		align-items: center;
		min-height: calc($unit * 5.5);
		color: var(--text-secondary);
		font-size: $font-small;
	}

	// Pool and season (or collab) in equal columns, labels lined up across the
	// top; stacked on phones
	.settings {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		align-items: start;
		gap: $unit-2x;

		@media (max-width: 640px) {
			grid-template-columns: minmax(0, 1fr);

			&.folded {
				display: none;
			}
		}

		// As tall as the date picker above them
		.pool :global([data-select-trigger]),
		.season :global([data-select-trigger]) {
			box-sizing: border-box;
			min-height: calc($unit * 5.5);
		}
	}

	.failure {
		margin: 0;
		color: $error;
		font-size: $font-small;
	}

	.live-note {
		margin: 0;
		color: var(--text-secondary);
		font-size: $font-small;
	}

	.actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: $unit;
	}

	// Clear on its own at the left; sharing and saving on the right
	.buttons {
		display: flex;
		align-items: center;
		gap: $unit;
		margin-left: auto;
	}

	.tile-button {
		all: unset;
		display: block;
		width: 100%;
		border-radius: $item-corner-small;
		cursor: pointer;

		&:focus-visible {
			outline: 3px solid var(--accent-blue);
			outline-offset: -3px;
		}
	}
</style>
