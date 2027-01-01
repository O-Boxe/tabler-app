<script lang="ts">
	import { Download, File as FileIcon, LoaderCircle, RefreshCw, Trash2, Upload } from '@lucide/svelte';
	import { api } from '#lib/api';
	import { uploadFile, type UploadedFile } from '#lib/services/files';
	import { Button } from '#lib/components/ui/button';
	import * as Popover from '#lib/components/ui/popover';
	import type { FileFieldConfig, FileFieldValue } from '../types';

	let { value, onChange, config, required = false }: {
		value: FileFieldValue;
		config: FileFieldConfig;
		onChange: (value: FileFieldValue) => void;
		required?: boolean;
	} = $props();

	let uploaded = $state<UploadedFile | null>(null);
	let loading = $state(false);
	let uploading = $state(false);
	let error = $state('');
	let fileInput: HTMLInputElement;
	const downloadBase = api.defaults.baseURL ?? '';

	const formatSize = (size: number) => {
		if (size < 1024) return `${size} o`;
		if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} Ko`;
		return `${(size / (1024 * 1024)).toFixed(1)} Mo`;
	};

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

	async function handleFileSelected(event: Event) {
		const file = (event.currentTarget as HTMLInputElement).files?.[0];
		if (!file || uploading) return;

		error = '';
		uploading = true;
		try {
			const result = await uploadFile(file);
			uploaded = result;
			onChange(result.uuid);
		} catch (cause) {
			error =
				(cause as { response?: { data?: { message?: string } }; message?: string }).response?.data
					?.message ??
				(cause as Error).message ??
				'Échec du téléversement.';
		} finally {
			uploading = false;
			if (fileInput) fileInput.value = '';
		}
	}

	function removeFile() {
		onChange(null);
		uploaded = null;
		error = '';
	}
</script>

<input
	bind:this={fileInput}
	class="hidden"
	type="file"
	disabled={uploading || loading}
	onchange={handleFileSelected}
/>

<div class="flex min-w-0 flex-col gap-1">
	{#if uploaded && value}
		<Popover.Root>
			<Popover.Trigger>
				<Button
					variant="outline"
					size="xs"
					class="h-7 max-w-full min-w-0 justify-start gap-1.5 px-2 text-xs font-normal"
					disabled={uploading || loading}
				>
					{#if uploading}
						<LoaderCircle class="size-3.5 shrink-0 animate-spin" />
					{:else}
						<FileIcon class="size-3.5 shrink-0" />
					{/if}
					<span class="truncate">{uploaded.filename}</span>
				</Button>
			</Popover.Trigger>
			<Popover.Content class="w-72 space-y-3" align="start">
				<div class="flex min-w-0 items-start gap-2">
					<div class="bg-muted flex size-8 shrink-0 items-center justify-center rounded-md">
						<FileIcon class="text-muted-foreground size-4" />
					</div>
					<div class="min-w-0 flex-1">
						<p class="truncate text-sm font-medium" title={uploaded.filename}>{uploaded.filename}</p>
						<p class="text-muted-foreground text-xs">{formatSize(uploaded.size_bytes)} · {uploaded.mime_type}</p>
					</div>
				</div>
				<div class="text-muted-foreground space-y-1 text-xs">
					<p>Ajouté le {new Date(uploaded.created_at).toLocaleString()}</p>
					<p class="break-all">ID : {uploaded.uuid}</p>
				</div>
				<div class="flex flex-wrap justify-end gap-1 border-t pt-2">
					<Button variant="ghost" size="xs" onclick={() => fileInput?.click()}>
						<RefreshCw class="mr-1 size-3.5" /> Remplacer
					</Button>
					<Button variant="ghost" size="xs" onclick={removeFile}>
						<Trash2 class="mr-1 size-3.5" /> Retirer
					</Button>
					<Button size="xs" onclick={() => window.open(`${downloadBase}/files/${value}/download`, '_blank', 'noopener')}>
						<Download class="mr-1 size-3.5" /> Télécharger
					</Button>
				</div>
			</Popover.Content>
		</Popover.Root>
	{:else}
		<Button
			variant="outline"
			size="xs"
			class="h-7 w-fit gap-1.5 px-2 text-xs"
			disabled={uploading || loading}
			onclick={() => fileInput?.click()}
		>
			{#if uploading || loading}
				<LoaderCircle class="size-3.5 animate-spin" />
			{:else}
				<Upload class="size-3.5" />
			{/if}
			{loading ? 'Chargement…' : uploading ? 'Envoi…' : 'Ajouter un fichier'}
		</Button>
	{/if}
	{#if error}
		<p class="text-destructive max-w-48 truncate text-xs" role="alert" title={error}>{error}</p>
	{/if}
</div>
