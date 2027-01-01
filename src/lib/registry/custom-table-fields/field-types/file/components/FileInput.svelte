<script lang="ts">
	import { Download, File as FileIcon, Trash2 } from '@lucide/svelte';
	import FileUpload from '$lib/components/file-upload.svelte';
	import { Button } from '$lib/components/ui/button';
	import { api } from '$lib/api';
	import type { FileFieldConfig, FileFieldValue } from '../types';
	import type { UploadedFile } from '$lib/services/files';

	let { value, onChange, config, required = false }: {
		value: FileFieldValue;
		config: FileFieldConfig;
		onChange: (value: FileFieldValue) => void;
		required?: boolean;
	} = $props();

	let uploaded = $state<UploadedFile | null>(null);
	let loading = $state(false);
	let error = $state('');
	const downloadBase = api.defaults.baseURL ?? '';

	async function loadMetadata(uuid: string) {
		loading = true;
		try {
			const response = await api.get<UploadedFile>(`/files/${uuid}`);
			uploaded = response.data;
			error = '';
		} catch (cause) {
			error = (cause as Error).message ?? 'Impossible de charger le fichier.';
		} finally {
			loading = false;
		}
	}

	$effect(() => {
		if (value) void loadMetadata(value);
		else uploaded = null;
	});

	function handleUploaded(file: UploadedFile) {
		uploaded = file;
		error = '';
		onChange(file.uuid);
	}
</script>

<div class="space-y-2">
	{#if value && (uploaded || loading)}
		<div class="bg-muted/40 flex items-center gap-3 rounded-md p-3">
			<FileIcon class="text-muted-foreground size-5 shrink-0" />
			<div class="min-w-0 flex-1">
				<p class="truncate text-sm font-medium">{uploaded?.filename ?? 'Chargement du fichier…'}</p>
				{#if uploaded}<p class="text-muted-foreground text-xs">{(uploaded.size_bytes / 1024).toFixed(1)} Ko</p>{/if}
			</div>
			{#if uploaded}
				<Button variant="ghost" size="icon-sm" href={`${downloadBase}/files/${value}/download`} aria-label="Télécharger le fichier">
					<Download class="size-4" />
				</Button>
			{/if}
			<Button variant="ghost" size="icon-sm" aria-label="Retirer le fichier" onclick={() => { onChange(null); uploaded = null; }}>
				<Trash2 class="size-4" />
			</Button>
		</div>
	{:else}
		<FileUpload onUploaded={handleUploaded} disabled={required && false} />
	{/if}
	{#if error}<p class="text-destructive text-xs" role="alert">{error}</p>{/if}
</div>
