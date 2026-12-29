<script lang="ts">
	import { onMount } from 'svelte';
	import { GraphHub, Plus, Trash2 } from '@lucide/svelte';
	import { toast } from 'svelte-sonner';
	import { del, get, post, put } from '#lib/api.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import * as AlertDialog from '#lib/components/ui/alert-dialog/index.js';
	import * as Field from '#lib/components/ui/field/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import Checkbox from '#lib/components/ui/checkbox/checkbox.svelte';
	import Label from '#lib/components/ui/label/label.svelte';
	import ChooseFieldTypeDialog from '#lib/registry/custom-table-fields/components/choose-field-type-dialog.svelte';
	import { customTableFieldTypes } from '#lib/registry/custom-table-fields/custom-table-field-types-registry.ts';
	import { constants as constantsRegistry } from '#lib/registry/constants/constant-registry.ts';
	import type { CustomFieldType } from '#lib/registry/custom-table-fields/custom-table-field-type.ts';

	type ConstantGroup = { uuid: string; name: string; normalized_name?: string; slug?: string };
	type ConstantField = {
		uuid: string;
		name: string;
		normalized_name: string;
		field_type: string;
		group_uuid?: string | null;
		props?: Record<string, unknown> | null;
		is_required?: boolean;
		is_unique?: boolean;
		value?: unknown;
	};

	let groups = $state<ConstantGroup[]>([]);
	let constants = $state<ConstantField[]>([]);
	let selectedGroupId = $state<string | null>(null);
	let loading = $state(true);
	let groupDialogOpen = $state(false);
	let fieldTypeDialogOpen = $state(false);
	let fieldDialogOpen = $state(false);
	let saving = $state(false);
	let groupName = $state('');
	let fieldName = $state('');
	let isRequired = $state(false);
	let isUnique = $state(false);
	let fieldProps = $state<Record<string, unknown>>({});
	let selectedFieldType = $state<CustomFieldType | null>(null);
	let constantValues = $state<Record<string, unknown>>({});
	let savedConstantValues = $state<Record<string, unknown>>({});
	let savingValues = $state(false);
	let groupToDelete = $state<ConstantGroup | null>(null);
	let deleteGroupDialogOpen = $state(false);

	const normalizedGroupName = $derived(normalizeName(groupName));
	const slugGroupName = $derived(normalizeName(groupName, '-'));
	const normalizedFieldName = $derived(normalizeName(fieldName));
	const activeConstants = $derived(
		constants.filter((constant) => (constant.group_uuid ?? null) === selectedGroupId)
	);
	const activeGroupName = $derived(
		selectedGroupId ? groups.find((group) => group.uuid === selectedGroupId)?.name : 'Général'
	);
	const hasChanges = $derived(constants.some((constant) => isConstantDirty(constant)));

	function normalizeName(value: string, separator: string = '_') {
		return value
			.normalize('NFD')
			.replace(/[\u0300-\u036f]/g, '')
			.toLowerCase()
			.trim()
			.replace(/[^a-z0-9]+/g, separator)
			.replace(new RegExp(`^${separator}+|${separator}+$`, 'g'), '');
	}

	function errorMessage(error: any) {
		return (
			error?.response?.data?.error ?? error?.response?.data?.message ?? 'Une erreur est survenue.'
		);
	}

	async function loadConstants() {
		loading = true;
		try {
			const [loadedGroups, loadedConstants] = await Promise.all([
				get('/constant-groups'),
				get('/constants')
			]);
			groups = loadedGroups ?? [];
			constants = loadedConstants ?? [];
			constantsRegistry.clear();
			constantsRegistry.registerMany(constants);
			const initialValues = Object.fromEntries(
				constants.map((constant) => [constant.uuid, constant.value ?? null])
			);
			constantValues = initialValues;
			savedConstantValues = { ...initialValues };
		} catch (error) {
			toast.error('Erreur !', { description: errorMessage(error) });
		} finally {
			loading = false;
		}
	}

	onMount(loadConstants);

	async function createGroup() {
		if (!groupName.trim()) return;
		saving = true;
		try {
			const group = await post('/constant-groups', {
				name: groupName.trim(),
				normalized_name: normalizedGroupName,
				slug: slugGroupName
			});
			groups = [...groups, group];
			selectedGroupId = group.uuid;
			groupName = '';
			groupDialogOpen = false;
			toast.success('Groupe créé');
		} catch (error) {
			toast.error('Erreur !', { description: errorMessage(error) });
		} finally {
			saving = false;
		}
	}

	function requestDeleteGroup(group: ConstantGroup) {
		groupToDelete = group;
		deleteGroupDialogOpen = true;
	}

	async function deleteGroup() {
		if (!groupToDelete) return;
		const group = groupToDelete;
		deleteGroupDialogOpen = false;
		try {
			await del(`/constant-groups/${group.uuid}`);
			groups = groups.filter((item) => item.uuid !== group.uuid);
			const removedConstants = constants.filter((constant) => constant.group_uuid === group.uuid);
			for (const constant of removedConstants) constantsRegistry.unregister(constant.uuid);
			constants = constants.filter((constant) => constant.group_uuid !== group.uuid);
			if (selectedGroupId === group.uuid) selectedGroupId = null;
			toast.success('Groupe supprimé');
		} catch (error) {
			toast.error('Erreur !', { description: errorMessage(error) });
		} finally {
			groupToDelete = null;
		}
	}

	function openFieldTypeDialog() {
		selectedFieldType = null;
		fieldTypeDialogOpen = true;
	}

	function selectFieldType(fieldType: CustomFieldType) {
		selectedFieldType = fieldType;
		fieldName = '';
		isRequired = false;
		isUnique = false;
		fieldProps = fieldType.defaultConfig() ?? {};
		fieldDialogOpen = true;
	}

	async function createConstant() {
		if (!selectedFieldType || !fieldName.trim()) return;
		saving = true;
		try {
			const constant = await post('/constants', {
				name: fieldName.trim(),
				normalized_name: normalizedFieldName,
				group_uuid: selectedGroupId,
				field_type: selectedFieldType.type,
				is_required: isRequired,
				is_unique: isUnique,
				props: fieldProps
			});
			constants = [...constants, constant];
			constantsRegistry.register(constant);
			const initialValue = constant.value ?? null;
			constantValues = { ...constantValues, [constant.uuid]: initialValue };
			savedConstantValues = { ...savedConstantValues, [constant.uuid]: initialValue };
			fieldDialogOpen = false;
			toast.success('Constante créée');
		} catch (error) {
			toast.error('Erreur !', { description: errorMessage(error) });
		} finally {
			saving = false;
		}
	}

	async function deleteConstant(constant: ConstantField) {
		try {
			await del(`/constants/${constant.uuid}`);
			constants = constants.filter((item) => item.uuid !== constant.uuid);
			constantsRegistry.unregister(constant.uuid);
			toast.success('Constante supprimée');
		} catch (error) {
			toast.error('Erreur !', { description: errorMessage(error) });
		}
	}

	function getConstantValue(constant: ConstantField) {
		return Object.hasOwn(constantValues, constant.uuid)
			? constantValues[constant.uuid]
			: (constant.value ?? null);
	}

	function setConstantValue(constant: ConstantField, value: unknown) {
		constantValues = { ...constantValues, [constant.uuid]: value };
	}

	function isConstantDirty(constant: ConstantField) {
		return (
			JSON.stringify(getConstantValue(constant)) !==
			JSON.stringify(savedConstantValues[constant.uuid])
		);
	}

	async function saveAllValues() {
		const payload: Record<string, unknown> = {};
		const changedConstants = constants.filter((constant) => isConstantDirty(constant));

		for (const constant of changedConstants) {
			const value = getConstantValue(constant);
			const group = constant.group_uuid
				? groups.find((item) => item.uuid === constant.group_uuid)
				: undefined;

			if (group) {
				const groupKey = group.normalized_name ?? group.slug ?? group.uuid;
				const groupValues = (payload[groupKey] as Record<string, unknown> | undefined) ?? {};
				groupValues[constant.normalized_name] = value;
				payload[groupKey] = groupValues;
			} else {
				payload[constant.normalized_name] = value;
			}
		}

		if (changedConstants.length === 0) return;

		savingValues = true;
		try {
			await put('/constants/values', payload);
			const savedValues = Object.fromEntries(
				changedConstants.map((constant) => [constant.uuid, getConstantValue(constant)])
			);
			savedConstantValues = { ...savedConstantValues, ...savedValues };
			constants = constants.map((constant) => {
				const updated = Object.hasOwn(savedValues, constant.uuid)
					? { ...constant, value: savedValues[constant.uuid] }
					: constant;
				if (updated !== constant) constantsRegistry.update(constant.uuid, { value: updated.value });
				return updated;
			});
			toast.success('Valeurs enregistrées');
		} catch (error) {
			toast.error('Erreur !', { description: errorMessage(error) });
		} finally {
			savingValues = false;
		}
	}
