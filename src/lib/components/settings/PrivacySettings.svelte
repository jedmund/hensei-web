<script lang="ts">
	import { m } from '$lib/paraglide/messages'
	import Select from '../ui/Select.svelte'
	import Switch from '../ui/switch/Switch.svelte'
	import SettingsRow from '../ui/SettingsRow.svelte'
	import type { ElementType } from '../ui/SettingsNav.svelte'

	interface Props {
		collectionPrivacy: number
		showCrewGamertag: boolean
		importWeapons: boolean
		/** The extension builds sparks from the player's draws */
		sparkCapture: boolean
		defaultImportVisibility: number
		isInCrew: boolean
		crewGamertag?: string
		element: ElementType
		onCollectionPrivacyChange: (value: number | undefined) => void
		onShowCrewGamertagChange: (value: boolean) => void
		onImportWeaponsChange: (value: boolean) => void
		onSparkCaptureChange: (value: boolean) => void
		onDefaultImportVisibilityChange: (value: number | undefined) => void
	}

	let {
		collectionPrivacy,
		showCrewGamertag,
		importWeapons,
		sparkCapture,
		defaultImportVisibility,
		isInCrew,
		crewGamertag,
		element,
		onCollectionPrivacyChange,
		onShowCrewGamertagChange,
		onImportWeaponsChange,
		onSparkCaptureChange,
		onDefaultImportVisibilityChange
	}: Props = $props()

	// Collection privacy options (1-based to avoid JavaScript falsy 0 issues)
	const collectionPrivacyOptions = [
		{
			value: 1,
			label: m.settings_privacy_everyone(),
			description: m.settings_privacy_everyone_desc()
		},
		{ value: 2, label: m.settings_privacy_crew(), description: m.settings_privacy_crew_desc() },
		{
			value: 3,
			label: m.settings_privacy_private(),
			description: m.settings_privacy_private_desc()
		}
	]

	// Default import visibility options (mirrors party visibility, not collection privacy)
	const importVisibilityOptions = [
		{ value: 1, label: m.visibility_public() },
		{ value: 2, label: m.visibility_unlisted() },
		{ value: 3, label: m.visibility_private() }
	]
</script>

<div class="section">
	<div class="form-fields">
		<!-- Show Crew Gamertag (only if in a crew with a gamertag) -->
		{#if isInCrew && crewGamertag}
			<SettingsRow
				title={m.settings_show_crew_tag()}
				subtitle={m.settings_show_crew_tag_subtitle({ gamertag: crewGamertag ?? '' })}
			>
				{#snippet control()}
					<Switch
						checked={showCrewGamertag}
						name="show-crew-gamertag"
						{element}
						onCheckedChange={onShowCrewGamertagChange}
					/>
				{/snippet}
			</SettingsRow>

			<hr class="separator" />
		{/if}

		<!-- Collection Privacy -->
		<SettingsRow
			title={m.settings_collection_visibility()}
			subtitle={m.settings_collection_visibility_subtitle()}
		>
			{#snippet control()}
				<Select
					value={collectionPrivacy}
					onValueChange={onCollectionPrivacyChange}
					options={collectionPrivacyOptions}
					placeholder={m.settings_collection_visibility_placeholder()}
					contained
					portal
				/>
			{/snippet}
		</SettingsRow>

		<hr class="separator" />

		<!-- Import Weapons -->
		<SettingsRow
			title={m.settings_import_weapons()}
			subtitle={m.settings_import_weapons_subtitle()}
		>
			{#snippet control()}
				<Switch
					checked={importWeapons}
					name="import-weapons"
					{element}
					onCheckedChange={onImportWeaponsChange}
				/>
			{/snippet}
		</SettingsRow>

		<!-- Spark capture: the extension sends draws to build sparks (GBF-329) -->
		<SettingsRow title={m.settings_spark_capture()} subtitle={m.settings_spark_capture_subtitle()}>
			{#snippet control()}
				<Switch
					checked={sparkCapture}
					name="spark-capture"
					{element}
					onCheckedChange={onSparkCaptureChange}
				/>
			{/snippet}
		</SettingsRow>

		<!-- Default Import Visibility -->
		<SettingsRow
			title={m.settings_default_import_visibility()}
			subtitle={m.settings_default_import_visibility_subtitle()}
		>
			{#snippet control()}
				<Select
					value={defaultImportVisibility}
					onValueChange={onDefaultImportVisibilityChange}
					options={importVisibilityOptions}
					contained
					portal
				/>
			{/snippet}
		</SettingsRow>
	</div>
</div>

<style lang="scss">
	@use '$src/themes/spacing' as spacing;

	.section {
		display: flex;
		flex-direction: column;
	}

	.form-fields {
		display: flex;
		flex-direction: column;
		gap: spacing.$unit-3x;
	}

	.separator {
		border: none;
		border-top: 1px solid var(--separator-bg);
		margin: 0;
	}
</style>
