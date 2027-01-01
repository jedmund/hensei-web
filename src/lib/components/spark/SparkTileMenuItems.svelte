<!-- SparkTileMenuItems - A spark tile's actions, for both its click menu and its right-click menu -->

<script lang="ts">
	import { ContextMenu, DropdownMenu } from 'bits-ui'
	import { m } from '$lib/paraglide/messages'

	interface Props {
		variant: 'context' | 'dropdown'
		sparked: boolean
		/** Whether the draws allow another sparked item (one per 300) */
		canMark: boolean
		onToggleSparked: () => void
		onDuplicate: () => void
		onRemove: () => void
		/** The other column it can go to (new characters or gold moons), if any */
		moveTo?: string | undefined
		onMove?: () => void
	}

	let { variant, sparked, canMark, onToggleSparked, onDuplicate, onRemove, moveTo, onMove }: Props =
		$props()

	const Item = $derived(variant === 'context' ? ContextMenu.Item : DropdownMenu.Item)
	const itemClass = $derived(variant === 'context' ? 'context-menu-item' : 'dropdown-menu-item')
</script>

<Item class={itemClass} disabled={!sparked && !canMark} onSelect={onToggleSparked}>
	{sparked ? m.spark_unmark_sparked() : m.spark_mark_sparked()}
</Item>
<Item class={itemClass} onSelect={onDuplicate}>
	{m.spark_duplicate()}
</Item>
{#if moveTo && onMove}
	<!-- Moves without dragging, which touch screens don't have -->
	<Item class={itemClass} onSelect={onMove}>
		{m.spark_move_to({ column: moveTo })}
	</Item>
{/if}
<Item class={itemClass} onSelect={onRemove}>
	{m.spark_remove()}
</Item>