</script>

<ChooseFieldTypeDialog
	bind:open={fieldTypeDialogOpen}
	allowedFieldTypes={[
		'text',
		'number',
		'decimal',
		'select',
		'multi_select',
		'date_time',
		'date',
		'boolean',
		'role'
	]}
	onSelectFieldType={selectFieldType}
/>

<Dialog.Root bind:open={groupDialogOpen}>
	<Dialog.Content class="sm:max-w-md">
		<Dialog.Header>
			<Dialog.Title>Nouveau groupe</Dialog.Title>
			<Dialog.Description>Créez un groupe pour organiser vos constantes.</Dialog.Description>
		</Dialog.Header>
		<Field.Field>
			<Field.Label for="constant-group-name">Nom du groupe</Field.Label>
			<Input id="constant-group-name" bind:value={groupName} placeholder="Entreprise" />
			<p class="text-xs text-muted-foreground">Identifiant : {normalizedGroupName || '...'}</p>
			<p class="text-xs text-muted-foreground">Slug : {slugGroupName || '...'}</p>
		</Field.Field>
		<Dialog.Footer>
			<Button variant="outline" onclick={() => (groupDialogOpen = false)}>Annuler</Button>
			<Button disabled={saving || !groupName.trim()} onclick={createGroup}>Créer</Button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>

