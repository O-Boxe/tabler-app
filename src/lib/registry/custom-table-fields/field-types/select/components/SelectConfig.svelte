<script lang="ts">
	import * as Field from '#lib/components/ui/field/index.js';
	import type { SelectFieldConfig } from '../types';

	let {
		config,
		onChange
	}: {
		config: SelectFieldConfig;
		onChange: (config: SelectFieldConfig) => void;
	} = $props();

	let optionsText = $state('');

	$effect(() => {
		optionsText = config.options.join('\n');
	});

	function update(value: string) {
		optionsText = value;
		onChange({ ...config, options: value === '' ? [] : value.split('\n') });
	}
</script>

<Field.Field>
	<Field.Label for="select-options">Options (une par ligne)</Field.Label>
	<textarea
		id="select-options"
		class="min-h-24 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground shadow-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
		value={optionsText}
		placeholder={'Option 1\nOption 2'}
		oninput={(event) => update(event.currentTarget.value)}></textarea>
</Field.Field>
