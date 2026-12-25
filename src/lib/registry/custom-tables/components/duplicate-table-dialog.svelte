<script lang="ts">
	import { Copy, LoaderCircle, CopyPlus } from '@lucide/svelte';
	import Button from '#lib/components/ui/button/button.svelte';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { post } from '#lib/api.js';
	import { registerCustomTables } from '../custom-tables-registry';
	import { toast } from 'svelte-sonner';
	import { Checkbox } from '#lib/components/ui/checkbox/index.ts';

	let {
		open = $bindable(false),
		table_uuid
	}: {
		open?: boolean;
		table_uuid: string;
	} = $props();

	let pluralName = $state('');
	let singularName = $state('');
	let symbol = $state('#');
	let includeRecords = $state(false);
	let loading = $state(false);
	let error = $state('');

	$effect(() => {
		if (!open) {
			pluralName = '';
			singularName = '';
			symbol = '#';
			includeRecords = false;
			error = '';
		}
	});

	function getErrorMessage(requestError: unknown): string {
		if (
			typeof requestError === 'object' &&
			requestError !== null &&
			'response' in requestError &&
			typeof requestError.response === 'object' &&
			requestError.response !== null &&
			'data' in requestError.response &&
			typeof requestError.response.data === 'object' &&
			requestError.response.data !== null &&
			'error' in requestError.response.data &&
			typeof requestError.response.data.error === 'string'
		) {
			return requestError.response.data.error;
		}
		return requestError instanceof Error && requestError.message
			? requestError.message
			: 'Impossible de dupliquer cette table.';
	}

	async function duplicateTable() {
		if (loading) return;

		const plural_name = pluralName.trim();
		const singular_name = singularName.trim();
		const tableSymbol = symbol.trim();

		if (!plural_name || !singular_name || !tableSymbol) {
			error = 'Les trois champs sont obligatoires.';
			return;
		}

		loading = true;
		error = '';

		try {
			await post('/custom-tables/duplicate', {
				table_uuid,
				plural_name,
				singular_name,
				symbol: tableSymbol,
				include_records: includeRecords
			});
			await registerCustomTables();
			open = false;
			toast.success('La table a été dupliquée avec succès.');
		} catch (requestError) {
			error = getErrorMessage(requestError);
		} finally {
			loading = false;
		}
	}
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="sm:max-w-lg">
		<Dialog.Header>
			<Dialog.Title class="flex items-center gap-2">
				<CopyPlus class="size-4" />
				Dupliquer la table
			</Dialog.Title>
			<Dialog.Description>
				Créez une nouvelle table à partir de la structure de la table actuelle. Vous pourrez choisir
				de copier également ses enregistrements.
			</Dialog.Description>
		</Dialog.Header>

		<div class="space-y-4">
			<div class="space-y-1.5">
				<label for="duplicate-table-plural-name" class="text-sm font-medium">Nom pluriel</label>
				<Input
					id="duplicate-table-plural-name"
					bind:value={pluralName}
					placeholder="Factures archivées"
					disabled={loading}
					autocomplete="off"
				/>
			</div>
			<div class="space-y-1.5">
				<label for="duplicate-table-singular-name" class="text-sm font-medium">Nom singulier</label>
				<Input
					id="duplicate-table-singular-name"
					bind:value={singularName}
					placeholder="Facture archivée"
					disabled={loading}
					autocomplete="off"
				/>
			</div>
			<div class="space-y-1.5">
				<label for="duplicate-table-symbol" class="text-sm font-medium">Symbole</label>
				<Input
					id="duplicate-table-symbol"
					bind:value={symbol}
					placeholder="#"
					disabled={loading}
					autocomplete="off"
				/>
			</div>

			<label
				for="duplicate-table-include-records"
				class="flex cursor-pointer items-start gap-3 rounded-lg border border-border p-3"
			>
				<Checkbox
					id="duplicate-table-include-records"
					class="mt-0.5 size-4 accent-primary"
					bind:checked={includeRecords}
					disabled={loading}
				></Checkbox>
				<span class="space-y-0.5">
					<span class="block text-sm font-medium">Copier les enregistrements</span>
					<span class="block text-xs text-muted-foreground">
						Copier également toutes les lignes de la table d'origine.
					</span>
				</span>
			</label>

			{#if error}
				<p class="text-sm text-destructive" role="alert">{error}</p>
			{/if}
		</div>

		<Dialog.Footer>
			<Button variant="outline" onclick={() => (open = false)} disabled={loading}>Annuler</Button>
			<Button onclick={duplicateTable} disabled={loading}>
				{#if loading}
					<LoaderCircle class="size-4 animate-spin" />
				{:else}
					<Copy class="size-4" />
				{/if}
				{loading ? 'Duplication...' : 'Dupliquer'}
			</Button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>