<Dialog.Root bind:open={fieldDialogOpen}>
	<Dialog.Content class="max-h-[90vh] overflow-y-auto sm:max-w-xl">
		<Dialog.Header>
			<Dialog.Title>Nouvelle constante</Dialog.Title>
			<Dialog.Description>
				Configurez une constante dans le groupe « {activeGroupName} ».
			</Dialog.Description>
		</Dialog.Header>
		{#if selectedFieldType}
			<Field.FieldGroup>
				<Field.Field>
					<Field.Label for="constant-name">Nom</Field.Label>
					<Input id="constant-name" bind:value={fieldName} placeholder="nom_entreprise" />
					<p class="text-xs text-muted-foreground">Identifiant : {normalizedFieldName || '...'}</p>
				</Field.Field>
				<Field.Field orientation="horizontal">
					<Checkbox id="constant-required" bind:checked={isRequired} />
					<Label for="constant-required">Valeur obligatoire</Label>
				</Field.Field>
				<Field.Field orientation="horizontal">
					<Checkbox id="constant-unique" bind:checked={isUnique} />
					<Label for="constant-unique">Valeur unique</Label>
				</Field.Field>
				{#if selectedFieldType.ConfigComponent}
					<svelte:component
						this={selectedFieldType.ConfigComponent}
						config={fieldProps}
						fields={[]}
						onChange={(config: Record<string, unknown>) => (fieldProps = config)}
					/>
				{/if}
			</Field.FieldGroup>
		{/if}
		<Dialog.Footer>
			<Button variant="outline" onclick={() => (fieldDialogOpen = false)}>Annuler</Button>
			<Button disabled={saving || !fieldName.trim()} onclick={createConstant}>Créer</Button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>

<AlertDialog.Root bind:open={deleteGroupDialogOpen}>
	<AlertDialog.Content size="sm">
		<AlertDialog.Header>
			<AlertDialog.Media class="bg-destructive/10 text-destructive dark:bg-destructive/20">
				<Trash2 />
			</AlertDialog.Media>
			<AlertDialog.Title>Supprimer ce groupe ?</AlertDialog.Title>
			<AlertDialog.Description>
				Le groupe « {groupToDelete?.name ?? ''} » et ses constantes seront supprimés définitivement.
			</AlertDialog.Description>
		</AlertDialog.Header>
		<AlertDialog.Footer>
			<AlertDialog.Cancel variant="outline" disabled={saving}>Annuler</AlertDialog.Cancel>
			<AlertDialog.Action variant="destructive" disabled={saving} onclick={deleteGroup}>
				Supprimer
			</AlertDialog.Action>
		</AlertDialog.Footer>
	</AlertDialog.Content>
</AlertDialog.Root>

{#if loading}
	<div class="flex min-h-80 items-center justify-center text-sm text-muted-foreground">
		Chargement...
	</div>
{:else}
	<div class="flex w-full items-center justify-center p-3 pt-20 sm:pt-30">
		<div class="flex w-full max-w-3xl flex-col gap-6">
			<div class="flex items-start justify-between gap-4">
				<div>
					<div class="flex items-center gap-2">
						<GraphHub class="size-5 text-blue-500" />
						<h1 class="text-xl font-semibold">Constantes</h1>
					</div>
					<p class="mt-1 text-sm text-muted-foreground">
						Créez des valeurs partagées et réutilisables dans votre application.
					</p>
				</div>
				<div class="flex items-center gap-2">
					{#if hasChanges}
						<Button disabled={savingValues} onclick={saveAllValues}>
							{savingValues ? 'Enregistrement...' : 'Enregistrer'}
						</Button>
					{/if}
					<Button variant="outline" onclick={() => (groupDialogOpen = true)}><Plus /> Groupe</Button
					>
				</div>
			</div>

			<div class="overflow-x-auto border-b border-border">
				<div
					class="flex min-w-max items-center gap-1"
					role="tablist"
					aria-label="Groupes de constantes"
				>
					<button
						class="border-b-2 px-3 py-2 text-sm font-medium transition-colors {selectedGroupId ===
						null
							? 'border-primary text-foreground'
							: 'border-transparent text-muted-foreground hover:text-foreground'}"
						role="tab"
						aria-selected={selectedGroupId === null}
						onclick={() => (selectedGroupId = null)}>Général</button
					>
					{#each groups as group (group.uuid)}
						<div class="group flex items-center rounded-md">
							<button
								class="border-b-2 px-3 py-2 text-sm font-medium transition-colors {selectedGroupId ===
								group.uuid
									? 'border-primary text-foreground'
									: 'border-transparent text-muted-foreground hover:text-foreground'}"
								role="tab"
								aria-selected={selectedGroupId === group.uuid}
								onclick={() => (selectedGroupId = group.uuid)}>{group.name}</button
							>
							<Button
								variant="ghost"
								size="icon-xs"
								class="opacity-0 transition-opacity group-hover:opacity-100"
								aria-label={`Supprimer le groupe ${group.name}`}
								onclick={() => requestDeleteGroup(group)}
							>
								<Trash2 class="size-3.5 text-destructive" />
							</Button>
						</div>
					{/each}
				</div>
			</div>

			<Card.Root class="gap-4 p-4">
				<Card.Header class="flex w-full flex-row items-start justify-between p-0">
					<div>
						<Card.Title class="text-base">{activeGroupName}</Card.Title>
						<Card.Description>Les champs configurés dans ce groupe.</Card.Description>
					</div>
					<Button onclick={openFieldTypeDialog}><Plus /> Ajouter une constante</Button>
				</Card.Header>
				{#if activeConstants.length === 0}
					<div class="rounded-lg border border-dashed p-8 text-center">
						<p class="text-sm text-muted-foreground">Aucune constante dans ce groupe.</p>
						<Button class="mt-3" variant="outline" onclick={openFieldTypeDialog}
							>Créer la première</Button
						>
					</div>
				{:else}
					<div class="divide-y rounded-lg border">
						{#each activeConstants as constant (constant.uuid)}
							{@const fieldType = customTableFieldTypes.get(constant.field_type)}
							<div class="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center">
								<div class="min-w-0 flex-1">
									<p class="truncate font-medium">{constant.name}</p>
									<p class="text-xs text-muted-foreground">
										{constant.normalized_name} · {fieldType?.label ?? constant.field_type}
									</p>
								</div>
								<div class="flex min-w-0 flex-1 items-center gap-2">
									<div class="min-w-0 flex-1 overflow-clip rounded-md border border-input">
										{#if fieldType?.InputComponent}
											<svelte:component
												this={fieldType.InputComponent}
												config={constant.props ?? fieldType.defaultConfig()}
												value={getConstantValue(constant)}
												required={constant.is_required}
												onChange={(value: unknown) => setConstantValue(constant, value)}
											/>
										{:else}
											<Input
												value={String(getConstantValue(constant) ?? '')}
												oninput={(event) => setConstantValue(constant, event.currentTarget.value)}
												placeholder="Valeur"
												class="border-0 shadow-none focus-visible:ring-0"
											/>
										{/if}
									</div>
								</div>
								<Button
									variant="ghost"
									size="icon"
									aria-label="Supprimer"
									onclick={() => deleteConstant(constant)}
								>
									<Trash2 class="size-4 text-destructive" />
								</Button>
							</div>
						{/each}
					</div>
				{/if}
			</Card.Root>
		</div>
	</div>
{/if}
