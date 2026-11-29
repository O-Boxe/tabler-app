<script lang="ts">
	import * as Field from "#lib/components/ui/field/index.js";
	import { Input } from "#lib/components/ui/input/index.js";
	import { Checkbox } from "#lib/components/ui/Checkbox/index.js";
	import { Label } from "#lib/components/ui/Label/index.js";
    import type { TextFieldConfig } from '../types';

    let { config, onChange } = $props<{
        config: TextFieldConfig;
        onChange: (config: TextFieldConfig) => void;
    }>();

    function update<K extends keyof TextFieldConfig>(
        key: K,
        value: TextFieldConfig[K]
    ) {
        onChange({
            ...config,
            [key]: value
        });
    }
</script>

 
<Field.Field>
	<Field.Label for="input-field-username">Placeholder</Field.Label>
	<Input id="input-field-username" type="number" step="1.0" placeholder="Enter your username" value={config.placeholder} oninput={(e) => update('placeholder', e.currentTarget.value)}/>
</Field.Field>
<Field.Field>
	<Field.Label for="input-field-username">Taille minimum</Field.Label>
	<Input id="input-field-username" type="number" step="1.0" placeholder="Enter your username" value={config.minLength} oninput={(e) => update('minLength', e.currentTarget.value === ''
                    ? undefined
                    : Number(e.currentTarget.value))}/>
</Field.Field>
<Field.Field>
	<Field.Label for="input-field-username">Taille maximum</Field.Label>
	<Input id="input-field-username" type="number" step="1.0" placeholder="Enter your username" value={config.maxLength} oninput={(e) => update('maxLength', e.currentTarget.value === ''
                    ? undefined
                    : Number(e.currentTarget.value))}/>
</Field.Field>
<Field.Field>
	<Field.Label for="input-field-username">Multiligne</Field.Label>
	<Input id="input-field-username" type="text" placeholder="Enter your username" value={config.multiline} oninput={(e) => update('multiline', e.currentTarget.checked)}/>
</Field.Field>
<Field.Field orientation="horizontal">
		<Checkbox id="terms-checkbox" name="terms-checkbox" onchange={(e) => update('multiline', e.currentTarget.checked)} />
		<Label for="terms-checkbox">Multiligne</Label>
	</Field.Field>