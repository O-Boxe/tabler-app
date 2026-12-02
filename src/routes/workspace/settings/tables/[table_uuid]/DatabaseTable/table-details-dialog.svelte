<script lang="ts">
	import { Edit } from '@lucide/svelte';
	import { put } from '#lib/api.js';
	import Button from '#lib/components/ui/button/button.svelte';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { toast } from 'svelte-sonner';

	type TableDetails = {
		plural_name: string;
		singular_name: string;
		symbol: string;
	};

	let {
		open = $bindable(false),
		table,
		onSaved
	}: {
		open?: boolean;
		table: TableDetails & { uuid: string };
		onSaved: (details: TableDetails) => void;
	} = $props();

	let pluralName = $state('');
	let singularName = $state('');
	let slug = $state('');
	let saving = $state(false);
	let error = $state('');

	$effect(() => {
		if (!open) return;
		pluralName = table.plural_name;
		singularName = table.singular_name;
		slug = table.symbol;
		error = '';
	});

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
		return 'Impossible de modifier les informations de la table.';
	}

	async function save() {
		const details: TableDetails = {
			plural_name: pluralName.trim(),
			singular_name: singularName.trim(),
			slug: slug.trim()
		};

		if (!details.plural_name || !details.singular_name || !details.slug) {
			error = 'Les trois champs sont obligatoires.';
			return;
		}

		saving = true;
		error = '';
		try {
			await put(`/custom-tables/${encodeURIComponent(table.uuid)}`, details);
			onSaved(details);
			toast.success('Informations de la table mises à jour.');
			open = false;
		} catch (saveError) {
			error = errorMessage(saveError);
		} finally {
			saving = false;
		}
	}
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="sm:max-w-lg">
		<Dialog.Header>
			<Dialog.Title class="flex items-center gap-2">
				<Edit class="size-4" />
				Informations de la table
			</Dialog.Title>
			<Dialog.Description>
				Modifiez les noms affichés et le slug de « {table.plural_name} ».
			</Dialog.Description>
		</Dialog.Header>

		<div class="space-y-4">
			<div class="space-y-1.5">
				<label for="table-plural-name" class="text-sm font-medium">Nom pluriel</label>
				<Input
					id="table-plural-name"
					bind:value={pluralName}
					placeholder="Clients"
					disabled={saving}
					autocomplete="off"
				/>
			</div>
			<div class="space-y-1.5">
				<label for="table-singular-name" class="text-sm font-medium">Nom singulier</label>
				<Input
					id="table-singular-name"
					bind:value={singularName}
					placeholder="Client"
					disabled={saving}
					autocomplete="off"
				/>
			</div>
			<div class="space-y-1.5">
				<label for="table-slug" class="text-sm font-medium">Slug</label>
				<Input
					id="table-slug"
					bind:value={slug}
					placeholder="clients"
					disabled={saving}
					autocomplete="off"
				/>
			</div>
			{#if error}
				<p class="text-sm text-destructive" role="alert">{error}</p>
			{/if}
		</div>

		<Dialog.Footer>
			<Button variant="outline" onclick={() => (open = false)} disabled={saving}>Annuler</Button>
			<Button onclick={save} disabled={saving}>
				{saving ? 'Enregistrement...' : 'Enregistrer'}
			</Button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>
