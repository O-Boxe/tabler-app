<script lang="ts">
	import type { TextFieldConfig, TextFieldValue } from '../types';

	let {
		value,
		config
	}: {
		value: TextFieldValue;
		config: TextFieldConfig;
	} = $props();
</script>

<span class:whitespace-pre-wrap={config.multiline} class="break-words text-sm">{value}</span>
