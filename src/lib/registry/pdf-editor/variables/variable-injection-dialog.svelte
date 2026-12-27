<script lang="ts">
  import * as Dialog from '#lib/components/ui/dialog';
  import * as Button from '#lib/components/ui/button';
  import { Eye } from '@lucide/svelte';
  import VariableInjectionForm, { type PdfVariableInjectionField, type PdfVariableRepeatRows } from './variable-injection-form.svelte';
  import type { PdfVariableRepeatContext } from './variable-injection-context.svelte';

  let {
    open = $bindable(false),
    fields,
    contexts,
    values = $bindable(),
    repeatRows = $bindable(),
    onGenerate
  }: {
    open?: boolean;
    fields: PdfVariableInjectionField[];
    contexts: PdfVariableRepeatContext[];
    values: Record<string, string>;
    repeatRows: PdfVariableRepeatRows;
    onGenerate: () => void;
  } = $props();
</script>

<Dialog.Root bind:open>
  <Dialog.Content class="w-[min(94vw,1100px)] max-w-5xl">
    <Dialog.Header>
      <Dialog.Title>Aperçu PDF avec données</Dialog.Title>
      <Dialog.Description>Renseignez les variables déclarées dans le document pour générer un aperçu personnalisé.</Dialog.Description>
    </Dialog.Header>
    <VariableInjectionForm {fields} {contexts} bind:values bind:repeatRows />
    <Dialog.Footer>
      <Dialog.Close><Button.Root variant="outline">Annuler</Button.Root></Dialog.Close>
      <Button.Root onclick={onGenerate} disabled={fields.length === 0}>
        <Eye class="mr-2 size-4" />Générer l’aperçu
      </Button.Root>
    </Dialog.Footer>
  </Dialog.Content>
</Dialog.Root>
