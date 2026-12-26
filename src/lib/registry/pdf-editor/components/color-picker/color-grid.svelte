<script lang="ts">
  let {
    hue,
    saturation,
    brightness,
    onValueChange
  }: {
    hue: number;
    saturation: number;
    brightness: number;
    onValueChange: (value: { saturation: number; brightness: number }) => void;
  } = $props();

  let canvas: HTMLCanvasElement;
  let activePointerId: number | null = null;

  function hsvToRgb(h: number, s: number, v: number): [number, number, number] {
    const chroma = v * s;
    const segment = (((h % 360) + 360) % 360) / 60;
    const secondary = chroma * (1 - Math.abs((segment % 2) - 1));
    const offset = v - chroma;
    let rgb: [number, number, number];

    if (segment < 1) rgb = [chroma, secondary, 0];
    else if (segment < 2) rgb = [secondary, chroma, 0];
    else if (segment < 3) rgb = [0, chroma, secondary];
    else if (segment < 4) rgb = [0, secondary, chroma];
    else if (segment < 5) rgb = [secondary, 0, chroma];
    else rgb = [chroma, 0, secondary];

    return rgb.map((channel) => Math.round((channel + offset) * 255)) as [number, number, number];
  }

  function drawColorField() {
    if (!canvas) return;

    const bounds = canvas.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;

    const pixelRatio = window.devicePixelRatio || 1;
    const width = Math.max(1, Math.round(bounds.width * pixelRatio));
    const height = Math.max(1, Math.round(bounds.height * pixelRatio));

    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }

    const context = canvas.getContext('2d');
    if (!context) return;

    const image = context.createImageData(width, height);
    const normalizedHue = ((hue % 360) + 360) % 360;

    for (let y = 0; y < height; y++) {
      const rowBrightness = 1 - y / Math.max(1, height - 1);
      for (let x = 0; x < width; x++) {
        const saturation = x / Math.max(1, width - 1);
        const [red, green, blue] = hsvToRgb(normalizedHue, saturation, rowBrightness);
        const index = (y * width + x) * 4;
        image.data[index] = red;
        image.data[index + 1] = green;
        image.data[index + 2] = blue;
        image.data[index + 3] = 255;
      }
    }

    context.putImageData(image, 0, 0);
  }

  $effect(() => {
    hue;
    if (!canvas) return;

    drawColorField();
    const observer = new ResizeObserver(drawColorField);
    observer.observe(canvas);
    return () => observer.disconnect();
  });

  function updateFromPointer(event: PointerEvent) {
    const bounds = event.currentTarget.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;

    const x = Math.max(0, Math.min(1, (event.clientX - bounds.left) / bounds.width));
    const y = Math.max(0, Math.min(1, (event.clientY - bounds.top) / bounds.height));

    onValueChange({ saturation: x, brightness: 1 - y });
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
    const step = event.shiftKey ? 0.1 : 0.02;
    if (event.key === 'ArrowRight') onValueChange({ saturation: Math.min(1, saturation + step), brightness });
    else if (event.key === 'ArrowLeft') onValueChange({ saturation: Math.max(0, saturation - step), brightness });
    else if (event.key === 'ArrowUp') onValueChange({ saturation, brightness: Math.min(1, brightness + step) });
    else if (event.key === 'ArrowDown') onValueChange({ saturation, brightness: Math.max(0, brightness - step) });
    else return;
    event.preventDefault();
  }
</script>

<div class="space-y-1.5">
  <div
    role="slider"
    aria-label="Saturation et luminosité"
    aria-valuetext={`Saturation ${Math.round(saturation * 100)} %, luminosité ${Math.round(brightness * 100)} %`}
    tabindex="0"
    class="relative h-36 w-full touch-none cursor-crosshair overflow-hidden rounded-md border border-black/10"
    onpointerdown={startSelection}
    onpointermove={moveSelection}
    onpointerup={stopSelection}
    onpointercancel={stopSelection}
    onlostpointercapture={stopSelection}
    onkeydown={handleKeydown}
  >
    <canvas bind:this={canvas} aria-hidden="true" class="pointer-events-none absolute inset-0 size-full" />
    <span
      class="pointer-events-none absolute size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_1px_3px_rgb(0_0_0/60%)]"
      style="left: {saturation * 100}%; top: {(1 - brightness) * 100}%"
    ></span>
  </div>
  <div class="flex justify-between text-[10px] text-muted-foreground">
    <span>Désaturé</span>
    <span>Saturé</span>
  </div>
</div>
