<script lang="ts">
	import DatePickerInput from '../../components/DatePickerInput.svelte';
	import type { DateFieldConfig, DateFieldValue } from '../types';

	let {
		value,
		onChange
	}: {
		value: DateFieldValue;
		config: DateFieldConfig;
		onChange: (value: DateFieldValue | null) => void;
	} = $props();
</script>
<div class="flex min-w-0 items-center gap-1 p-1">
    <DatePickerInput {value} mode="date" {onChange} />
</div>
