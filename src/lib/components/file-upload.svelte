<script lang="ts">
	import { CloudUpload, File as FileIcon, LoaderCircle, X } from '@lucide/svelte';
	import { Button } from '#lib/components/ui/button';
	import { Progress } from '#lib/components/ui/progress';
	import { uploadFile, type UploadedFile } from '#lib/services/files';

	let {
		onUploaded,
		accept,
		disabled = false,
		maxSize = 25 * 1024 * 1024,
		label = 'Ajouter un fichier'
	}: {
		onUploaded: (file: UploadedFile) => void;
		accept?: string;
		disabled?: boolean;
		maxSize?: number;
		label?: string;
	} = $props();

	let inputElement: HTMLInputElement;
	let selectedFile = $state<File | null>(null);
	let progress = $state(0);
	let uploading = $state(false);
	let error = $state('');

	const formatSize = (size: number) => {
		if (size < 1024) return `${size} o`;
		if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} Ko`;
		return `${(size / (1024 * 1024)).toFixed(1)} Mo`;
	};

	function selectFile(file?: File) {
		if (!file) return;
		error = '';
		if (file.size > maxSize) {
			error = `Le fichier dépasse la limite de ${formatSize(maxSize)}.`;
			return;
		}
		selectedFile = file;
		progress = 0;
	}

	async function submit() {
		if (!selectedFile || uploading || disabled) return;
		uploading = true;
		error = '';
		try {
			const uploaded = await uploadFile(selectedFile, (value) => (progress = value));
			onUploaded(uploaded);
			selectedFile = null;
			progress = 0;
			if (inputElement) inputElement.value = '';
		} catch (cause) {
			error =
				(cause as { response?: { data?: { message?: string } }; message?: string }).response?.data
					?.message ??
				(cause as Error).message ??
				'Échec du téléversement.';
		} finally {
			uploading = false;
		}
	}

	function handleDrop(event: DragEvent) {
		event.preventDefault();
		if (!disabled && !uploading) selectFile(event.dataTransfer?.files?.[0]);
	}
</script>

<div class="space-y-3">
	<input
		bind:this={inputElement}
		class="hidden"
		type="file"
		{accept}
		disabled={disabled || uploading}
		onchange={(event) => selectFile(event.currentTarget.files?.[0])}
	/>

	{#if !selectedFile}
		<button
			type="button"
			disabled={disabled || uploading}
			class="border-muted-foreground/25 hover:border-primary hover:bg-muted/40 flex w-full flex-col items-center justify-center gap-2 rounded-lg border border-dashed px-5 py-7 text-center transition-colors disabled:cursor-not-allowed disabled:opacity-50"
			ondragover={(event) => event.preventDefault()}
			ondrop={handleDrop}
			onclick={() => inputElement?.click()}
		>
			<span class="bg-muted flex size-10 items-center justify-center rounded-full">
				<CloudUpload class="size-5" />
			</span>
			<span class="text-sm font-medium">{label}</span>
			<span class="text-muted-foreground text-xs">Glissez un fichier ici ou parcourez vos fichiers · 25 Mo max.</span>
		</button>
	{:else}
		<div class="bg-muted/40 flex items-center gap-3 rounded-lg p-3">
			<FileIcon class="text-muted-foreground size-5 shrink-0" />
			<div class="min-w-0 flex-1">
				<p class="truncate text-sm font-medium">{selectedFile.name}</p>
				<p class="text-muted-foreground text-xs">{formatSize(selectedFile.size)}</p>
			</div>
			{#if uploading}
				<LoaderCircle class="text-muted-foreground size-4 animate-spin" />
			{:else}
				<Button variant="ghost" size="icon-sm" aria-label="Retirer le fichier" onclick={() => (selectedFile = null)}>
					<X class="size-4" />
				</Button>
			{/if}
		</div>
		{#if uploading}
			<Progress value={progress} />
			<p class="text-muted-foreground text-xs">{progress}%</p>
		{:else}
			<Button size="sm" disabled={disabled} onclick={submit}>Téléverser</Button>
		{/if}
	{/if}

	{#if error}
		<p class="text-destructive text-sm" role="alert">{error}</p>
	{/if}
</div>
