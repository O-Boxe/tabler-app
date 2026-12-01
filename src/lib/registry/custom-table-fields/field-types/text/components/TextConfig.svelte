<script lang="ts">
	import * as Field from '#lib/components/ui/field/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Checkbox } from '#lib/components/ui/checkbox/index.js';
	import type { TextFieldConfig } from '../types';

	let {
		config,
		onChange
	}: {
		config: TextFieldConfig;
		onChange: (config: TextFieldConfig) => void;
	} = $props();

	function update<K extends keyof TextFieldConfig>(key: K, value: TextFieldConfig[K]) {
		onChange({
			...config,
			[key]: value
		});
	}
</script>

<Field.Field>
	<Field.Label for="text-placeholder">Texte indicatif</Field.Label>
	<Input
		id="text-placeholder"
		placeholder="Ex. : Nom complet"
		value={config.placeholder}
		oninput={(event) => update('placeholder', event.currentTarget.value)}
	/>
</Field.Field>

<Field.Field>
	<Field.Label for="text-min-length">Longueur minimale</Field.Label>
	<Input
		id="text-min-length"
		type="number"
		min={0}
		step={1}
		value={config.min_length ?? ''}
		oninput={(event) =>
			update(
				'min_length',
				event.currentTarget.value === '' ? undefined : Number(event.currentTarget.value)
			)}
	/>
</Field.Field>

<Field.Field>
	<Field.Label for="text-max-length">Longueur maximale</Field.Label>
	<Input
		id="text-max-length"
		type="number"
		min={0}
		step={1}
		value={config.max_length ?? ''}
		oninput={(event) =>
			update(
				'max_length',
				event.currentTarget.value === '' ? undefined : Number(event.currentTarget.value)
			)}
	/>
</Field.Field>

<Field.Field orientation="horizontal">
	<Checkbox
		id="text-multiline"
		checked={config.multiline}
		onCheckedChange={(checked) => update('multiline', checked === true)}
	/>
	<Field.Content>
		<Field.Label for="text-multiline">Autoriser plusieurs lignes</Field.Label>
		<Field.Description>Utiliser une zone de texte multiligne.</Field.Description>
	</Field.Content>
</Field.Field>
