<script lang="ts">
	import { Download, File as FileIcon } from '@lucide/svelte';
	import { api } from '#lib/api';
	import type { FileFieldConfig, FileFieldValue } from '../types';
	let { value }: { value: FileFieldValue; config: FileFieldConfig } = $props();
	const baseUrl = api.defaults.baseURL ?? '';
</script>

{#if value}
	<a class="text-foreground hover:text-primary inline-flex min-w-0 items-center gap-2 text-sm underline-offset-4 hover:underline" href={`${baseUrl}/files/${value}/download`}>
		<FileIcon class="size-4 shrink-0" />
		<span class="truncate">Fichier joint</span>
		<Download class="size-3.5 shrink-0" />
	</a>
{:else}
	<span class="text-muted-foreground text-sm">—</span>
{/if}
