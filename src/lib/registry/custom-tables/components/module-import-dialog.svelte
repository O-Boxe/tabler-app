<script lang="ts">
	import { AlertCircle, ArrowLeft, ArrowRight, Check, CircleCheck, CircleX, FileJson, FlaskConical, LoaderCircle, Upload } from '@lucide/svelte';
	import Button from '#lib/components/ui/button/button.svelte';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import { post } from '#lib/api.js';

	type PreviewAction = 'create' | 'update' | 'unchanged' | 'ignored';
	type FieldPreview = { original_field_uuid: string; target_field_uuid: string | null; name: string; action: PreviewAction };
	type TablePreview = {
		original_table_uuid: string;
		target_table_uuid: string | null;
		plural_name: string;
		action: PreviewAction;
		fields: FieldPreview[];
		records: { create: number; update: number; unchanged: number; ignored: number };
	};
	type ModulePreview = { module_uuid: string; tables: TablePreview[] };
	type TestOperation = {
		operation_index: number;
		operation: string;
		action: PreviewAction;
		success: boolean;
		error: string | null;
	};
	type TestResult = { preview: ModulePreview; success: boolean; operations: TestOperation[] };

	let {
		open = $bindable(false),
		table_uuid
	}: { open?: boolean; table_uuid: string } = $props();

	let step = $state<'file' | 'preview' | 'test'>('file');
	let selectedFile = $state<File | null>(null);
	let definition = $state<Record<string, unknown> | null>(null);
	let preview = $state<ModulePreview | null>(null);
	let testResult = $state<TestResult | null>(null);
	let loading = $state(false);
	let error = $state('');

	const steps = [
		{ id: 'file', label: 'Fichier' },
		{ id: 'preview', label: 'Prévisualisation' },
		{ id: 'test', label: 'Test' }
	];
	const currentTable = $derived(preview?.tables.find((table) => table.original_table_uuid === table_uuid));
	const actionLabel: Record<PreviewAction, string> = {
		create: 'Création',
		update: 'Mise à jour',
		unchanged: 'Identique',
		ignored: 'Ignoré'
	};

	function errorMessage(value: unknown, fallback: string) {
		if (value instanceof Error && value.message) return value.message;
		return fallback;
	}

	async function selectFile(file: File | null) {
		if (!file) return;
		if (!file.name.toLowerCase().endsWith('.json') && file.type !== 'application/json') {
			error = 'Sélectionnez un fichier JSON de module.';
			return;
		}
		try {
			const parsed: unknown = JSON.parse(await file.text());
			if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed))
				throw new Error('Le contenu du fichier doit être un objet JSON.');
			const data = parsed as Record<string, unknown>;
			if (typeof data.module_uuid !== 'string' || !Array.isArray(data.operations))
				throw new Error('Le fichier doit contenir « module_uuid » et « operations ».');
			const containsTable = data.operations.some((operation) => {
				if (!operation || typeof operation !== 'object') return false;
				const item = operation as { op?: unknown; data?: { uuid?: unknown } };
				return item.op === 'create_custom_table' && item.data?.uuid === table_uuid;
			});
			if (!containsTable)
				throw new Error('Ce module ne contient pas la définition de la table actuellement ouverte.');
			selectedFile = file;
			definition = data;
			preview = null;
			testResult = null;
			error = '';
		} catch (fileError) {
			error = errorMessage(fileError, 'Impossible de lire ce fichier JSON.');
			selectedFile = null;
			definition = null;
		}
	}

	async function runPreview() {
		if (!definition || loading) return;
		loading = true;
		error = '';
		try {
			const result = await post('/modules/imports/preview', definition) as ModulePreview;
			if (!result || !Array.isArray(result.tables))
				throw new Error('La réponse de prévisualisation est invalide.');
			if (!result.tables.some((table) => table.original_table_uuid === table_uuid))
				throw new Error('La table sélectionnée est absente de la prévisualisation.');
			preview = result;
			testResult = null;
			step = 'preview';
		} catch (requestError) {
			error = errorMessage(requestError, 'Impossible de prévisualiser ce module.');
		} finally {
			loading = false;
		}
	}

	async function runTest() {
		if (!definition || !preview || loading) return;
		loading = true;
		error = '';
		try {
			const result = await post('/modules/imports/test', definition) as TestResult;
			if (!result || !Array.isArray(result.operations))
				throw new Error('La réponse du test est invalide.');
			testResult = result;
			step = 'test';
		} catch (requestError) {
			error = errorMessage(requestError, 'Le test du module a échoué.');
		} finally {
			loading = false;
		}
	}

	function reset() {
		step = 'file';
		selectedFile = null;
		definition = null;
		preview = null;
		testResult = null;
		error = '';
		loading = false;
	}

	function close() {
		if (loading) return;
		open = false;
		reset();
	}

	function goBack() {
		if (loading) return;
		if (step === 'test') step = 'preview';
		else if (step === 'preview') step = 'file';
	}

	$effect(() => {
		if (!open) reset();
	});
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="flex max-h-[90vh] w-full flex-col overflow-hidden sm:max-w-3xl">
		<Dialog.Header>
			<Dialog.Title>Importer un module</Dialog.Title>
			<Dialog.Description>
				Chargez un fichier de module, vérifiez les changements prévus puis testez leur application sans modifier définitivement les données.
			</Dialog.Description>
		</Dialog.Header>

		<div class="grid grid-cols-3 gap-2 border-b border-border pb-4">
			{#each steps as item, index}
				<div class="flex items-center gap-2">
					<div class="flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-medium {steps.findIndex((entry) => entry.id === step) > index ? 'bg-primary text-primary-foreground' : item.id === step ? 'border-2 border-primary text-primary' : 'bg-muted text-muted-foreground'}">
						{#if steps.findIndex((entry) => entry.id === step) > index}<Check class="size-3.5" />{:else}{index + 1}{/if}
					</div>
					<span class="truncate text-xs {item.id === step ? 'font-semibold text-foreground' : 'text-muted-foreground'}">{item.label}</span>
				</div>
			{/each}
		</div>

		<div class="min-h-0 flex-1 space-y-4 overflow-y-auto py-4">
			{#if error}
				<div class="flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive" role="alert">
					<AlertCircle class="mt-0.5 size-4 shrink-0" /><span>{error}</span>
				</div>
			{/if}

			{#if step === 'file'}
				<label class="mx-auto flex min-h-44 max-w-xl cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed border-border bg-muted/20 p-6 text-center transition-colors hover:border-primary/60 hover:bg-primary/5">
					<input class="sr-only" type="file" accept=".json,application/json" onchange={(event) => selectFile((event.currentTarget as HTMLInputElement).files?.[0] ?? null)} />
					<div class="flex size-12 items-center justify-center rounded-xl bg-background text-muted-foreground shadow-sm"><FileJson class="size-6" /></div>
					<div class="space-y-1">
						<p class="text-sm font-medium">{selectedFile ? selectedFile.name : 'Sélectionner un fichier de module'}</p>
						<p class="text-xs text-muted-foreground">Fichier JSON contenant module_uuid et operations.</p>
					</div>
					<span class="rounded-md border border-border bg-background px-2 py-1 text-[11px] text-muted-foreground">.json</span>
				</label>
				{#if selectedFile}
					<div class="rounded-lg border border-border p-3 text-sm">
						<p class="font-medium">{selectedFile.name}</p>
						<p class="mt-1 text-xs text-muted-foreground">{(definition?.operations as unknown[] | undefined)?.length ?? 0} opérations détectées · Table cible : {table_uuid}</p>
					</div>
				{/if}
			{:else if step === 'preview' && preview}
				<div class="space-y-3">
					<div>
						<h3 class="font-medium">Changements prévus</h3>
						<p class="text-sm text-muted-foreground">Cette étape est une analyse uniquement : aucune donnée n’est modifiée.</p>
					</div>
					{#each preview.tables as table (table.original_table_uuid)}
						<div class="space-y-3 rounded-lg border border-border p-3 {table.original_table_uuid === table_uuid ? 'border-primary/50 bg-primary/[0.03]' : ''}">
							<div class="flex flex-wrap items-center gap-2">
								<p class="font-medium">{table.plural_name}</p>
								<span class="rounded-full bg-muted px-2 py-0.5 text-xs">{actionLabel[table.action]}</span>
								{#if table.original_table_uuid === table_uuid}<span class="text-xs text-primary">Table ouverte</span>{/if}
							</div>
							<div class="grid grid-cols-2 gap-2 sm:grid-cols-4">
								<div class="rounded-md bg-muted/60 p-2"><p class="text-xs text-muted-foreground">Champs créés</p><p class="text-lg font-semibold">{table.fields.filter((field) => field.action === 'create').length}</p></div>
								<div class="rounded-md bg-muted/60 p-2"><p class="text-xs text-muted-foreground">Champs modifiés</p><p class="text-lg font-semibold">{table.fields.filter((field) => field.action === 'update').length}</p></div>
								<div class="rounded-md bg-muted/60 p-2"><p class="text-xs text-muted-foreground">Enregistrements créés</p><p class="text-lg font-semibold">{table.records.create}</p></div>
								<div class="rounded-md bg-muted/60 p-2"><p class="text-xs text-muted-foreground">Enregistrements modifiés</p><p class="text-lg font-semibold">{table.records.update}</p></div>
							</div>
							{#if table.fields.length}
								<div class="space-y-1 border-t border-border pt-2">
									{#each table.fields as field (field.original_field_uuid)}
										<div class="flex items-center justify-between gap-2 text-xs"><span class="truncate">{field.name}</span><span class="shrink-0 text-muted-foreground">{actionLabel[field.action]}</span></div>
									{/each}
								</div>
							{/if}
						</div>
					{/each}
				</div>
			{:else if step === 'test' && testResult}
				<div class="space-y-4">
					<div class="flex items-start gap-3 rounded-lg border p-3 {testResult.success ? 'border-emerald-500/30 bg-emerald-500/5' : 'border-destructive/30 bg-destructive/5'}">
						{#if testResult.success}<CircleCheck class="mt-0.5 size-5 shrink-0 text-emerald-600" />{:else}<CircleX class="mt-0.5 size-5 shrink-0 text-destructive" />{/if}
						<div><p class="font-medium">{testResult.success ? 'Test réussi' : 'Le test a rencontré des erreurs'}</p><p class="text-sm text-muted-foreground">Toutes les opérations ont été tentées dans une transaction ensuite annulée. Aucune modification n’a été conservée.</p></div>
					</div>
					<div class="space-y-2">
						{#each testResult.operations as operation (operation.operation_index)}
							<div class="rounded-lg border border-border p-3">
								<div class="flex items-center gap-2">
									{#if operation.success}<CircleCheck class="size-4 shrink-0 text-emerald-600" />{:else}<CircleX class="size-4 shrink-0 text-destructive" />{/if}
									<span class="min-w-0 flex-1 truncate text-sm font-medium">#{operation.operation_index} · {operation.operation}</span>
									<span class="text-xs text-muted-foreground">{actionLabel[operation.action]}</span>
								</div>
								{#if operation.error}<p class="mt-2 text-xs text-destructive">{operation.error}</p>{/if}
							</div>
						{/each}
					</div>
				</div>
			{/if}
		</div>

		<Dialog.Footer class="flex-row items-center justify-between border-t border-border pt-4">
			<div>{#if step !== 'file'}<Button variant="outline" disabled={loading} onclick={goBack}><ArrowLeft class="mr-2 size-4" />Retour</Button>{/if}</div>
			<div class="flex items-center gap-2">
				{#if step !== 'test'}<Button variant="outline" disabled={loading} onclick={close}>Annuler</Button>{/if}
				{#if step === 'file'}
					<Button disabled={!definition || loading} onclick={runPreview}>{#if loading}<LoaderCircle class="mr-2 size-4 animate-spin" />{:else}<ArrowRight class="mr-2 size-4" />{/if}Prévisualiser</Button>
				{:else if step === 'preview'}
					<Button disabled={!preview || loading} onclick={runTest}>{#if loading}<LoaderCircle class="mr-2 size-4 animate-spin" />{:else}<FlaskConical class="mr-2 size-4" />{/if}Tester l’import</Button>
				{:else}
					<Button onclick={close}>Terminer</Button>
				{/if}
			</div>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>
