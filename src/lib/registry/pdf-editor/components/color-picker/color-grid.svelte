<script lang="ts">
  let {
    hue,
    saturation,
    lightness,
    onValueChange
  }: {
    hue: number;
    saturation: number;
    lightness: number;
    onValueChange: (value: { saturation: number; lightness: number }) => void;
  } = $props();

  let dragging = $state(false);

  function updateFromPointer(event: PointerEvent) {
    const element = event.currentTarget as HTMLElement;
    const rect = element.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
    const y = Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height));

    onValueChange({
      saturation: x,
      lightness: 1 - y
    });
  }

  function startSelection(event: PointerEvent) {
    dragging = true;
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    updateFromPointer(event);
  }

  function moveSelection(event: PointerEvent) {
    if (dragging) updateFromPointer(event);
  }

  function stopSelection() {
    dragging = false;
  }
</script>

<div class="space-y-1.5">
  <div
    role="slider"
    aria-label="Saturation et luminosité"
    aria-valuetext={`Saturation ${Math.round(saturation * 100)} %, luminosité ${Math.round(lightness * 100)} %`}
    tabindex="0"
    class="relative h-36 w-full touch-none cursor-crosshair overflow-hidden rounded-md border border-black/10"
    style="background-color: hsl({hue} 100% 50%); background-image: linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, transparent)"
    onpointerdown={startSelection}
    onpointermove={moveSelection}
    onpointerup={stopSelection}
    onpointercancel={stopSelection}
    onlostpointercapture={stopSelection}
    onkeydown={(event) => {
      const step = event.shiftKey ? 0.1 : 0.02;
      if (event.key === 'ArrowRight') onValueChange({ saturation: Math.min(1, saturation + step), lightness });
      else if (event.key === 'ArrowLeft') onValueChange({ saturation: Math.max(0, saturation - step), lightness });
      else if (event.key === 'ArrowUp') onValueChange({ saturation, lightness: Math.min(1, lightness + step) });
      else if (event.key === 'ArrowDown') onValueChange({ saturation, lightness: Math.max(0, lightness - step) });
      else return;
      event.preventDefault();
    }}
  >
    <span
      class="pointer-events-none absolute size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_1px_3px_rgb(0_0_0/60%)]"
      style="left: {saturation * 100}%; top: {(1 - lightness) * 100}%"
    ></span>
  </div>
  <div class="flex justify-between text-[10px] text-muted-foreground">
    <span>Désaturé</span>
    <span>Saturé</span>
  </div>
</div>
