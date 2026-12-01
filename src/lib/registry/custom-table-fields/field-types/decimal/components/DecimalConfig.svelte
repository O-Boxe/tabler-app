<script lang="ts">
	import * as Field from '#lib/components/ui/field/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import type { DecimalFieldConfig } from '../types';

	let {
		config,
		onChange
	}: {
		config: DecimalFieldConfig;
		onChange: (config: DecimalFieldConfig) => void;
	} = $props();

	function updateNumber(key: 'min' | 'max', value: string) {
		onChange({ ...config, [key]: value === '' ? undefined : Number(value) });
	}

	function updateInteger(key: 'precision' | 'scale', value: string) {
		if (value === '') return;
		const integer = Math.trunc(Number(value));
		if (key === 'precision') {
			onChange({
				...config,
				precision: Math.max(1, integer),
				scale: Math.min(config.scale, Math.max(1, integer))
			});
		} else {
			onChange({ ...config, scale: Math.max(0, Math.min(config.precision, integer)) });
		}
	}
</script>

<Field.Field>
	<Field.Label for="decimal-min">Valeur minimale</Field.Label>
	<Input
		id="decimal-min"
		type="number"
		value={config.min ?? ''}
		oninput={(event) => updateNumber('min', event.currentTarget.value)}
	/>
</Field.Field>
<Field.Field>
	<Field.Label for="decimal-max">Valeur maximale</Field.Label>
	<Input
		id="decimal-max"
		type="number"
		value={config.max ?? ''}
		oninput={(event) => updateNumber('max', event.currentTarget.value)}
	/>
</Field.Field>
<Field.Field>
	<Field.Label for="decimal-precision">Précision</Field.Label>
	<Input
		id="decimal-precision"
		type="number"
		min={1}
		step={1}
		value={config.precision}
		oninput={(event) => updateInteger('precision', event.currentTarget.value)}
	/>
</Field.Field>
<Field.Field>
	<Field.Label for="decimal-scale">Nombre de décimales</Field.Label>
	<Input
		id="decimal-scale"
		type="number"
		min={0}
		step={1}
		value={config.scale}
		oninput={(event) => updateInteger('scale', event.currentTarget.value)}
	/>
</Field.Field>
