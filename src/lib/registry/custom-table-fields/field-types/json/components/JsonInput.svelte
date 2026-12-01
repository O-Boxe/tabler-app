<script lang="ts">
	import type { JsonFieldConfig, JsonFieldValue } from '../types';

	let {
		value,
		onChange
	}: {
		value: JsonFieldValue;
		config: JsonFieldConfig;
		onChange: (value: JsonFieldValue) => void;
	} = $props();

	function format(value: JsonFieldValue) {
		return value == null ? '' : JSON.stringify(value, null, 2);
	}

	let text = $state('');
	let invalid = $state(false);

	$effect(() => {
		text = format(value);
		invalid = false;
	});

	function update(nextText: string) {
		text = nextText;
		try {
			JSON.parse(nextText);
			invalid = false;
		} catch {
			invalid = true;
		}
	}

	function commit() {
		if (!invalid && text !== '') onChange(JSON.parse(text));
	}
</script>

<textarea
	class="block h-8 min-h-8 w-full min-w-0 resize-y overflow-auto border-0 bg-transparent px-1.5 py-1 text-sm text-foreground outline-none focus:relative focus:z-10 focus:h-32 focus:border focus:border-ring focus:bg-background focus:ring-1 focus:ring-ring/50"
	aria-label="Valeur JSON"
	aria-invalid={invalid}
	value={text}
	oninput={(event) => update(event.currentTarget.value)}
	onblur={commit}></textarea>
{#if invalid}
	<span class="sr-only" role="alert">JSON invalide</span>
{/if}
