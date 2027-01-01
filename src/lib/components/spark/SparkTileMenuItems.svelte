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
		/** Names the move to the other column (new characters or gold moons), if there is one */
		moveLabel?: string | undefined
		canMove?: boolean
		onMove?: () => void
	}

	let {
		variant,
		sparked,
		canMark,
		onToggleSparked,
		onDuplicate,
		onRemove,
		moveLabel,
		canMove = true,
		onMove
	}: Props = $props()

	const Item = $derived(variant === 'context' ? ContextMenu.Item : DropdownMenu.Item)
	const Separator = $derived(variant === 'context' ? ContextMenu.Separator : DropdownMenu.Separator)
	const itemClass = $derived(variant === 'context' ? 'context-menu-item' : 'dropdown-menu-item')
	const separatorClass = $derived(
		variant === 'context' ? 'context-menu-separator' : 'dropdown-menu-separator'
	)
</script>

{#if moveLabel && onMove}
	<!-- Moves without dragging, which touch screens don't have -->
	<Item class={itemClass} disabled={!canMove} onSelect={onMove}>
		{moveLabel}
	</Item>
{/if}
<Item class={itemClass} disabled={!sparked && !canMark} onSelect={onToggleSparked}>
	{sparked ? m.spark_unmark_sparked() : m.spark_mark_sparked()}
</Item>
<Separator class={separatorClass} />
<Item class={itemClass} onSelect={onDuplicate}>
	{m.spark_duplicate()}
</Item>
<Separator class={separatorClass} />
<Item class="{itemClass} danger" onSelect={onRemove}>
	{m.spark_remove()}
</Item>
