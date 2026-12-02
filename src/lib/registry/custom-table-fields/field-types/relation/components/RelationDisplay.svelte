<script lang="ts">
	import { LoaderCircle } from '@lucide/svelte';
	import CustomTableRecordCard from '#lib/registry/custom-tables/components/custom-table-record-card.svelte';
	import { get } from '#lib/api.js';
	import type { RelationFieldConfig, RelationFieldValue } from '../types';

	type RelationRecord = {
		id: string | number;
		table_uuid: string;
		values: Record<string, unknown>;
	};

	let { value, config }: { value: RelationFieldValue; config: RelationFieldConfig } = $props();

	let record = $state<RelationRecord | null>(null);
	let loading = $state(false);
	let error = $state('');

	function isObject(value: unknown): value is Record<string, unknown> {
		return typeof value === 'object' && value !== null && !Array.isArray(value);
	}

	function isRelationRecord(value: unknown): value is RelationRecord {
		return (
			isObject(value) &&
			(typeof value.id === 'string' || typeof value.id === 'number') &&
			typeof value.table_uuid === 'string' &&
			isObject(value.values)
		);
	}

	function errorMessage(error: unknown) {
		if (error instanceof Error && error.message) return error.message;
		if (isObject(error) && isObject(error.response) && isObject(error.response.data)) {
			const message = error.response.data.error;
			if (typeof message === 'string') return message;
		}

		return 'Impossible de charger l’entrée liée.';
	}

	$effect(() => {
		const selectedValue = value;
		const tableUuid = config.table_uuid;

		if (selectedValue == null || !tableUuid) {
			record = null;
			loading = false;
			error = '';
			return;
		}

		let cancelled = false;
		record = null;
		loading = true;
		error = '';

		get(
			`/custom-tables/${encodeURIComponent(tableUuid)}/records/${encodeURIComponent(String(selectedValue))}`
		)
			.then((response: unknown) => {
				if (cancelled) return;
				if (!isRelationRecord(response)) throw new Error('L’entrée liée est invalide.');
				record = response;
			})
			.catch((requestError: unknown) => {
				if (!cancelled) error = errorMessage(requestError);
			})
			.finally(() => {
				if (!cancelled) loading = false;
			});

		return () => {
			cancelled = true;
		};
	});
</script>

{#if value != null}
	{#if record}
		<CustomTableRecordCard tableUuid={config.table_uuid} {record} />
	{:else if loading}
		<span
			class="inline-flex items-center gap-1 text-[11px] font-light text-muted-foreground"
			role="status"
		>
			<LoaderCircle class="size-3 animate-spin" aria-hidden="true" />
			Chargement...
		</span>
	{:else if error}
		<span class="text-[11px] text-destructive" role="alert" title={error}>Entrée #{value}</span>
	{:else}
		<span class="text-[11px] text-muted-foreground">Entrée #{value}</span>
	{/if}
{/if}
