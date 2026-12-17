<script lang="ts">
	import ChevronDown from '@lucide/svelte/icons/chevron-down';
	import Button from '#lib/components/ui/button/button.svelte';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';
	import type { RecordViewComponentEditorProps } from '../types';

	let { component, compatibleFields, onChange }: RecordViewComponentEditorProps = $props();
	let field = $derived(
		component.type === 'field_value'
			? compatibleFields.find((candidate) => candidate.uuid === component.field_uuid)
			: undefined
	);
</script>

{#if component.type === 'field_value'}
	<DropdownMenu.Root>
		<DropdownMenu.Trigger>
			{#snippet child({ props })}
				<Button {...props} variant="outline" size="xs" class="w-full min-w-0 justify-between">
					<span class="min-w-0 truncate">{field?.name ?? 'Champ supprimé'}</span>
					<ChevronDown class="size-3 shrink-0" />
				</Button>
			{/snippet}
		</DropdownMenu.Trigger>
		<DropdownMenu.Content align="start" class="max-h-64 overflow-y-auto">
			{#each compatibleFields as option (option.uuid)}
				<DropdownMenu.Item onclick={() => onChange({ ...component, field_uuid: option.uuid })}>
					{option.name}
				</DropdownMenu.Item>
			{/each}
		</DropdownMenu.Content>
	</DropdownMenu.Root>
{/if}
