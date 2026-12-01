<script lang="ts">
	import { Checkbox } from '#lib/components/ui/checkbox/index.js';
	import type { BooleanFieldConfig, BooleanFieldValue } from '../types';

	let {
		value,
		onChange
	}: {
		value: BooleanFieldValue;
		config: BooleanFieldConfig;
		onChange: (value: BooleanFieldValue) => void;
	} = $props();
</script>

<div class="flex h-full min-h-8 items-center justify-center">
	<Checkbox
		aria-label="Valeur booléenne"
		checked={value === true}
		onCheckedChange={(checked) => onChange(checked === true)}
	/>
</div>
