<script lang="ts">
  import NavigationManager from '#lib/registry/navigation/components/navigation-manager.svelte';
  import { PanelLeft } from '@lucide/svelte';
</script>

<div class="mx-auto w-full max-w-5xl space-y-6 p-6 pt-20 sm:pt-30">
  <header class="space-y-1">
    <div class="flex items-center gap-2"><PanelLeft class="size-5 text-yellow-500"/><h1 class="text-2xl font-semibold">Navigation</h1></div>
    <p class="text-sm text-muted-foreground">Organisez les tableaux et les feuilles de dashboard. Glissez les éléments dans les groupes pour structurer votre barre latérale.</p>
  </header>
  <NavigationManager mode="settings"/>
</div>
