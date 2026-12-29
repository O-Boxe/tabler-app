<script lang="ts">
	import * as Field from '#lib/components/ui/field/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { constants } from '#lib/registry/constants/constant-registry.ts';
	import type { CustomFieldType } from '../custom-table-field-type';
	import { supportsFieldDefaultValue } from '../field-default-value';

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
	const compatibleConstants = $derived(
		($allConstants ?? []).filter((constant) => constant.field_type === fieldType.type)
	);
	const supportsDefault = $derived(supportsFieldDefaultValue(fieldType.type));
	let mode = $state<'none' | 'value' | 'constant'>('none');

	$effect(() => {
		if (typeof config.constant_default_value === 'string') {
			mode = 'constant';
		} else if (Object.hasOwn(config, 'default_value')) {
			mode = 'value';
		} else {
			mode = 'none';
		}
	});

	function changeMode(nextMode: 'none' | 'value' | 'constant') {
		mode = nextMode;
		const next = { ...config };
		delete next.default_value;
		delete next.constant_default_value;
		if (nextMode === 'value') next.default_value = null;
		if (nextMode === 'constant') {
			const firstConstant = compatibleConstants[0];
			if (!firstConstant) {
				mode = 'none';
				onChange(next);
				return;
			}
			next.constant_default_value = firstConstant.uuid;
		}
		onChange(next);
	}

	function updateDefaultValue(value: unknown) {
		const next = { ...config };
		delete next.constant_default_value;
		next.default_value = value ?? null;
		onChange(next);
	}

	function updateConstant(uuid: string) {
		const next = { ...config };
		delete next.default_value;
		if (uuid) next.constant_default_value = uuid;
		else delete next.constant_default_value;
		onChange(next);
	}
</script>

{#if supportsDefault}
	<div class="space-y-3 border-t border-border pt-3">
		<div class="space-y-1">
			<p class="text-sm font-medium">Valeur par défaut</p>
			<p class="text-xs text-muted-foreground">
				Utilisée automatiquement lorsqu’une nouvelle entrée ne renseigne pas ce champ.
			</p>
		</div>

		<Field.Field>
			<Field.Label for="field-default-mode">Source de la valeur</Field.Label>
			<select
				id="field-default-mode"
				class="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
				value={mode}
				onchange={(event) => changeMode(event.currentTarget.value as typeof mode)}
			>
				<option value="none">Aucune valeur par défaut</option>
				<option value="value">Valeur personnalisée</option>
				<option value="constant" disabled={compatibleConstants.length === 0}>Lier une constante</option>
			</select>
		</Field.Field>

		{#if mode === 'value'}
			<Field.Field>
				<Field.Label>Valeur</Field.Label>
				{#if fieldType.InputComponent}
					<div class="min-w-0 overflow-hidden rounded-md border border-input">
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
						oninput={(event) => updateDefaultValue(event.currentTarget.value || null)}
					/>
				{:else}
					<p class="text-xs text-muted-foreground">
						Ce type de champ ne dispose pas d’un composant de saisie pour configurer sa valeur.
					</p>
				{/if}
			</Field.Field>
		{:else if mode === 'constant'}
			<Field.Field>
				<Field.Label for="field-default-constant">Constante</Field.Label>
				<select
					id="field-default-constant"
					class="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
					value={typeof config.constant_default_value === 'string' ? config.constant_default_value : ''}
					onchange={(event) => updateConstant(event.currentTarget.value)}
				>
					<option value="">Sélectionner une constante...</option>
					{#each compatibleConstants as constant (constant.uuid)}
						<option value={constant.uuid}>{constant.name}</option>
					{/each}
				</select>
				{#if compatibleConstants.length === 0}
					<p class="text-xs text-muted-foreground">
						Aucune constante de type « {fieldType.label} » n’est disponible.
					</p>
				{/if}
			</Field.Field>
		{/if}
	</div>
{/if}
