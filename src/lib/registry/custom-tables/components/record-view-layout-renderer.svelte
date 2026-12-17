<script lang="ts">
	import { recordViewComponentTypes } from './record-view-components';
	import type { CustomTableField } from '../../custom-table-fields/custom-table-field-type';
	import type { CustomTableRecord, ViewLayoutComponent } from './record-view-types';

	let {
		components,
		fields,
		record
	}: {
		components: ViewLayoutComponent[];
		fields: CustomTableField[];
		record: CustomTableRecord;
	} = $props();
</script>

{#each components as component, index (`${component.type}-${'field_uuid' in component ? component.field_uuid : index}-${index}`)}
	{@const Component = recordViewComponentTypes[component.type].Component}
	<Component {component} {fields} {record} />
{/each}
