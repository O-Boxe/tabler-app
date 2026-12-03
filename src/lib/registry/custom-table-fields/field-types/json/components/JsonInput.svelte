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

<div class="relative h-5 min-h-full w-full focus-within:z-20">
	<textarea
		class="block h-min max-h-full w-full min-w-0 resize-none overflow-hidden border-0 bg-transparent px-1.5 py-1 text-sm text-foreground outline-none placeholder:text-muted-foreground focus:absolute focus:top-0 focus:left-0 focus:z-30 focus:h-32 focus:min-h-32 focus:w-[min(320px,80vw)] focus:min-w-[min(320px,80vw)] focus:resize focus:overflow-auto focus:border focus:border-ring focus:bg-background focus:shadow-md focus:ring-2 focus:ring-ring/50"
		aria-label="Valeur JSON"
	aria-invalid={invalid}
	value={text}
	oninput={(event) => update(event.currentTarget.value)}
	onblur={commit}></textarea>
	{#if invalid}
		<span class="sr-only" role="alert">JSON invalide</span>
	{/if}
</div>

