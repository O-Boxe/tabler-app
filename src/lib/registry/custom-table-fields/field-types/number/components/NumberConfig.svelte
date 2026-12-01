<script lang="ts">
	import * as Field from '#lib/components/ui/field/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import type { NumberFieldConfig } from '../types';

	let {
		config,
		onChange
	}: {
		config: NumberFieldConfig;
		onChange: (config: NumberFieldConfig) => void;
	} = $props();

	function update(key: 'min' | 'max', value: string) {
		onChange({ ...config, [key]: value === '' ? undefined : Number(value) });
	}
</script>

<Field.Field>
	<Field.Label for="number-min">Valeur minimale</Field.Label>
	<Input
		id="number-min"
		type="number"
		value={config.min ?? ''}
		oninput={(event) => update('min', event.currentTarget.value)}
	/>
</Field.Field>
<Field.Field>
	<Field.Label for="number-max">Valeur maximale</Field.Label>
	<Input
		id="number-max"
		type="number"
		value={config.max ?? ''}
		oninput={(event) => update('max', event.currentTarget.value)}
	/>
</Field.Field>
