<script lang="ts">
	// The extension versions the user connected from in the last 30 days, most
	// recent first, so an outdated copy on another computer shows. Draws its
	// own container so a user without the extension has no empty box.
	import { m } from '$lib/paraglide/messages'
	import DetailsContainer from '$lib/components/ui/DetailsContainer.svelte'
	import type { UserRecord } from '$lib/features/database/users/record'
	import { formatDateTime } from '$lib/utils/date'

	let { record }: { record: UserRecord } = $props()

	const versions = $derived(record.extensionVersions ?? [])

	const INSTALL_LABELS = {
		store: m.db_users_extension_store,
		manual: m.db_users_extension_manual,
		unknown: m.db_users_extension_unknown
	}
</script>

{#if versions.length}
	<DetailsContainer title={m.db_users_section_extension()}>
		<ol class="versions">
			{#each versions as row (row.id)}
				<li class="version">
					<span>{row.version} · {INSTALL_LABELS[row.installType]()}</span>
					<span class="when">
						{m.db_users_extension_seen({
							first: formatDateTime(row.firstSeenAt),
							last: formatDateTime(row.lastSeenAt)
						})}
					</span>
				</li>
			{/each}
		</ol>
	</DetailsContainer>
{/if}

<style lang="scss">
	@use '$src/themes/layout' as layout;
	@use '$src/themes/spacing' as spacing;
	@use '$src/themes/typography' as typography;

	.versions {
		display: flex;
		flex-direction: column;
		gap: spacing.$unit;
		width: 100%;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.version {
		display: flex;
		// The dates drop below when they do not fit beside the version
		flex-wrap: wrap;
		justify-content: space-between;
		align-items: center;
		gap: spacing.$unit-half spacing.$unit-2x;
		padding: spacing.$unit spacing.$unit-2x;
		background: var(--table-header-bg);
		border: 1px solid var(--table-border);
		border-radius: layout.$item-corner;
	}

	.when {
		color: var(--text-secondary);
		font-size: typography.$font-small;
	}
</style>
