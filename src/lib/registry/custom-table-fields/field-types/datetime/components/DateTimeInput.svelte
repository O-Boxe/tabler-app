<script lang="ts">
	import DatePickerInput from '../../components/DatePickerInput.svelte';
	import type { DateTimeFieldConfig, DateTimeFieldValue } from '../types';

	let {
		value,
		onChange
	}: {
		value: DateTimeFieldValue;
		config: DateTimeFieldConfig;
		onChange: (value: DateTimeFieldValue | null) => void;
	} = $props();
</script>
<div class="flex min-w-0 items-center gap-1 p-1">
    <DatePickerInput {value} mode="datetime" {onChange} />
</div>
