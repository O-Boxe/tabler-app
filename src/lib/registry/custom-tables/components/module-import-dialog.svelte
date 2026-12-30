<script lang="ts">
	import { AlertCircle, ArrowLeft, ArrowRight, Check, CircleCheck, CircleX, FileJson, FlaskConical, LoaderCircle } from '@lucide/svelte';
	import Button from '#lib/components/ui/button/button.svelte';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import { post } from '#lib/api.js';
	import ModuleImportTablePreviewCard from './module-import-table-preview-card.svelte';
	import ModuleImportConfigurationStep from './module-import-configuration-step.svelte';
	import ModuleImportTableTestCard from './module-import-table-test-card.svelte';
	import { registerCustomTables } from '../custom-tables-registry';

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
	type PdfPreview = { original_pdf_uuid: string; name: string; action: PreviewAction };
	type ModulePreview = { module_uuid: string; tables: TablePreview[]; pdfs?: PdfPreview[] };
	type TestOperation = {
		operation_index: number;
		operation: string;
		action: PreviewAction;
		success: boolean;
		error: string | null;
	};
	type TestResult = { preview: ModulePreview; success: boolean; operations: TestOperation[] };
	type DefinitionOperation = { op?: string; data?: Record<string, unknown> };
	type TableOperation = TestOperation & { label: string; kind: 'table' | 'field' | 'record' };
	type GenericOperation = TestOperation & { label: string };

	let { open = $bindable(false) }: { open?: boolean } = $props();

	let step = $state<'file' | 'configure' | 'preview' | 'test' | 'done'>('file');
	let selectedFile = $state<File | null>(null);
	let definition = $state<Record<string, unknown> | null>(null);
	let preview = $state<ModulePreview | null>(null);
	let testResult = $state<TestResult | null>(null);
	let importResult = $state<TestResult | null>(null);
	let loading = $state(false);
	let error = $state('');

	const steps = [
		{ id: 'file', label: 'Fichier' },
		{ id: 'configure', label: 'Configuration' },
		{ id: 'preview', label: 'Prévisualisation' },
		{ id: 'test', label: 'Test' },
		{ id: 'done', label: 'Importé' }
	];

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
			selectedFile = file;
			definition = data;
			preview = null;
			testResult = null;
			importResult = null;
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
			preview = result;
			testResult = null;
			step = 'preview';
		} catch (requestError) {
			error = errorMessage(requestError, 'Impossible de prévisualiser ce module.');
		} finally {
			loading = false;
		}
	}

	async function runImport() {
		if (!definition || !testResult?.success || loading) return;
		loading = true;
		error = '';
		try {
			const result = await post('/modules/imports/execute', definition) as TestResult;
			if (!result || !result.success || !Array.isArray(result.operations))
				throw new Error('L’import définitif a échoué.');
			importResult = result;
			step = 'done';
            await registerCustomTables()
		} catch (requestError) {
			error = errorMessage(requestError, 'Impossible d’importer définitivement ce module.');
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

	function getTableOperations(tableUuid: string): TableOperation[] {
		if (!definition || !testResult) return [];
		const sourceOperations = definition.operations as DefinitionOperation[];
		const recordIndexes = new Map<string, number>();

		return testResult.operations.filter((result) => {
			const source = sourceOperations[result.operation_index - 1];
			if (!['create_custom_table', 'create_custom_table_field', 'create_custom_table_record'].includes(source?.op ?? '')) return false;
			const data = source?.data;
			const sourceTableUuid = source?.op === 'create_custom_table' ? data?.uuid : data?.table_uuid;
			return sourceTableUuid === tableUuid;
		}).map((result) => {
			const source = sourceOperations[result.operation_index - 1];
			const data = source?.data;
			if (source?.op === 'create_custom_table') {
				return { ...result, label: 'Table', kind: 'table' as const };
			}
			if (source?.op === 'create_custom_table_field') {
				const field = testResult.preview.tables
					.find((table) => table.original_table_uuid === tableUuid)
					?.fields.find((item) => item.original_field_uuid === data?.uuid);
				return { ...result, label: field?.name ?? 'Champ', kind: 'field' as const };
			}
			const nextIndex = (recordIndexes.get(tableUuid) ?? 0) + 1;
			recordIndexes.set(tableUuid, nextIndex);
			return { ...result, label: `Enregistrement ${nextIndex}`, kind: 'record' as const };
		});
	}

	function getGenericOperations(): GenericOperation[] {
		if (!definition || !testResult) return [];
		const sourceOperations = definition.operations as DefinitionOperation[];
		const labels: Record<string, string> = {
			create_role: 'Rôle',
			create_pdf_document: 'Document PDF',
			create_pdf_projection_mapping: 'Mapping de projection PDF',
			create_navigation_group: 'Groupe de navigation',
			link_custom_table_to_navigation_group: 'Lien table / navigation',
			link_dashboard_sheet_to_navigation_group: 'Lien feuille / navigation',
			hide_custom_table: 'Masquer une table',
			create_portal_access: 'Accès au portail',
			create_dashboard_sheet: 'Feuille de calcul',
			create_dashboard_row: 'Rangée de feuille',
			create_dashboard_widget: 'Widget',
			create_saved_view: 'Vue configurée'
		};
		return testResult.operations
			.filter((result) => !['create_custom_table', 'create_custom_table_field', 'create_custom_table_record'].includes(sourceOperations[result.operation_index - 1]?.op ?? ''))
			.map((result) => {
				const source = sourceOperations[result.operation_index - 1];
				const data = source?.data ?? {};
				return { ...result, label: String(data.name ?? labels[source?.op ?? ''] ?? source?.op ?? result.operation) };
			});
	}

	function getAdditionalPreviewOperations() {
		if (!definition) return [];
		const sourceOperations = definition.operations as DefinitionOperation[];
		const labels: Record<string, string> = {
			create_role: 'Rôle',
			create_pdf_document: 'Document PDF',
			create_pdf_projection_mapping: 'Mapping de projection PDF',
			create_navigation_group: 'Groupe de navigation',
			link_custom_table_to_navigation_group: 'Lien table / navigation',
			link_dashboard_sheet_to_navigation_group: 'Lien feuille / navigation',
			hide_custom_table: 'Masquer une table',
			create_portal_access: 'Accès au portail',
			create_dashboard_sheet: 'Feuille de calcul',
			create_dashboard_row: 'Rangée de feuille',
			create_dashboard_widget: 'Widget',
			create_saved_view: 'Vue configurée'
		};
		return sourceOperations.map((operation, index) => ({ operation, index }))
			.filter(({ operation }) => !['create_custom_table', 'create_custom_table_field', 'create_custom_table_record'].includes(operation.op ?? ''))
			.map(({ operation, index }) => ({
				index: index + 1,
				label: String(operation.data?.name ?? labels[operation.op ?? ''] ?? operation.op ?? 'Opération'),
				ignored: Boolean(operation.data?.ignore)
			}));
	}

	function getImportOperations(): GenericOperation[] {
		if (!definition || !importResult) return [];
		const sourceOperations = definition.operations as DefinitionOperation[];
		return importResult.operations.map((result) => {
			const source = sourceOperations[result.operation_index - 1];
			const data = source?.data ?? {};
			const labels: Record<string, string> = {
				create_custom_table: 'Table',
				create_custom_table_field: 'Champ',
				create_custom_table_record: 'Enregistrement',
			create_saved_view: 'Vue configurée',
				create_role: 'Rôle',
				create_pdf_document: 'Document PDF',
				create_pdf_projection_mapping: 'Mapping de projection PDF',
				create_navigation_group: 'Groupe de navigation',
				link_custom_table_to_navigation_group: 'Lien table / navigation',
				link_dashboard_sheet_to_navigation_group: 'Lien feuille / navigation',
				hide_custom_table: 'Masquer une table',
				create_portal_access: 'Accès au portail',
				create_dashboard_sheet: 'Feuille de calcul',
				create_dashboard_row: 'Rangée de feuille',
				create_dashboard_widget: 'Widget',
			create_saved_view: 'Vue configurée'
			};
			return { ...result, label: String(data.name ?? labels[source?.op ?? ''] ?? source?.op ?? result.operation) };
		});
	}

	function reset() {
		step = 'file';
		selectedFile = null;
		definition = null;
		preview = null;
		testResult = null;
		importResult = null;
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
		else if (step === 'preview') step = 'configure';
		else if (step === 'configure') step = 'file';
	}

	$effect(() => {
		if (!open) reset();
	});
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="flex max-h-[90vh] w-full flex-col overflow-hidden sm:max-w-4xl">
		<Dialog.Header>
			<Dialog.Title>Importer un module</Dialog.Title>
			<Dialog.Description>
				Chargez un fichier de module, vérifiez les changements prévus puis testez leur application sans modifier définitivement les données.
			</Dialog.Description>
		</Dialog.Header>

		<div class="grid grid-cols-5 gap-2 border-b border-border pb-3">
			{#each steps as item, index}
				<div class="flex items-center gap-2">
					<div class="flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-medium {steps.findIndex((entry) => entry.id === step) > index ? 'bg-primary text-primary-foreground' : item.id === step ? 'border-2 border-primary text-primary' : 'bg-muted text-muted-foreground'}">
						{#if steps.findIndex((entry) => entry.id === step) > index}<Check class="size-3.5" />{:else}{index + 1}{/if}
					</div>
					<span class="truncate text-xs {item.id === step ? 'font-semibold text-foreground' : 'text-muted-foreground'}">{item.label}</span>
				</div>
			{/each}
		</div>

		<div class="min-h-0 flex-1 space-y-3 overflow-y-auto py-3">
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
					<div class="mx-auto max-w-xl rounded-lg border border-border px-3 py-2.5 text-sm">
						<p class="font-medium">{selectedFile.name}</p>
						<p class="mt-1 text-xs text-muted-foreground">{(definition?.operations as unknown[] | undefined)?.length ?? 0} opérations détectées</p>
					</div>
				{/if}
			{:else if step === 'configure' && definition}
				<ModuleImportConfigurationStep
					definition={definition as { module_uuid: string; operations: { op: string; data: Record<string, unknown> }[] }}
					onChange={(nextDefinition) => { definition = nextDefinition; preview = null; testResult = null; }}
				/>
			{:else if step === 'preview' && preview}
				<div class="flex flex-wrap items-end justify-between gap-2">
					<div>
						<h3 class="text-sm font-semibold">Prévisualisation du module</h3>
						<p class="text-xs text-muted-foreground">Aucune donnée n’est modifiée à cette étape.</p>
					</div>
					<p class="text-xs text-muted-foreground">{preview.tables.length} table{preview.tables.length > 1 ? 's' : ''}</p>
				</div>
				<div class="flex w-full flex-col gap-3">
					{#each preview.tables as table (table.original_table_uuid)}
						<ModuleImportTablePreviewCard {table} />
					{/each}
				</div>
				{#if preview.pdfs?.length}
					<section class="rounded-xl border border-border bg-card p-3">
						<h4 class="mb-2 text-xs font-semibold">Documents PDF</h4>
						{#each preview.pdfs as pdf (pdf.original_pdf_uuid)}
							<div class="flex items-center justify-between gap-3 border-t border-border/70 py-2">
								<span class="truncate text-xs font-medium">{pdf.name}</span>
								<span class="shrink-0 rounded-full bg-muted px-2 py-1 text-[10px]">{pdf.action}</span>
							</div>
						{/each}
					</section>
				{/if}
				{#if getAdditionalPreviewOperations().length > 0}
					<section class="rounded-xl border border-border bg-card p-3">
						<h4 class="mb-2 text-xs font-semibold">Autres opérations prévues</h4>
						<div class="space-y-1.5">
							{#each getAdditionalPreviewOperations() as operation (operation.index)}
								<div class="flex items-center gap-2 rounded-md bg-muted/30 px-2.5 py-2">
									<span class="min-w-0 flex-1 truncate text-xs font-medium {operation.ignored ? 'text-muted-foreground line-through' : ''}">{operation.label}</span>
									<span class="shrink-0 text-[10px] text-muted-foreground">{operation.ignored ? 'Ignorée' : 'Prévue'}</span>
									<span class="text-[10px] text-muted-foreground">#{operation.index}</span>
								</div>
							{/each}
						</div>
					</section>
				{/if}
				{#if preview.tables.length === 0 && !preview.pdfs?.length && getAdditionalPreviewOperations().length === 0}
					<p class="rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">Aucune opération à prévisualiser.</p>
				{/if}
			{:else if step === 'test' && testResult}
				<div class="flex items-start gap-2 rounded-xl border p-3 {testResult.success ? 'border-emerald-500/30 bg-emerald-500/5' : 'border-destructive/30 bg-destructive/5'}">
					{#if testResult.success}<CircleCheck class="mt-0.5 size-4 shrink-0 text-emerald-600" />{:else}<CircleX class="mt-0.5 size-4 shrink-0 text-destructive" />{/if}
					<div class="min-w-0">
						<p class="text-sm font-semibold">{testResult.success ? 'Test réussi' : 'Le test a rencontré des erreurs'}</p>
						<p class="text-xs text-muted-foreground">Les opérations ont été exécutées dans une transaction ensuite annulée. Aucune modification n’a été conservée.</p>
					</div>
					<span class="ml-auto shrink-0 text-xs font-medium tabular-nums">{testResult.operations.filter((operation) => operation.success).length}/{testResult.operations.length} OK</span>
				</div>
				<div class="flex w-full flex-col gap-3">
					{#each testResult.preview.tables as table (table.original_table_uuid)}
						<ModuleImportTableTestCard {table} operations={getTableOperations(table.original_table_uuid)} />
					{/each}
				</div>
				{#if getGenericOperations().length > 0}
					<section class="rounded-xl border border-border bg-card p-3">
						<h4 class="mb-2 text-xs font-semibold">Autres opérations</h4>
						<div class="space-y-2">
							{#each getGenericOperations() as operation (operation.operation_index)}
								<div class="rounded-md border border-border/70 px-3 py-2">
									<div class="flex items-center gap-2">
										{#if operation.success}<CircleCheck class="size-3.5 shrink-0 text-emerald-600" />{:else}<CircleX class="size-3.5 shrink-0 text-destructive" />{/if}
										<span class="min-w-0 flex-1 truncate text-xs font-medium">{operation.label}</span>
										<span class="text-[10px] text-muted-foreground">#{operation.operation_index}</span>
									</div>
									{#if operation.error}<p class="mt-1 text-[11px] text-destructive">{operation.error}</p>{/if}
								</div>
							{/each}
						</div>
					</section>
				{/if}
				{#if testResult.preview.tables.length === 0 && getGenericOperations().length === 0}
					<p class="rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">Aucune opération dans ce test.</p>
				{/if}
			{:else if step === 'done' && importResult}
				<div class="flex items-start gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4">
					<CircleCheck class="mt-0.5 size-5 shrink-0 text-emerald-600" />
					<div class="min-w-0">
						<p class="text-sm font-semibold">Module importé avec succès</p>
						<p class="text-xs text-muted-foreground">Les éléments du module ont été enregistrés définitivement.</p>
						<p class="mt-2 text-xs tabular-nums text-muted-foreground">{importResult.operations.length} opérations traitées.</p>
					</div>
				</div>
				<div class="flex w-full flex-col gap-3">
					{#each importResult.preview.tables as table (table.original_table_uuid)}
						<ModuleImportTablePreviewCard {table} />
					{/each}
					{#if importResult.preview.pdfs?.length}
						<div class="rounded-xl border border-border bg-card p-3">
							<h4 class="mb-2 text-xs font-semibold">Documents PDF importés</h4>
							{#each importResult.preview.pdfs as pdf (pdf.original_pdf_uuid)}
								<p class="border-t border-border/70 py-2 text-xs">{pdf.name}</p>
							{/each}
						</div>
					{/if}
					<section class="rounded-xl border border-border bg-card p-3">
						<h4 class="mb-2 text-xs font-semibold">Détail des opérations exécutées</h4>
						<div class="space-y-1.5">
							{#each getImportOperations() as operation (operation.operation_index)}
								<div class="flex items-center gap-2 rounded-md bg-muted/30 px-2.5 py-2">
									<CircleCheck class="size-3.5 shrink-0 text-emerald-600" />
									<span class="min-w-0 flex-1 truncate text-xs font-medium">{operation.label}</span>
									<span class="text-[10px] text-muted-foreground">#{operation.operation_index}</span>
								</div>
							{/each}
						</div>
					</section>
				</div>
			{/if}
		</div>

		<Dialog.Footer class="flex-row items-center justify-between border-t border-border pt-3">
			<div>{#if step !== 'file' && step !== 'done'}<Button variant="outline" disabled={loading} onclick={goBack}><ArrowLeft class="mr-2 size-4" />Retour</Button>{/if}</div>
			<div class="flex items-center gap-2">
				{#if step !== 'test' && step !== 'done'}<Button variant="outline" disabled={loading} onclick={close}>Annuler</Button>{/if}
				{#if step === 'file'}
					<Button disabled={!definition || loading} onclick={() => (step = 'configure')}><ArrowRight class="mr-2 size-4" />Configurer l’import</Button>
				{:else if step === 'configure'}
					<Button disabled={!definition || loading} onclick={runPreview}>{#if loading}<LoaderCircle class="mr-2 size-4 animate-spin" />{:else}<ArrowRight class="mr-2 size-4" />{/if}Prévisualiser</Button>
				{:else if step === 'preview'}
					<Button disabled={!preview || loading} onclick={runTest}>{#if loading}<LoaderCircle class="mr-2 size-4 animate-spin" />{:else}<FlaskConical class="mr-2 size-4" />{/if}Tester l’import</Button>
				{:else if step === 'test'}
					<Button disabled={!testResult?.success || loading} onclick={runImport}>{#if loading}<LoaderCircle class="mr-2 size-4 animate-spin" />{:else}<Check class="mr-2 size-4" />{/if}Importer définitivement</Button>
				{:else}
					<Button onclick={close}>Terminer</Button>
				{/if}
			</div>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>
