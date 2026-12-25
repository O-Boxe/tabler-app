<script lang="ts">
	import * as Drawer from '#lib/components/ui/drawer/index.js';
	import { Button, buttonVariants } from '#lib/components/ui/button/index.js';
	import * as Field from '#lib/components/ui/field/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import Checkbox from '../../../components/ui/checkbox/checkbox.svelte';
	import Label from '../../../components/ui/label/label.svelte';
	import type { CustomFieldType, CustomTableField } from '../custom-table-field-type';

	export type CustomFieldValue = {
		field_type: string;
		name: string;
		normalized_name: string;
		is_unique: boolean;
		is_required: boolean;
		props: unknown;
	};

	let {
		fieldType,
		open = $bindable(false),
		field = null,
		fields = [],
		onChange
	}: {
		fieldType: CustomFieldType<any, any>;
		open?: boolean;
		field?: CustomTableField | null;
		fields?: CustomTableField[];
		onChange?: (value: CustomFieldValue) => void;
	} = $props();

	$effect(() => {
		if (field === null) {
			name = '';
			is_unique = false;
			is_required = false;
			fieldProps = fieldType.defaultConfig();
			return;
		}

		name = field.name;
		is_unique = field.is_unique ?? false;
		is_required = field.is_required ?? false;
		fieldProps = field.props ?? fieldType.defaultConfig();
	});

	let name = $state('');
	let normalized_name = $derived.by(() => {
		return name
			.normalize('NFD')
			.replace(/[\u0300-\u036f]/g, '')
			.toLowerCase()
			.trim()
			.replace(/[^a-z0-9]+/g, '_')
			.replace(/^_|_$/g, '');
	});
	let is_unique = $state(false);
	let is_required = $state(false);
	let fieldProps: unknown = $state({});
	const tableFields = $derived(fields.filter((candidate) => candidate.uuid !== field?.uuid));

	function handleConfirm() {
		onChange?.({
			field_type: fieldType.type,
			name,
			normalized_name,
			is_unique,
			is_required,
			props: fieldProps
		});
		open = false;
	}
</script>

<Drawer.Root bind:open direction="right">
	<Drawer.Content>
		<Drawer.Header>
			<Drawer.Title>{field === null ? 'Créer un nouveau champ' : 'Modifier le champ'}</Drawer.Title>
			<Drawer.Description>{fieldType.label}</Drawer.Description>
		</Drawer.Header>
		<div class="flex-1 overflow-y-auto p-4">
			<form onsubmit={(event) => event.preventDefault()}>
				<Field.FieldGroup>
					<Field.Field>
						<Field.FieldLabel for="name">Nom</Field.FieldLabel>
						<Input
							bind:value={name}
							id="name"
							placeholder="Mon champ"
							required
						/>
					</Field.Field>
					<Field.Field>
						<Field.FieldLabel for="normalized_name">Nom normalisé</Field.FieldLabel>
						<Input
							bind:value={normalized_name}
							id="normalized_name"
							placeholder="mon_champ"
							required
						/>
					</Field.Field>
					<Field.Field orientation="horizontal">
						<Checkbox id="is_required" name="is_required" bind:checked={is_required} />
						<Label for="is_required">Est obligatoire</Label>
					</Field.Field>
					<Field.Field orientation="horizontal">
						<Checkbox id="is_unique" name="is_unique" bind:checked={is_unique} />
						<Field.Content>
							<Field.Label for="is_unique">Est unique</Field.Label>
							<Field.Description>Deux entrées ne peuvent pas avoir la même valeur.</Field.Description>
						</Field.Content>
						<Label for="is_unique"></Label>
					</Field.Field>
					{#if fieldType.ConfigComponent}
						<svelte:component
							this={fieldType.ConfigComponent}
							config={fieldProps}
							fields={tableFields}
							onChange={(newConfig: unknown) => {
								fieldProps = { ...newConfig as object };
							}}
						/>
					{/if}
				</Field.FieldGroup>
			</form>
		</div>
		<Drawer.Footer>
			<Button onclick={handleConfirm} class="h-[34px]">
				{field === null ? 'Confirmer' : 'Enregistrer'}
			</Button>
			<Drawer.Close class={buttonVariants({ variant: 'outline' })}>Annuler</Drawer.Close>
		</Drawer.Footer>
	</Drawer.Content>
</Drawer.Root>
