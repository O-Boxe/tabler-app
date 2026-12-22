<script lang="ts">
	import type { RoleFieldConfig, RoleFieldValue } from '../types';
	import { roles as rolesRegistry } from '#lib/registry/roles/roles-registry.ts';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { Check, ChevronDown } from '@lucide/svelte';
	import * as Empty from '#lib/components/ui/empty/index.ts';

	let {
		value,
		config,
		onChange,
		required = false,
		table_uuid = null
	}: {
		value: RoleFieldValue;
		config: RoleFieldConfig;
		onChange: (value: RoleFieldValue) => void;
		required?: boolean;
		table_uuid?: string | null;
	} = $props();

	// const rolePicker = getContext<RolePickerContext | undefined>(RELATION_PICKER_CONTEXT);
	const roles = rolesRegistry.selectAll();
	const allowedRoles = $derived(($roles ?? []).filter((role) => role.table_uuid === table_uuid));

	const allRoles = $derived(allowedRoles?.map((el) => ({ value: el.uuid, label: el.name })));
	let open = $state(false);

	// let pickerOpen = $state(false);
	// let selectedRecord = $state<RoleRecord | null>(null);
	// let selectedRecordError = $state('');
</script>

<div class="flex max-w-full min-w-0 items-center gap-1 overflow-hidden p-1">
	<DropdownMenu.Root bind:open>
		<DropdownMenu.Trigger>
			{#snippet child({ props })}
				<Button
					class="h-auto min-h-6 w-full min-w-0 justify-between rounded-sm px-1 py-1"
					{...props}
					size="xs"
					variant="outline"
				>
					{#if value}
						{@const role = allRoles.find((el) => el.value === (value as string))}
						{role?.label ?? 'Introuvable !'}
					{:else}
						<span class="truncate">Selectionné un role</span>
					{/if}
					<ChevronDown class="size-3 shrink-0 text-muted-foreground/70" aria-hidden="true" />
				</Button>
			{/snippet}
		</DropdownMenu.Trigger>
		<DropdownMenu.Content align="start" class="w-64">
			<DropdownMenu.Label>Roles</DropdownMenu.Label>
			<DropdownMenu.RadioGroup value={value ?? ''}>
				{#if !required}
					<DropdownMenu.RadioItem
						onSelect={(val) => {
							onChange('');
						}}
						value={''}>Aucun</DropdownMenu.RadioItem
					>
					<DropdownMenu.Separator></DropdownMenu.Separator>
				{/if}
				{#if allRoles.length === 0}
					<Empty.Root class="bg-muted/30 p-2">
						<Empty.Header>
							<Empty.Title>Aucun role</Empty.Title>
							<Empty.Description class="max-w-xs text-pretty">
								Aucun role n'est compatible avec cette table !
							</Empty.Description>
						</Empty.Header>
					</Empty.Root>
				{:else}
					{#each allRoles as role (role.value)}
						<DropdownMenu.RadioItem
							onSelect={(val) => {
								onChange(role.value);
							}}
							value={role.value}>{role.label}</DropdownMenu.RadioItem
						>
					{/each}
				{/if}
			</DropdownMenu.RadioGroup>
		</DropdownMenu.Content>
	</DropdownMenu.Root>
	<!-- <Select.Root type="single" name="favoriteFruit" items={allRoles} bind:value>
		<Select.Trigger size="sm" class="w-full">
			<Select.Value placeholder="Selectionné un role" />
		</Select.Trigger>
		<Select.Content>
			<Select.Group>
				<Select.Label>Roles</Select.Label>
				{#each allRoles as role (role.value)}
					<Select.Item value={role.value} label={role.label}>
						{role.label}
					</Select.Item>
				{/each}
			</Select.Group>
		</Select.Content>
	</Select.Root> -->
</div>
