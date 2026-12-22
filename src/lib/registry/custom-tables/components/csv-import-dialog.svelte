<script lang="ts">
	import {
		AlertCircle,
		ArrowLeft,
		ArrowRight,
		Check,
		CircleCheck,
		CircleX,
		FileSpreadsheet,
		LoaderCircle
	} from '@lucide/svelte';
	import Button from '#lib/components/ui/button/button.svelte';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import { get, post } from '#lib/api.js';
	import type { CustomTableField } from '../../custom-table-fields/custom-table-field-type';

	type FieldError = { field_uuid: string | null; field_name: string | null; message: string };
	type PreviewRow = {
		row_number: number;
		valid: boolean;
		values: Record<string, unknown>;
		errors: FieldError[];
	};
	type Preview = {
		table_uuid: string;
		total_rows: number;
		valid_rows: number;
		invalid_rows: number;
		rows: PreviewRow[];
	};
	type ExecutionRow = {
		row_number: number;
		success: boolean;
		record_id: unknown | null;
		error: string | null;
	};
	type Execution = {
		table_uuid: string;
		total_rows: number;
		imported_rows: number;
		failed_rows: number;
		rows: ExecutionRow[];
	};

	let {
		open = $bindable(false),
		table_uuid,
		onComplete = () => {}
	}: {
		open?: boolean;
		table_uuid: string;
		onComplete?: (result: Execution) => void;
	} = $props();

	const steps = ['Fichier', 'Correspondance', 'Simulation', 'Validation'];
	const managedTypes = new Set(['created_at', 'updated_at', 'calculation']);

	let step = $state(0);
	let fields = $state<CustomTableField[]>([]);
	let fieldsLoading = $state(false);
	let selectedFile = $state<File | null>(null);
	let isDraggingFile = $state(false);
	let csvContent = $state('');
	let headers = $state<string[]>([]);
	let delimiterChoice = $state<'auto' | ',' | ';'>('auto');
	let bindings = $state<Record<string, string>>({});
	let matchField = $state('');
	let preview = $state<Preview | null>(null);
	let execution = $state<Execution | null>(null);
	let loading = $state(false);
	let error = $state('');
	let fieldsRequestId = 0;

	const importableFields = $derived(fields.filter((field) => !managedTypes.has(field.field_type)));
	const requiredFields = $derived(
		importableFields.filter((field) => field.is_required && field.field_type !== 'id')
	);
	const boundUuids = $derived(Object.values(bindings).filter(Boolean));
	const matchableFields = $derived(
		importableFields.filter((field) => field.is_unique === true && boundUuids.includes(field.uuid))
	);
	const missingRequired = $derived(
		requiredFields.filter((field) => !boundUuids.includes(field.uuid))
	);
	const canPreview = $derived(boundUuids.length > 0 && missingRequired.length === 0);
	const previewCreated = $derived(
		preview?.rows.filter((row) => row.valid && row.operation !== 'update').length ?? 0
	);
	const previewUpdated = $derived(
		preview?.rows.filter((row) => row.valid && row.operation === 'update').length ?? 0
	);
	const previewErrors = $derived(preview?.rows.filter((row) => !row.valid).length ?? 0);
	const delimiter = $derived(
		delimiterChoice === 'auto' ? detectDelimiter(csvContent) : delimiterChoice
	);

	$effect(() => {
		const isOpen = open;
		const currentTableUuid = table_uuid;
		if (!isOpen || !currentTableUuid) return;

		const requestId = ++fieldsRequestId;
		fieldsLoading = true;
		error = '';
		get('/custom-tables/' + encodeURIComponent(currentTableUuid) + '/fields')
			.then((response: unknown) => {
				if (requestId !== fieldsRequestId) return;
				if (!Array.isArray(response)) throw new Error('La liste des champs reçue est invalide.');
				fields = response.filter(
					(field): field is CustomTableField =>
						typeof field === 'object' &&
						field !== null &&
						typeof field.uuid === 'string' &&
						typeof field.name === 'string' &&
						typeof field.field_type === 'string'
				);
			})
			.catch((requestError: unknown) => {
				if (requestId === fieldsRequestId)
					error = getErrorMessage(requestError, 'Impossible de charger les champs de cette table.');
			})
			.finally(() => {
				if (requestId === fieldsRequestId) fieldsLoading = false;
			});

		return () => {
			if (requestId === fieldsRequestId) fieldsRequestId++;
		};
	});

	function isObject(value: unknown): value is Record<string, unknown> {
		return typeof value === 'object' && value !== null;
	}

	function getErrorMessage(requestError: unknown, fallback: string): string {
		if (
			isObject(requestError) &&
			isObject(requestError.response) &&
			isObject(requestError.response.data)
		) {
			const data = requestError.response.data;
			if (typeof data.error === 'string') return data.error;
			if (typeof data.message === 'string') return data.message;
		}
		return requestError instanceof Error && requestError.message ? requestError.message : fallback;
	}

	function detectDelimiter(content: string): ',' | ';' {
		const line = content.split(/\r?\n/, 1)[0] ?? '';
		let commas = 0;
		let semicolons = 0;
		let quoted = false;
		for (let index = 0; index < line.length; index++) {
			const character = line[index];
			if (character === '"') {
				if (quoted && line[index + 1] === '"') index++;
				else quoted = !quoted;
			} else if (!quoted && character === ',') commas++;
			else if (!quoted && character === ';') semicolons++;
		}
		return semicolons >= commas ? ';' : ',';
	}

	function parseHeader(content: string, separator: string): string[] {
		const source = content.replace(/^\uFEFF/, '');
		const values: string[] = [];
		let value = '';
		let quoted = false;
		for (let index = 0; index < source.length; index++) {
			const character = source[index];
			if (character === '"') {
				if (quoted && source[index + 1] === '"') {
					value += '"';
					index++;
				} else quoted = !quoted;
			} else if (!quoted && character === separator) {
				values.push(value.trim());
				value = '';
			} else if (!quoted && (character === '\n' || character === '\r')) {
				if (character === '\r' && source[index + 1] === '\n') index++;
				values.push(value.trim());
				return values;
			} else value += character;
		}
		values.push(value.trim());
		return values;
	}

	function normalizeName(value: string): string {
		return value
			.normalize('NFD')
			.replace(/[\u0300-\u036f]/g, '')
			.toLowerCase()
			.replace(/[^a-z0-9]+/g, '_')
			.replace(/^_+|_+$/g, '');
	}

	function suggestBindings(csvHeaders: string[]): Record<string, string> {
		const result: Record<string, string> = {};
		for (const header of csvHeaders) {
			const normalized = normalizeName(header);
			const match = importableFields.find(
				(field) => normalizeName(field.name) === normalized || field.normalized_name === normalized
			);
			if (match && !Object.values(result).includes(match.uuid)) result[header] = match.uuid;
		}
		return result;
	}

	async function handleFileChange(event: Event) {
		const file = (event.currentTarget as HTMLInputElement).files?.[0] ?? null;
		if (file) await loadSelectedFile(file);
	}

	async function loadSelectedFile(file: File) {
		if (!file.name.toLowerCase().endsWith('.csv') && file.type !== 'text/csv') {
			error = 'Veuillez sélectionner un fichier CSV.';
			return;
		}
		try {
			const content = await file.text();
			const parsedHeaders = parseHeader(
				content,
				delimiterChoice === 'auto' ? detectDelimiter(content) : delimiterChoice
			);
			if (parsedHeaders.length === 0 || parsedHeaders.some((header) => !header))
				throw new Error('Chaque colonne du CSV doit avoir un en-tête.');
			if (new Set(parsedHeaders).size !== parsedHeaders.length)
				throw new Error('Le fichier contient des en-têtes de colonnes en double.');
			selectedFile = file;
			csvContent = content;
			headers = parsedHeaders;
			bindings = suggestBindings(parsedHeaders);
			preview = null;
			execution = null;
			error = '';
			step = 1;
		} catch (fileError) {
			error = getErrorMessage(fileError, 'Impossible de lire ce fichier CSV.');
			selectedFile = null;
			csvContent = '';
			headers = [];
		}
	}

	function handleFileDragOver(event: DragEvent) {
		event.preventDefault();
		isDraggingFile = true;
	}

	function handleFileDragLeave(event: DragEvent) {
		event.preventDefault();
		const currentTarget = event.currentTarget as HTMLElement;
		if (event.relatedTarget instanceof Node && currentTarget.contains(event.relatedTarget)) return;
		isDraggingFile = false;
	}

	function handleFileDrop(event: DragEvent) {
		event.preventDefault();
		isDraggingFile = false;
		const file = event.dataTransfer?.files?.[0];
		if (file) void loadSelectedFile(file);
	}

	function updateDelimiter(value: string) {
		if (value !== 'auto' && value !== ',' && value !== ';') return;
		delimiterChoice = value;
		if (!csvContent) return;
		const parsedHeaders = parseHeader(
			csvContent,
			value === 'auto' ? detectDelimiter(csvContent) : value
		);
		if (new Set(parsedHeaders).size !== parsedHeaders.length) {
			error = 'Ce séparateur produit des en-têtes en double.';
			return;
		}
		headers = parsedHeaders;
		bindings = suggestBindings(parsedHeaders);
		preview = null;
		error = '';
	}

	function updateBinding(header: string, fieldUuid: string) {
		const next = { ...bindings };
		if (fieldUuid) next[header] = fieldUuid;
		else delete next[header];
		bindings = next;
		if (matchField && !Object.values(next).includes(matchField)) matchField = '';
		preview = null;
		error = '';
	}

	function optionsForHeader(header: string): CustomTableField[] {
		return importableFields.filter(
			(field) => field.uuid === bindings[header] || !boundUuids.includes(field.uuid)
		);
	}

	function buildFormData(): FormData {
		if (!selectedFile) throw new Error('Sélectionnez un fichier CSV.');
		const formData = new FormData();
		formData.append('file', selectedFile, selectedFile.name);
		formData.append(
			'bindings',
			JSON.stringify(
				Object.fromEntries(Object.entries(bindings).filter((entry) => Boolean(entry[1])))
			)
		);
		if (delimiterChoice !== 'auto') formData.append('delimiter', delimiterChoice);
		if (matchField) formData.append('match_field', matchField);
		return formData;
	}

	async function runPreview() {
		if (!canPreview || loading) return;
		loading = true;
		error = '';
		try {
			const result = (await post(
				'/custom-tables/' + encodeURIComponent(table_uuid) + '/imports/preview',
				buildFormData(),
				{ headers: { 'Content-Type': 'multipart/form-data' } }
			)) as Preview;
			if (!result || !Array.isArray(result.rows))
				throw new Error('La réponse de simulation est invalide.');
			preview = result;
			execution = null;
			step = 2;
		} catch (requestError) {
			error = getErrorMessage(requestError, 'La simulation de l’import a échoué.');
		} finally {
			loading = false;
		}
	}

	async function executeImport() {
		if (!preview || preview.valid_rows === 0 || loading) return;
		loading = true;
		error = '';
		try {
			const result = (await post(
				'/custom-tables/' + encodeURIComponent(table_uuid) + '/imports/execute',
				buildFormData(),
				{ headers: { 'Content-Type': 'multipart/form-data' } }
			)) as Execution;
			if (!result || !Array.isArray(result.rows))
				throw new Error('La réponse de l’import est invalide.');
			execution = result;
			step = 3;
			onComplete(result);
		} catch (requestError) {
			error = getErrorMessage(requestError, 'L’import a échoué.');
		} finally {
			loading = false;
		}
	}

	function goBack() {
		if (loading) return;
		if (step === 2) {
			step = 1;
			preview = null;
		} else if (step === 1) step = 0;
		else if (step === 3 && !execution) step = 2;
	}

	function resetImport() {
		step = 0;
		selectedFile = null;
		isDraggingFile = false;
		csvContent = '';
		headers = [];
		delimiterChoice = 'auto';
		bindings = {};
		matchField = '';
		preview = null;
		execution = null;
		error = '';
		loading = false;
	}

	function closeDialog() {
		if (loading) return;
		open = false;
		resetImport();
	}

	function displayValue(value: unknown): string {
		if (value == null) return '—';
		return typeof value === 'object' ? JSON.stringify(value) : String(value);
	}
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="flex max-h-[90vh] w-full flex-col overflow-hidden sm:max-w-4xl">
		<Dialog.Header>
			<Dialog.Title>Importer des données CSV</Dialog.Title>
			<Dialog.Description
				>Importez plusieurs enregistrements dans cette table en vérifiant les données avant leur
				création.</Dialog.Description
			>
		</Dialog.Header>

		<div class="grid grid-cols-4 gap-2 border-b border-border pb-4">
			{#each steps as label, index}
				<div class="flex min-w-0 items-center gap-2">
					<div
						class="flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-medium {index <
						step
							? 'bg-primary text-primary-foreground'
							: index === step
								? 'border-2 border-primary text-primary'
								: 'bg-muted text-muted-foreground'}"
					>
						{#if index < step}<Check class="size-3.5" />{:else}{index + 1}{/if}
					</div>
					<span
						class="truncate text-xs {index === step
							? 'font-semibold text-foreground'
							: 'text-muted-foreground'}">{label}</span
					>
				</div>
			{/each}
		</div>

		<div class="min-h-0 flex-1 overflow-y-auto py-4">
			{#if error}
				<div
					class="mb-4 flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
					role="alert"
				>
					<AlertCircle class="mt-0.5 size-4 shrink-0" /><span>{error}</span>
				</div>
			{/if}

			{#if step === 0}
				<div class="mx-auto flex max-w-xl flex-col items-center gap-4 py-8 text-center">
					<div class="flex size-14 items-center justify-center rounded-xl bg-muted">
						<FileSpreadsheet class="size-7 text-muted-foreground" />
					</div>
					<div class="space-y-1">
						<h3 class="font-medium">Sélectionnez votre fichier CSV</h3>
						<p class="text-sm text-muted-foreground">
							La première ligne doit contenir les noms des colonnes. Les fichiers CSV avec
							séparateur virgule ou point-virgule sont acceptés.
						</p>
					</div>
					<div class="w-full max-w-md space-y-2 text-left">
						<label
							for="csv-import-file"
							class="group relative flex min-h-36 cursor-pointer flex-col items-center justify-center gap-2 overflow-hidden rounded-xl border-2 border-dashed p-5 text-center transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring has-[:focus-visible]:ring-offset-2 {isDraggingFile ? 'border-primary bg-primary/10' : 'border-border bg-muted/20 hover:border-primary/60 hover:bg-primary/5'} {fieldsLoading ? 'pointer-events-none opacity-50' : ''}"
							ondragover={handleFileDragOver}
							ondragleave={handleFileDragLeave}
							ondrop={handleFileDrop}
						>
							<input
								id="csv-import-file"
								class="absolute inset-0 size-full cursor-pointer opacity-0"
								type="file"
								accept=".csv,text/csv"
								onchange={handleFileChange}
								disabled={fieldsLoading}
							/>
							<div class="flex size-11 items-center justify-center rounded-xl bg-background text-muted-foreground shadow-sm transition-colors group-hover:text-primary">
								<FileSpreadsheet class="size-5" />
							</div>
							<div class="space-y-1">
								<p class="text-sm font-medium">{isDraggingFile ? 'Déposez votre fichier ici' : selectedFile ? 'Changer de fichier CSV' : 'Glissez-déposez votre fichier CSV'}</p>
								<p class="text-xs text-muted-foreground">ou cliquez pour parcourir vos fichiers</p>
							</div>
							<span class="rounded-md border border-border bg-background px-2 py-1 text-[11px] text-muted-foreground">.csv · Virgule ou point-virgule</span>
						</label>
						{#if fieldsLoading}
							<p class="text-xs text-muted-foreground">Chargement des champs de la table...</p>
						{/if}
						{#if selectedFile}
							<div class="flex items-center gap-2 rounded-lg border border-primary/20 bg-primary/5 p-3 text-sm">
								<FileSpreadsheet class="size-4 shrink-0 text-primary" />
								<span class="min-w-0 flex-1 truncate font-medium">{selectedFile.name}</span>
								<span class="shrink-0 text-xs text-muted-foreground">{headers.length} colonnes</span>
							</div>
						{/if}
					</div>
				</div>
			{:else if step === 1}
				<div class="space-y-4">
					<div class="flex flex-wrap items-center justify-between gap-3">
						<div>
							<h3 class="font-medium">Associer les colonnes aux champs</h3>
							<p class="text-sm text-muted-foreground">
								Indiquez dans quel champ Tabler chaque colonne du fichier doit être importée.
							</p>
						</div>
						<div class="w-44 space-y-1">
							<label for="csv-delimiter" class="text-xs font-medium text-muted-foreground"
								>Séparateur CSV</label
							>
							<select
								id="csv-delimiter"
								class="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
								value={delimiterChoice}
								onchange={(event) =>
									updateDelimiter((event.currentTarget as HTMLSelectElement).value)}
							>
								<option value="auto"
									>Automatique ({delimiter === ';' ? 'point-virgule' : 'virgule'})</option
								><option value=",">Virgule (,)</option><option value=";">Point-virgule (;)</option>
							</select>
						</div>
					</div>
					<div class="flex flex-wrap gap-3 text-xs text-muted-foreground">
						<span>{headers.length} colonnes détectées</span><span
							>{boundUuids.length} champs associés</span
						><span>{missingRequired.length} champ(s) obligatoire(s) restant(s)</span>
					</div>
					<div class="overflow-hidden rounded-lg border border-border">
						<div
							class="grid grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] gap-3 bg-muted/50 px-3 py-2 text-xs font-medium text-muted-foreground"
						>
							<span>Colonne du fichier</span><span>Champ Tabler</span>
						</div>
						<div class="divide-y divide-border">
							{#each headers as header (header)}
								<div
									class="grid grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] items-center gap-3 px-3 py-2.5"
								>
									<div class="min-w-0">
										<p class="truncate text-sm font-medium" title={header}>{header}</p>
										<p class="text-xs text-muted-foreground">
											{bindings[header]
												? 'Association détectée ou sélectionnée'
												: 'Aucun champ associé'}
										</p>
									</div>
									<select
										class="h-9 w-full min-w-0 rounded-md border border-input bg-background px-2 text-sm"
										value={bindings[header] ?? ''}
										onchange={(event) =>
											updateBinding(header, (event.currentTarget as HTMLSelectElement).value)}
									>
										<option value="">Ne pas importer</option>
										{#each optionsForHeader(header) as field (field.uuid)}
											<option value={field.uuid}
												>{field.name} ({field.field_type})</option
											>
										{/each}
									</select>
								</div>
							{/each}
						</div>
					</div>
					<div class="space-y-2 rounded-lg border border-border p-3">
						<div class="space-y-1">
							<label for="csv-match-field" class="text-sm font-medium">Champ unique d’identification (facultatif)</label>
							<p class="text-xs text-muted-foreground">Sélectionnez un champ unique déjà associé à une colonne du fichier pour activer la mise à jour des enregistrements existants.</p>
						</div>
						<select
							id="csv-match-field"
							class="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
							value={matchField}
							onchange={(event) => {
								matchField = (event.currentTarget as HTMLSelectElement).value;
								preview = null;
								error = '';
							}}
						>
							<option value="">Aucun — créer tous les enregistrements</option>
							{#each matchableFields as field (field.uuid)}
								<option value={field.uuid}>{field.name}</option>
							{/each}
						</select>
						<div class="flex items-start gap-2 rounded-md border border-blue-500/20 bg-blue-500/5 p-3 text-xs text-muted-foreground">
							<CircleCheck class="mt-0.5 size-4 shrink-0 text-blue-600" />
							<p>Si un champ est sélectionné, Tabler compare sa valeur dans chaque ligne importée avec les enregistrements existants. Lorsqu’une valeur correspond (par exemple un ID), l’enregistrement existant est modifié au lieu d’en créer un nouveau. Si aucune correspondance n’est trouvée, un nouvel enregistrement est créé.</p>
						</div>
						{#if matchableFields.length === 0}
							<p class="text-xs text-muted-foreground">Aucun champ unique n’est actuellement associé à une colonne.</p>
						{/if}
					</div>
					{#if missingRequired.length > 0}
						<div class="rounded-md border border-amber-500/30 bg-amber-500/5 p-3 text-sm">
							<p class="font-medium">Des champs obligatoires ne sont pas associés</p>
							<p class="mt-1 text-muted-foreground">
								{missingRequired.map((field) => field.name).join(', ')}
							</p>
						</div>
					{/if}
				</div>
			{:else if step === 2 && preview}
				<div class="space-y-4">
					<div>
						<h3 class="font-medium">Résultat de la simulation</h3>
						<p class="text-sm text-muted-foreground">
							Aucune donnée n’a encore été modifiée. Vérifiez les créations et mises à jour prévues avant de lancer l’import.
						</p>
					</div>
					<div class="grid grid-cols-3 gap-2">
						<div class="rounded-lg border border-sky-500/30 p-3">
							<p class="text-xs text-muted-foreground">Mis à jour</p>
							<p class="mt-1 text-2xl font-semibold text-sky-600 tabular-nums">{previewUpdated}</p>
						</div>
						<div class="rounded-lg border border-emerald-500/30 p-3">
							<p class="text-xs text-muted-foreground">Créés</p>
							<p class="mt-1 text-2xl font-semibold text-emerald-600 tabular-nums">{previewCreated}</p>
						</div>
						<div class="rounded-lg border border-destructive/30 p-3">
							<p class="text-xs text-muted-foreground">Avec erreur</p>
							<p class="mt-1 text-2xl font-semibold text-destructive tabular-nums">{previewErrors}</p>
						</div>
					</div>
					<div class="space-y-2">
						<div class="flex items-center justify-between">
							<h4 class="text-sm font-medium">Détail des lignes</h4>
							<span class="text-xs text-muted-foreground">20 premières lignes</span>
						</div>
						<div class="max-h-80 space-y-2 overflow-y-auto">
							{#each preview.rows.slice(0, 20) as row (row.row_number)}
								<div class="rounded-lg border border-border p-3">
									<div class="flex items-center gap-2">
										{#if row.valid}<CircleCheck class="size-4 shrink-0 text-emerald-600" /><span
												class="text-sm font-medium">Ligne {row.row_number}</span
											><span class="ml-auto rounded-full px-2 py-0.5 text-xs font-medium {row.operation === 'update' ? 'bg-sky-500/10 text-sky-600' : 'bg-emerald-500/10 text-emerald-600'}">{row.operation === 'update' ? 'Mise à jour' : 'Création'}</span>
										{:else}<CircleX class="size-4 shrink-0 text-destructive" /><span
												class="text-sm font-medium">Ligne {row.row_number}</span
											><span class="ml-auto text-xs text-destructive"
												>{row.errors.length} erreur(s)</span
											>{/if}
									</div>
									<div class="mt-2 grid grid-cols-2 gap-x-4 gap-y-1">
										{#each importableFields.filter( (field) => boundUuids.includes(field.uuid) ) as field (field.uuid)}
											<div class="min-w-0 text-xs">
												<span class="text-muted-foreground">{field.name} :</span>
												<span class="break-words"
													>{displayValue(row.values[field.normalized_name])}</span
												>
											</div>
										{/each}
									</div>
									{#if row.errors.length > 0}
										<ul class="mt-2 space-y-1 border-t border-border pt-2">
											{#each row.errors as rowError, index (row.row_number + '-' + index)}
												<li class="text-xs text-destructive">
													{#if rowError.field_name}{rowError.field_name}:
													{/if}{rowError.message}
												</li>
											{/each}
										</ul>
									{/if}
								</div>
							{/each}
						</div>
					</div>
				</div>
			{:else if step === 3}
				{#if execution}
					<div class="flex flex-col items-center gap-4 py-6 text-center">
						<div
							class="flex size-14 items-center justify-center rounded-full {execution.failed_rows ===
							0
								? 'bg-emerald-500/10 text-emerald-600'
								: 'bg-amber-500/10 text-amber-600'}"
						>
							{#if execution.failed_rows === 0}<CircleCheck class="size-7" />{:else}<AlertCircle
									class="size-7"
								/>{/if}
						</div>
						<div class="space-y-1">
							<h3 class="text-lg font-semibold">Import terminé</h3>
							<p class="text-sm text-muted-foreground">
								{execution.imported_rows} enregistrement(s) importé(s) sur {execution.total_rows}.
							</p>
						</div>
						<div class="grid w-full max-w-sm grid-cols-2 gap-3 text-left">
							<div class="rounded-lg border border-emerald-500/30 p-3">
								<p class="text-xs text-muted-foreground">Importés</p>
								<p class="text-2xl font-semibold text-emerald-600">{execution.imported_rows}</p>
							</div>
							<div class="rounded-lg border border-destructive/30 p-3">
								<p class="text-xs text-muted-foreground">Échecs</p>
								<p class="text-2xl font-semibold text-destructive">{execution.failed_rows}</p>
							</div>
						</div>
						{#if execution.failed_rows > 0}
							<div class="w-full space-y-2 text-left">
								<h4 class="text-sm font-medium">Lignes non importées</h4>
								<div class="max-h-48 space-y-2 overflow-y-auto">
									{#each execution.rows.filter((row) => !row.success) as row (row.row_number)}
										<div class="rounded-md border border-border p-2 text-xs">
											<p class="font-medium">Ligne {row.row_number}</p>
											<p class="mt-1 text-destructive">{row.error ?? 'Erreur inconnue'}</p>
										</div>
									{/each}
								</div>
							</div>
						{/if}
					</div>
				{:else if preview}
					<div class="mx-auto flex max-w-xl flex-col items-center gap-4 py-8 text-center">
						<div
							class="flex size-14 items-center justify-center rounded-full bg-primary/10 text-primary"
						>
							<Check class="size-7" />
						</div>
						<div class="space-y-1">
							<h3 class="text-lg font-semibold">Prêt à importer</h3>
							<p class="text-sm text-muted-foreground">
								Vérifiez le récapitulatif, puis confirmez la création des enregistrements valides.
							</p>
						</div>
						<div class="grid w-full grid-cols-3 gap-2 text-left">
							<div class="rounded-lg border border-border p-3">
								<p class="text-xs text-muted-foreground">Total</p>
								<p class="text-2xl font-semibold">{preview.total_rows}</p>
							</div>
							<div class="rounded-lg border border-emerald-500/30 p-3">
								<p class="text-xs text-muted-foreground">À importer</p>
								<p class="text-2xl font-semibold text-emerald-600">{preview.valid_rows}</p>
							</div>
							<div class="rounded-lg border border-destructive/30 p-3">
								<p class="text-xs text-muted-foreground">Ignorées</p>
								<p class="text-2xl font-semibold text-destructive">{preview.invalid_rows}</p>
							</div>
						</div>
						{#if preview.invalid_rows > 0}
							<p class="text-xs text-muted-foreground">
								Les lignes en erreur ne seront pas importées. Seules les lignes valides seront
								traitées.
							</p>
						{/if}
					</div>
				{/if}
			{/if}
		</div>

		<Dialog.Footer class="flex-row items-center justify-between border-t border-border pt-4">
			<div>
				{#if step > 0 && (step < 3 || (step === 3 && !execution))}<Button
						variant="outline"
						disabled={loading}
						onclick={goBack}><ArrowLeft class="mr-2 size-4" />Retour</Button
					>{/if}
			</div>
			<div class="flex items-center gap-2">
				{#if step < 2}<Button variant="outline" disabled={loading} onclick={closeDialog}
						>Annuler</Button
					>{/if}
				{#if step === 1}
					<Button disabled={!canPreview || loading} onclick={runPreview}>
						{#if loading}<LoaderCircle
								class="mr-2 size-4 animate-spin"
							/>Simulation...{:else}Simuler<ArrowRight class="ml-2 size-4" />{/if}
					</Button>
				{:else if step === 2}
					<Button variant="outline" disabled={loading} onclick={() => (step = 1)}
						>Modifier les associations</Button
					>
					<Button disabled={!preview || loading} onclick={() => (step = 3)}
						>Continuer vers la validation<ArrowRight class="ml-2 size-4" /></Button
					>
				{:else if step === 3 && execution}
					<Button onclick={closeDialog}>Terminer</Button>
				{:else if step === 3}
					<Button variant="outline" disabled={loading} onclick={() => (step = 2)}
						>Revoir la simulation</Button
					>
					<Button
						disabled={!preview || preview.valid_rows === 0 || loading}
						onclick={executeImport}
					>
						{#if loading}<LoaderCircle class="mr-2 size-4 animate-spin" />Import...{:else}Confirmer
							l’import ({preview?.valid_rows ?? 0})<Check class="ml-2 size-4" />{/if}
					</Button>
				{:else}
					<Button
						disabled={!selectedFile || fieldsLoading || fields.length === 0}
						onclick={() => (step = 1)}>Continuer<ArrowRight class="ml-2 size-4" /></Button
					>
				{/if}
			</div>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>
