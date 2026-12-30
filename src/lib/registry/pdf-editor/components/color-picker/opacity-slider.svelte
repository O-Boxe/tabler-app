<script lang="ts">
  let { value, color, onValueChange }: { value: number; color: string; onValueChange: (value: number) => void } = $props();

  let activePointerId: number | null = null;

  function updateFromPointer(event: PointerEvent) {
    const bounds = event.currentTarget.getBoundingClientRect();
    if (!bounds.width) return;
    const ratio = Math.max(0, Math.min(1, (event.clientX - bounds.left) / bounds.width));
    onValueChange(ratio);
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
    const step = event.shiftKey ? 0.1 : 0.01;
    if (event.key === "ArrowRight" || event.key === "ArrowUp") onValueChange(Math.min(1, value + step));
    else if (event.key === "ArrowLeft" || event.key === "ArrowDown") onValueChange(Math.max(0, value - step));
    else if (event.key === "Home") onValueChange(0);
    else if (event.key === "End") onValueChange(1);
    else return;
    event.preventDefault();
  }
</script>

<div class="space-y-1">
  <div class="flex items-center justify-between">
    <span class="text-xs font-medium">Opacité</span>
    <span class="text-[11px] text-muted-foreground tabular-nums">{Math.round(value * 100)}%</span>
  </div>
  <div
    class="relative h-3 w-full touch-none select-none cursor-pointer rounded-full border border-black/10"
    style="background: repeating-conic-gradient(#bbb 0% 25%, white 0% 50%) 50% / 8px 8px"
    role="slider"
    aria-label="Opacité"
    aria-valuemin={0}
    aria-valuemax={100}
    aria-valuenow={Math.round(value * 100)}
    tabindex="0"
    onpointerdown={startSelection}
    onpointermove={moveSelection}
    onpointerup={stopSelection}
    onpointercancel={stopSelection}
    onlostpointercapture={stopSelection}
    onkeydown={handleKeydown}
  >
    <span
      class="pointer-events-none absolute inset-0 rounded-full"
      style="background: linear-gradient(to right, transparent, {color})"
    ></span>
    <span
      class="pointer-events-none absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-foreground shadow-[0_0_0_1px_rgb(0_0_0/25%)]"
      style="left: {value * 100}%"
    ></span>
  </div>
</div>
