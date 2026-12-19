<script>
	import { customTables } from '#lib/registry/custom-tables/custom-tables-registry.ts';
	import * as Select from '#lib/components/ui/select/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { customTableFields } from '../custom-table-fields-registry';
    import * as Empty from "#lib/components/ui/empty/index.js";

	let { table_uuid, types = '*', required_field = null, unique_field = null, field_uuid = $bindable(null) } = $props();

	const custom_table = $derived(customTables.get(table_uuid));

	const fields = $derived(
		custom_table.custom_fields.map((el) => ({
			value: el.uuid,
			label: el.name,
			type: el.field_type,
			is_required: el.is_required,
			is_unique: el.is_unique
		}))
	);

	const allowed_fields = $derived(fields.filter((field) => field_is_allowed(field)).map(el=>({value:el.value,label:el.label})));

	function field_is_allowed(field) {
		let type_match = types === '*' || types.includes(field.type);

		let require_match = true;
		if (required_field !== null) {
			require_match = field.is_required === required_field;
		}

		let unique_match = true;
		if (unique_field !== null) {
			unique_match = field.is_unique === unique_field;
		}

		return type_match && require_match && unique_match;
	}
</script>

<Select.Root type="single" bind:value={field_uuid} items={allowed_fields}>
	<Select.Trigger>
		<Select.Value placeholder="Choisissé un champ" />
	</Select.Trigger>
	<Select.Content class="p-1">
		<Select.Group>
			<Select.Label>Champs</Select.Label>
			{#if allowed_fields.length === 0}
				<Empty.Root class="bg-muted/30 p-2">
					<Empty.Header>
						<Empty.Title>Aucun champs</Empty.Title>
						<Empty.Description class="max-w-xs text-pretty">
							Aucun champs n'est compatible !
                            {#if required_field || unique_field}
                                Vous devez avoir au moins un champ {required_field ? "obligatoire" : ""} {unique_field ? (required_field ? "et " : "") + "unique" : ""}
                            {/if}
						</Empty.Description>
					</Empty.Header>
				</Empty.Root>
			{:else}
				{#each allowed_fields as field}
					<Select.Item value={field.value} label={field.label}>
						{field.label}
					</Select.Item>
				{/each}
			{/if}
		</Select.Group>
	</Select.Content>
</Select.Root>
