<script lang="ts">
	import * as Drawer from '#lib/components/ui/drawer/index.js';
	import { Button, buttonVariants } from '#lib/components/ui/button/index.js';
	import * as Field from '#lib/components/ui/field/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { post, put } from '../../../api';
	import Checkbox from '../../../components/ui/checkbox/checkbox.svelte';
	import Label from '../../../components/ui/label/label.svelte';
	import { registerCustomTables } from '#lib/registry/custom-tables/custom-tables-registry.ts';
	import type { CustomTableField } from '../custom-table-field-type';
	import DefaultValueConfig from './default-value-config.svelte';

	let {
		tableUuid = $bindable(null),
		fieldType = $bindable(null),
		open = $bindable(false),
		field = $bindable(null),
		fields = []
	} = $props();

	$effect(()=>{
		if (field === null) {
			return
		}

		name = field.name
		normalized_name = field.normalized_name
		is_unique = field.is_unique
		is_required = field.is_required
		fieldProps = field.props
	})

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
	let fieldProps: unknown = $derived(fieldType?.defaultConfig() ?? {});
	let loading = $state(false);
	let error = $state('');
	const tableFields = $derived(
		fields.filter((candidate: CustomTableField) => candidate.uuid !== field?.uuid)
	);

	async function handleConfirm() {
		loading = true;

		try {
			const requestObject = {
				field_type: fieldType.type,
				name,
				normalized_name,
				is_unique,
				is_required,
				props:fieldProps
			}

			if (field === null) {
				await post(`/custom-tables/${tableUuid}/fields`, requestObject);
			} else {
				await put(`/custom-fields/${field.uuid}`, requestObject);
			}
				
			await registerCustomTables()
			open = false;
		} catch (requestError) {
			error = requestError?.response?.data?.error ?? '';
		}

		loading = false;
	}
</script>

<Drawer.Root bind:open direction="right">
	<Drawer.Content>
		<Drawer.Header>
			<Drawer.Title>Crée votre nouveau champs</Drawer.Title>
			<Drawer.Description>{fieldType.label}</Drawer.Description>
		</Drawer.Header>
		<div class="flex-1 overflow-y-auto p-4">
			<form>
				<Field.FieldGroup>
					<Field.Field>
						<Field.FieldLabel for="name">Nom</Field.FieldLabel>
						<Input
							bind:value={name}
							id="name"
							placeholder="mon champs"
							required
							disabled={loading}
						/>
					</Field.Field>
					<Field.Field>
						<Field.FieldLabel for="normalized_name">Nom normalisé</Field.FieldLabel>
						<Input
							bind:value={normalized_name}
							id="normalized_name"
							placeholder="mon_champs"
							required
							disabled={loading}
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
							<Field.Description
								>Deux entrées ne peuvent pas avoir la même valeur.</Field.Description
							>
						</Field.Content>
						<Label for="is_unique"></Label>
					</Field.Field>
					{#if fieldType.ConfigComponent}
						<svelte:component
							this={fieldType.ConfigComponent}
							config={fieldProps}
							fields={tableFields}
							onChange={(newConfig: object) => {
								fieldProps = { ...newConfig };
							}}
						/>
					{/if}
					<DefaultValueConfig
						{fieldType}
						tableUuid={tableUuid}
						config={fieldProps as Record<string, unknown>}
						onChange={(newConfig) => (fieldProps = { ...newConfig })}
					/>
				</Field.FieldGroup>
			</form>
		</div>
		<Drawer.Footer>
			{#if error}
				<p class="text-sm text-destructive" role="alert">{error}</p>
			{/if}
			<Button onclick={handleConfirm} disabled={loading} class="h-[34px]">
				{loading ? (field === null ? 'Création...' : "Edition...") : (field === null ? 'Créer' : "Editer")}
			</Button>
			<Drawer.Close class={buttonVariants({ variant: 'outline' })}>Cancel</Drawer.Close>
		</Drawer.Footer>
	</Drawer.Content>
</Drawer.Root>
