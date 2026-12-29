<script lang="ts">
	import { onMount } from 'svelte';
	import { Link2, Unlink2 } from '@lucide/svelte';
	import { get } from '#lib/api.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as ButtonGroup from '#lib/components/ui/button-group/index.js';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { constants } from '#lib/registry/constants/constant-registry.ts';
	import type { Constant } from '#lib/registry/constants/constant-type';
	import type { CustomFieldType } from '../custom-table-field-type';
	import { supportsFieldDefaultValue } from '../field-default-value';

	type ConstantGroup = { uuid: string; name: string };

	let {
		fieldType,
		tableUuid,
		config,
		onChange
	}: {
		fieldType: CustomFieldType<any, any>;
		tableUuid?: string | null;
		config: Record<string, unknown>;
		onChange: (config: Record<string, unknown>) => void;
	} = $props();

	const allConstants = constants.selectAll();
	let groups = $state<ConstantGroup[]>([]);
	let groupsLoading = $state(false);

	const supportsDefault = $derived(supportsFieldDefaultValue(fieldType.type));
	const compatibleConstants = $derived(
		($allConstants ?? []).filter((constant) => constant.field_type === fieldType.type)
	);
	const generalConstants = $derived(
		compatibleConstants.filter((constant) => !constant.group_uuid)
	);
	const groupedConstants = $derived(
		groups
			.map((group) => ({
				...group,
				constants: compatibleConstants.filter((constant) => constant.group_uuid === group.uuid)
			}))
			.filter((group) => group.constants.length > 0)
	);
	const linkedConstant = $derived(
		typeof config.constant_default_value === 'string'
			? compatibleConstants.find((constant) => constant.uuid === config.constant_default_value)
			: undefined
	);
	const hasCustomValue = $derived(
		!linkedConstant && (Object.hasOwn(config, 'default_value') || typeof config.constant_default_value === 'string')
	);

	onMount(async () => {
		groupsLoading = true;
		try {
			groups = (await get('/constant-groups')) ?? [];
		} catch {
			groups = [];
		} finally {
			groupsLoading = false;
		}
	});

	function updateDefaultValue(value: unknown) {
		const next = { ...config };
		delete next.constant_default_value;
		next.default_value = value ?? null;
		onChange(next);
	}

	function linkConstant(constant: Constant) {
		const next = { ...config };
		delete next.default_value;
		next.constant_default_value = constant.uuid;
		onChange(next);
	}

	function unlinkConstant() {
		const next = { ...config };
		delete next.constant_default_value;
		if (!Object.hasOwn(next, 'default_value')) next.default_value = null;
		onChange(next);
	}
</script>

{#if supportsDefault}
	<div class="space-y-2 border-t border-border pt-3">
		<div class="space-y-1">
			<p class="text-sm font-medium">Valeur par défaut</p>
			<p class="text-xs text-muted-foreground">
				Utilisée automatiquement lorsqu’une nouvelle entrée ne renseigne pas ce champ.
			</p>
		</div>

		<ButtonGroup.Root class="w-full">
			<div class="flex min-h-9 min-w-0 flex-1 items-center overflow-hidden rounded-l-md border border-input bg-background">
				{#if linkedConstant}
					<div class="flex min-w-0 flex-1 items-center gap-2 px-3 text-sm">
						<Link2 class="size-3.5 shrink-0 text-muted-foreground" />
						<span class="truncate">{linkedConstant.name}</span>
						<span class="shrink-0 text-xs text-muted-foreground">Constante</span>
					</div>
				{:else if fieldType.InputComponent}
					<div class="min-w-0 flex-1 overflow-hidden">
						<svelte:component
							this={fieldType.InputComponent}
							config={config}
							value={config.default_value ?? null}
							required={false}
							table_uuid={tableUuid}
							onChange={updateDefaultValue}
						/>
					</div>
				{:else if fieldType.type === 'uuid'}
					<Input
						value={String(config.default_value ?? '')}
						placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
						class="h-9 border-0 shadow-none focus-visible:ring-0"
						oninput={(event) => updateDefaultValue(event.currentTarget.value || null)}
					/>
				{:else}
					<span class="px-3 text-sm text-muted-foreground">Valeur non configurable</span>
				{/if}
			</div>

			<DropdownMenu.Root>
				<DropdownMenu.Trigger>
					{#snippet child({ props })}
						<Button
							{...props}
							type="button"
							variant="outline"
							size="icon"
							class="h-9 w-10 shrink-0 rounded-l-none"
							aria-label={linkedConstant ? 'Modifier la constante liée' : 'Lier une constante'}
						>
							{#if linkedConstant}
								<Link2 class="size-4 text-primary" />
							{:else}
								<Link2 class="size-4" />
							{/if}
						</Button>
					{/snippet}
				</DropdownMenu.Trigger>
				<DropdownMenu.Content align="end" class="w-64">
					<DropdownMenu.GroupHeading>Constantes</DropdownMenu.GroupHeading>
					{#if generalConstants.length > 0}
						<DropdownMenu.Label>Général</DropdownMenu.Label>
						{#each generalConstants as constant (constant.uuid)}
							<DropdownMenu.Item onclick={() => linkConstant(constant)}>
								<span class="min-w-0 flex-1 truncate">{constant.name}</span>
								{#if linkedConstant?.uuid === constant.uuid}
									<Link2 class="size-3.5 text-primary" />
								{/if}
							</DropdownMenu.Item>
						{/each}
					{/if}

					{#each groupedConstants as group (group.uuid)}
						<DropdownMenu.Sub>
							<DropdownMenu.SubTrigger>{group.name}</DropdownMenu.SubTrigger>
							<DropdownMenu.SubContent class="w-60">
								{#each group.constants as constant (constant.uuid)}
									<DropdownMenu.Item onclick={() => linkConstant(constant)}>
										<span class="min-w-0 flex-1 truncate">{constant.name}</span>
										{#if linkedConstant?.uuid === constant.uuid}
											<Link2 class="size-3.5 text-primary" />
										{/if}
									</DropdownMenu.Item>
								{/each}
							</DropdownMenu.SubContent>
						</DropdownMenu.Sub>
					{/each}

					{#if generalConstants.length === 0 && groupedConstants.length === 0}
						<DropdownMenu.Item disabled>
							{groupsLoading ? 'Chargement...' : 'Aucune constante compatible'}
						</DropdownMenu.Item>
					{/if}

					<DropdownMenu.Separator />
					<DropdownMenu.Item onclick={unlinkConstant}>
						<Unlink2 class="size-4" />
						Valeur personnalisée
					</DropdownMenu.Item>
				</DropdownMenu.Content>
			</DropdownMenu.Root>
		</ButtonGroup.Root>
		{#if linkedConstant}
			<p class="text-xs text-muted-foreground">
				Cette valeur est liée à la constante « {linkedConstant.name} ».
			</p>
		{:else if hasCustomValue}
			<p class="text-xs text-muted-foreground">Valeur personnalisée indépendante des constantes.</p>
		{/if}
	</div>
{/if}
