<script lang="ts">
  import RecordViewLayoutRenderer from '../record-view-layout-renderer.svelte';
  import type { RecordViewTypeProps } from '../record-view-type-registry';

  let { fields, record, layout }: RecordViewTypeProps = $props();
</script>

<div class="space-y-4">
  <RecordViewLayoutRenderer components={layout} {fields} {record} />
</div>
