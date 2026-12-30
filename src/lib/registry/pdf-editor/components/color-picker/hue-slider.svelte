<script lang="ts">
  let { value, onValueChange }: { value: number; onValueChange: (value: number) => void } = $props();

  let activePointerId: number | null = null;

  function updateFromPointer(event: PointerEvent) {
    const bounds = event.currentTarget.getBoundingClientRect();
    if (!bounds.width) return;
    const ratio = Math.max(0, Math.min(1, (event.clientX - bounds.left) / bounds.width));
    onValueChange(ratio * 360);
  }

  function startSelection(event: PointerEvent) {
    if (event.button !== 0) return;
    event.preventDefault();
    activePointerId = event.pointerId;
    event.currentTarget.setPointerCapture(event.pointerId);
    updateFromPointer(event);
  }

  function moveSelection(event: PointerEvent) {
    if (activePointerId === event.pointerId) updateFromPointer(event);
  }

  function stopSelection(event: PointerEvent) {
    if (activePointerId !== event.pointerId) return;
    activePointerId = null;
  }

  function handleKeydown(event: KeyboardEvent) {
    const step = event.shiftKey ? 15 : 1;
    if (event.key === "ArrowRight" || event.key === "ArrowUp") onValueChange(Math.min(360, value + step));
    else if (event.key === "ArrowLeft" || event.key === "ArrowDown") onValueChange(Math.max(0, value - step));
    else if (event.key === "Home") onValueChange(0);
    else if (event.key === "End") onValueChange(360);
    else return;
    event.preventDefault();
  }
</script>

<div class="space-y-1">
  <div class="flex items-center justify-between">
    <span class="text-xs font-medium">Teinte</span>
    <span class="text-[11px] text-muted-foreground tabular-nums">{Math.round(value)}°</span>
  </div>
  <div
    role="slider"
    aria-label="Teinte"
    aria-valuemin={0}
    aria-valuemax={360}
    aria-valuenow={Math.round(value)}
    tabindex="0"
    class="relative h-3 w-full touch-none select-none cursor-pointer rounded-full border border-black/10"
    style="background: linear-gradient(to right, #f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00)"
    onpointerdown={startSelection}
    onpointermove={moveSelection}
    onpointerup={stopSelection}
    onpointercancel={stopSelection}
    onlostpointercapture={stopSelection}
    onkeydown={handleKeydown}
  >
    <span
      class="pointer-events-none absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-foreground shadow-[0_0_0_1px_rgb(0_0_0/25%)]"
      style="left: {value / 360 * 100}%"
    ></span>
  </div>
</div>
