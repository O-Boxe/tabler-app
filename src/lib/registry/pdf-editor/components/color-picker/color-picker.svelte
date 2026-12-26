<script lang="ts">
  import HueSlider from './hue-slider.svelte';
  import OpacitySlider from './opacity-slider.svelte';
  import ColorGrid from './color-grid.svelte';

  let { value = '#000000', onValueChange }: { value?: string; onValueChange: (value: string) => void } = $props();

  function parseColor(input: string) {
    const normalized = input.replace('#', '');
    const valid = /^[0-9a-fA-F]{6}([0-9a-fA-F]{2})?$/.test(normalized) ? normalized : '000000ff';
    return {
      r: parseInt(valid.slice(0, 2), 16),
      g: parseInt(valid.slice(2, 4), 16),
      b: parseInt(valid.slice(4, 6), 16),
      a: valid.length === 8 ? parseInt(valid.slice(6, 8), 16) / 255 : 1
    };
  }

  function toHex(value: number) {
    return Math.round(value).toString(16).padStart(2, '0');
  }

  function rgbToHsl(r: number, g: number, b: number) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    const delta = max - min;
    let h = 0;
    const l = (max + min) / 2;
    let s = 0;
    if (delta !== 0) {
      s = delta / (1 - Math.abs(2 * l - 1));
      if (max === r) h = ((g - b) / delta) % 6;
      else if (max === g) h = (b - r) / delta + 2;
      else h = (r - g) / delta + 4;
      h *= 60;
      if (h < 0) h += 360;
    }
    return { h, s, l };
  }

  function hslToHex(h: number, s: number, l: number) {
    const c = (1 - Math.abs(2 * l - 1)) * s;
    const x = c * (1 - Math.abs((h / 60) % 2 - 1));
    const m = l - c / 2;
    let rgb: number[];
    if (h < 60) rgb = [c, x, 0];
    else if (h < 120) rgb = [x, c, 0];
    else if (h < 180) rgb = [0, c, x];
    else if (h < 240) rgb = [0, x, c];
    else if (h < 300) rgb = [x, 0, c];
    else rgb = [c, 0, x];
    return '#' + rgb.map(channel => toHex((channel + m) * 255)).join('');
  }

  const parsed = $derived(parseColor(value));
  const hsl = $derived(rgbToHsl(parsed.r, parsed.g, parsed.b));
  let hue = $state(0);
  let opacity = $state(1);
  let hexInput = $state(value);

  $effect(() => {
    hue = hsl.h;
    opacity = parsed.a;
    hexInput = value;
  });

  function emit(hex: string, alpha = opacity) {
    const base = hex.replace('#', '').slice(0, 6);
    onValueChange('#' + base + (alpha < 0.999 ? toHex(alpha * 255) : ''));
  }

  function updateHue(nextHue: number) {
    hue = nextHue;
    emit(hslToHex(nextHue, hsl.s || 1, hsl.l || 0.5));
  }

  function updateOpacity(nextOpacity: number) {
    opacity = nextOpacity;
    emit(hslToHex(hue, hsl.s, hsl.l), nextOpacity);
  }

  function selectColor(color: string) {
    const next = parseColor(color);
    hue = rgbToHsl(next.r, next.g, next.b).h;
    opacity = 1;
    emit(color, 1);
  }

  function updateHex() {
    const normalized = hexInput.startsWith('#') ? hexInput : '#' + hexInput;
    if (/^#[0-9a-fA-F]{6}([0-9a-fA-F]{2})?$/.test(normalized)) onValueChange(normalized.toLowerCase());
    else hexInput = value;
  }

  const hueColor = $derived(hslToHex(hue, 1, 0.5));
</script>

<div class="space-y-3">
  <div class="flex items-center gap-2">
    <div class="size-8 shrink-0 rounded-md border border-black/10" style="background-color: {value}"></div>
    <input
      aria-label="Code couleur hexadécimal"
      class="h-8 min-w-0 flex-1 rounded-md border bg-background px-2 font-mono text-xs uppercase"
      value={hexInput}
      oninput={(event) => hexInput = event.currentTarget.value}
      onblur={updateHex}
      onkeydown={(event) => event.key === 'Enter' && updateHex()}
    />
  </div>
  <HueSlider value={hue} onValueChange={updateHue} />
  <OpacitySlider value={opacity} color={hueColor} onValueChange={updateOpacity} />
  <ColorGrid value={value.slice(0, 7).toLowerCase()} onSelect={selectColor} />
</div>
