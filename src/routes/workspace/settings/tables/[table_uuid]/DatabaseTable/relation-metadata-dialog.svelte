<script lang="ts">
	import { ChevronDown, CreditCard, Plus, RotateCcw, X } from '@lucide/svelte';
	import Button from '#lib/components/ui/button/button.svelte';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { put } from '#lib/api.js';
	import { toast } from 'svelte-sonner';

	type TableField = {
		uuid: string;
		name: string;
		normalized_name: string;
		field_type: string;
	};

	type TableMetadata = {
		uuid: string;
		plural_name: string;
		custom_fields: TableField[];
		relation_display_fields?: string[][] | null;
		relation_filter_fields?: string[] | null;
	};

	type RelationMetadata = {
		relation_display_fields: string[][] | null;
		relation_filter_fields: string[] | null;
	};

	let {
		open = $bindable(false),
		table,
		onSaved
	}: {
		open?: boolean;
		table: TableMetadata;
		onSaved: (metadata: RelationMetadata) => void;
	} = $props();

	let displayGroups = $state<string[][]>([]);
	let displaySelections = $state<string[]>([]);
	let filterFields = $state<string[]>([]);
	let filterSearch = $state('');
	let saving = $state(false);
	let error = $state('');
	let previewOpen = $state(false);

	const displayableTypes = new Set([
		'id',
		'text',
		'number',
		'decimal',
		'select',
		'multi_select',
		'multiselect'
	]);
	const displayableFields = $derived(
		table.custom_fields.filter((field) => displayableTypes.has(field.field_type))
	);
	const filterableFields = $derived(
		table.custom_fields.filter((field) => field.field_type !== 'relation')
	);
	const filterSuggestions = $derived.by(() => {
		const search = filterSearch.trim().toLocaleLowerCase();
		if (!search) return [];

		return filterableFields
			.filter(
				(field) =>
					!filterFields.includes(field.uuid) &&
					`${field.name} ${field.normalized_name}`.toLocaleLowerCase().includes(search)
			)
			.slice(0, 8);
	});

	$effect(() => {
		if (!open) return;

		const idField = filterableFields.find(
			(field) => field.field_type === 'id' || field.normalized_name === 'id'
		);
		const configuredFilterFields = table.relation_filter_fields;
		const wasDefaultAllFields =
			Array.isArray(configuredFilterFields) &&
			configuredFilterFields.length === filterableFields.length &&
			filterableFields.every((field) => configuredFilterFields.includes(field.uuid));
		const groups =
			table.relation_display_fields == null
				? [idField ? [idField.uuid] : [], []]
				: table.relation_display_fields.map((group) => [...group]);
		while (groups.length < 2) groups.push([]);
		displayGroups = groups;

		filterFields =
			configuredFilterFields == null || wasDefaultAllFields
				? idField
					? [idField.uuid]
					: []
				: [...configuredFilterFields];
		displaySelections = groups.map(() => '');
		filterSearch = '';
		previewOpen = true;
		error = '';
	});

	function fieldName(uuid: string) {
		const field = table.custom_fields.find((candidate) => candidate.uuid === uuid);
		return field?.name ?? field?.normalized_name ?? 'Champ supprimé';
	}

	function fieldTypeLabel(fieldType: string) {
		return (
			{
				id: 'ID',
				text: 'Texte',
				number: 'Nombre',
				decimal: 'Décimal',
				select: 'Sélection',
				multi_select: 'Sélection multiple',
				multiselect: 'Sélection multiple'
			}[fieldType] ?? fieldType
		);
	}

	function updateDisplaySelection(index: number, uuid: string) {
		displaySelections = displaySelections.map((selection, selectionIndex) =>
			selectionIndex === index ? uuid : selection
		);
	}

	function availableDisplayFieldsFor(group: string[]) {
		return displayableFields.filter((field) => !group.includes(field.uuid));
	}

	function selectedDisplayFieldFor(index: number) {
		return displayableFields.find((field) => field.uuid === displaySelections[index]);
	}

	function addDisplayField(index: number) {
		const uuid = displaySelections[index];
		if (!uuid || displayGroups[index]?.includes(uuid)) return;

		displayGroups = displayGroups.map((group, groupIndex) =>
			groupIndex === index ? [...group, uuid] : group
		);
		updateDisplaySelection(index, '');
	}

	function removeDisplayField(groupIndex: number, uuid: string) {
		displayGroups = displayGroups.map((group, index) =>
			index === groupIndex ? group.filter((fieldUuid) => fieldUuid !== uuid) : group
		);
	}

	function addFilterField(uuid: string) {
		if (filterFields.includes(uuid)) return;
		filterFields = [...filterFields, uuid];
		filterSearch = '';
	}

	function removeFilterField(uuid: string) {
		filterFields = filterFields.filter((fieldUuid) => fieldUuid !== uuid);
	}

	function errorMessage(error: unknown) {
		if (error instanceof Error && error.message) return error.message;
		if (
			typeof error === 'object' &&
			error !== null &&
			'response' in error &&
			typeof error.response === 'object' &&
			error.response !== null &&
			'data' in error.response &&
			typeof error.response.data === 'object' &&
			error.response.data !== null &&
			'error' in error.response.data &&
			typeof error.response.data.error === 'string'
		) {
			return error.response.data.error;
		}

		return 'Impossible de sauvegarder les options de relation.';
	}

	async function persistMetadata(metadata: RelationMetadata, successMessage: string) {
		saving = true;
		error = '';

		try {
			await put(`/custom-tables/${table.uuid}/relation-metadata`, metadata);
			onSaved(metadata);
			toast.success(successMessage);
			return true;
		} catch (saveError) {
			error = errorMessage(saveError);
			return false;
		} finally {
			saving = false;
		}
	}

	async function save() {
		const metadata: RelationMetadata = {
			relation_display_fields: displayGroups
				.filter((group) => group.length > 0)
				.map((group) => [...group]),
			relation_filter_fields: [...filterFields]
		};

		if (await persistMetadata(metadata, 'Options de relation sauvegardées.')) {
			open = false;
		}
	}

	async function resetToNull() {
		const metadata: RelationMetadata = {
			relation_display_fields: null,
			relation_filter_fields: null
		};

		if (!(await persistMetadata(metadata, 'Options de relation réinitialisées.'))) return;

		const idField = filterableFields.find(
			(field) => field.field_type === 'id' || field.normalized_name === 'id'
		);
		displayGroups = idField ? [[idField.uuid], []] : [[], []];
		displaySelections = ['', ''];
		filterFields = idField ? [idField.uuid] : [];
		filterSearch = '';
		previewOpen = true;
	}
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
		<Dialog.Header>
			<Dialog.Title>Options de relation</Dialog.Title>
			<Dialog.Description>
				Configurez l’affichage et les champs recherchés pour les entrées de « {table.plural_name} ».
			</Dialog.Description>
		</Dialog.Header>

		<div class="space-y-6">
			<section class="space-y-3">
				<div class="flex items-start justify-between gap-3">
					<div>
						<h3 class="text-sm font-medium">Affichage de la relation</h3>
						<p class="text-xs text-muted-foreground">
							Choisissez les champs affichés pour chaque entrée liée.
						</p>
					</div>
					<Button
						variant="outline"
						size="xs"
						onclick={() => (previewOpen = !previewOpen)}
						aria-label={previewOpen ? 'Masquer l’aperçu' : 'Afficher l’aperçu'}
						aria-expanded={previewOpen}
						title="Aperçu de la carte"
					>
						<CreditCard class="size-3" />
						Aperçu
					</Button>
				</div>

				{#if previewOpen}
					<div
						class="space-y-0 rounded-md border border-border bg-muted/20 px-2 py-1 text-[11px] leading-3 font-light text-muted-foreground"
						role="group"
						aria-label="Aperçu de l’affichage d’une entrée liée"
					>
						{#each displayGroups as group, groupIndex (groupIndex)}
							{@const line = group.map(fieldName).join(' ')}
							{#if line}
								<div class="truncat {groupIndex === 0 ? 'text-sm' : ''}">{line}</div>
							{/if}
						{/each}
						{#if displayGroups.every((group) => group.length === 0)}
							<div>Choisissez des champs pour voir l’aperçu.</div>
						{/if}
					</div>
				{/if}

				<div class="overflow-hidden rounded-lg border border-border">
					{#each displayGroups as group, groupIndex (groupIndex)}
						<div class="flex items-center gap-3 border-b border-border p-1 last:border-b-0">
							<div class="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
								{#if group.length === 0}
									<span class="text-xs text-muted-foreground">Aucun champ sélectionné</span>
								{/if}
								{#each group as uuid (uuid)}
									<span
										class="inline-flex max-w-full items-center gap-1 rounded-full border border-border bg-muted/50 py-0.5 pr-1 pl-2 text-xs"
									>
										<span class="truncate">{fieldName(uuid)}</span>
										<button
											type="button"
											class="rounded-full p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground"
											onclick={() => removeDisplayField(groupIndex, uuid)}
											aria-label={`Retirer ${fieldName(uuid)} de la ligne ${groupIndex + 1}`}
										>
											<X class="size-3" />
										</button>
									</span>
								{/each}
							</div>
							<div class="flex shrink-0 items-center gap-1.5">
								<DropdownMenu.Root>
									<DropdownMenu.Trigger>
										{#snippet child({ props })}
											<Button
												{...props}
												variant="outline"
												size="xs"
												class="max-w-36 justify-between"
												aria-label={`Choisir un champ pour la ligne ${groupIndex + 1}`}
											>
												<span class="truncate">
													{selectedDisplayFieldFor(groupIndex)?.name ?? 'Ajouter un champ'}
												</span>
												<ChevronDown class="size-3 shrink-0 text-muted-foreground" />
											</Button>
										{/snippet}
									</DropdownMenu.Trigger>
									<DropdownMenu.Content side="top" align="end" class="w-56">
										{#if availableDisplayFieldsFor(group).length > 0}
											<DropdownMenu.RadioGroup
												value={displaySelections[groupIndex] ?? ''}
												onValueChange={(uuid) => updateDisplaySelection(groupIndex, uuid)}
											>
												{#each availableDisplayFieldsFor(group) as field (field.uuid)}
													<DropdownMenu.RadioItem value={field.uuid} closeOnSelect>
														<span class="truncate">{field.name}</span>
														<span class="ml-auto text-xs text-muted-foreground">
															{fieldTypeLabel(field.field_type)}
														</span>
													</DropdownMenu.RadioItem>
												{/each}
											</DropdownMenu.RadioGroup>
										{:else}
											<div class="px-2 py-1.5 text-xs text-muted-foreground">
												Aucun champ disponible
											</div>
										{/if}
									</DropdownMenu.Content>
								</DropdownMenu.Root>
								<Button
									variant="outline"
									size="icon-xs"
									onclick={() => addDisplayField(groupIndex)}
									disabled={!displaySelections[groupIndex]}
									aria-label={`Ajouter un champ à la ligne ${groupIndex + 1}`}
								>
									<Plus class="size-3" />
								</Button>
							</div>
						</div>
					{/each}
				</div>
			</section>

			<section class="space-y-3">
				<div>
					<h3 class="text-sm font-medium">Champs de recherche</h3>
					<p class="text-xs text-muted-foreground">
						Choisissez les colonnes utilisées pour filtrer les entrées liées.
					</p>
				</div>

				<Input
					value={filterSearch}
					oninput={(event) => (filterSearch = event.currentTarget.value)}
					placeholder="Rechercher un champ..."
					aria-label="Rechercher un champ à filtrer"
				/>

				{#if filterSearch.trim()}
					<div class="max-h-40 overflow-y-auto rounded-lg border border-border p-1">
						{#if filterSuggestions.length === 0}
							<p class="px-2 py-2 text-xs text-muted-foreground">Aucun champ disponible.</p>
						{:else}
							{#each filterSuggestions as field (field.uuid)}
								<Button
									class="w-full justify-between text-left"
									variant="ghost"
									size="lg"
									onclick={() => addFilterField(field.uuid)}
									aria-label={`Ajouter ${field.name} aux champs de recherche`}
								>
									<div class="flex min-w-0 flex-col items-start justify-baseline gap-0.5 text-left">
										<p class="truncate text-sm">{field.name}</p>
										<p class="text-xs text-muted-foreground">
											{fieldTypeLabel(field.field_type)}
										</p>
									</div>
									<Plus class="size-3" />
								</Button>
							{/each}
						{/if}
					</div>
				{/if}

				<div class="flex flex-wrap gap-1.5">
					{#each filterFields as uuid (uuid)}
						<span
							class="inline-flex max-w-full items-center gap-1 rounded-full border border-border bg-muted/50 py-0.5 pr-1 pl-2 text-xs"
						>
							<span class="truncate">{fieldName(uuid)}</span>
							<button
								type="button"
								onclick={() => removeFilterField(uuid)}
								aria-label={`Retirer ${fieldName(uuid)} des champs de recherche`}
								class="rounded-full p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground"
							>
								<X class="size-3" />
							</button>
						</span>
					{:else}
						<p class="text-xs text-muted-foreground">Aucun champ de recherche sélectionné.</p>
					{/each}
				</div>
			</section>

			{#if error}
				<p class="text-sm text-destructive" role="alert">{error}</p>
			{/if}
		</div>

		<Dialog.Footer>
			<Button
				class="mr-auto"
				variant="ghost"
				onclick={resetToNull}
				disabled={saving}
				title="Remet les paramètres de relation à leur état par défaut"
			>
				<RotateCcw class="size-3" />
				Réinitialiser
			</Button>
			<Button variant="outline" onclick={() => (open = false)} disabled={saving}>Annuler</Button>
			<Button onclick={save} disabled={saving}>
				{saving ? 'Sauvegarde...' : 'Enregistrer'}
			</Button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>
