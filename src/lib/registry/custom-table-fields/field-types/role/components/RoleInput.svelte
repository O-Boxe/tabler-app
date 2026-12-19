<script lang="ts">
	import type { RoleFieldConfig, RoleFieldValue } from '../types';
	import { roles as rolesRegistry } from '#lib/registry/roles/roles-registry.ts';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { Check, ChevronDown } from '@lucide/svelte';

	let {
		value,
		config,
		onChange,
		required = false
	}: {
		value: RoleFieldValue;
		config: RoleFieldConfig;
		onChange: (value: RoleFieldValue) => void;
		required?: boolean;
	} = $props();

	// const rolePicker = getContext<RolePickerContext | undefined>(RELATION_PICKER_CONTEXT);
	const roles = rolesRegistry.selectAll();
	const relatedRole = $derived(rolesRegistry.get(config.role_uuid));

	const allRoles = $derived($roles?.map((el) => ({ value: el.uuid, label: el.name })));
	let open = $state(false);

    
	// let pickerOpen = $state(false);
	// let selectedRecord = $state<RoleRecord | null>(null);
	// let selectedRecordError = $state('');
</script>
<div class="flex min-w-0 max-w-full overflow-hidden items-center gap-1 p-1">
	<DropdownMenu.Root bind:open>
		<DropdownMenu.Trigger>
			{#snippet child({ props })}
				<Button class="h-auto min-h-6 w-full min-w-0 justify-between rounded-sm px-1 py-1" {...props} size="xs" variant="outline">
                    {#if value}
                        {@const role = allRoles.find(el=>el.value === value as string)}
                        {role?.label}
                    {:else}
                        <span class="truncate">Selectionné un role</span>
                    {/if}
			        <ChevronDown class="size-3 shrink-0 text-muted-foreground/70" aria-hidden="true" />

                </Button>
			{/snippet}
		</DropdownMenu.Trigger>
		<DropdownMenu.Content align="start">
            <DropdownMenu.Label>Roles</DropdownMenu.Label>
            <DropdownMenu.RadioGroup value={value ?? ""}>
                {#if !required}
                    <DropdownMenu.RadioItem onSelect={(val)=>{onChange("")}} value={""}>Aucun</DropdownMenu.RadioItem>
                {/if}
                {#each allRoles as role (role.value)}
                    <DropdownMenu.RadioItem onSelect={(val)=>{onChange(role.value)}} value={role.value}>{role.label}</DropdownMenu.RadioItem>
                {/each}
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
