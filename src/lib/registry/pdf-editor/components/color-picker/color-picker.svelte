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

  function toHex(channel: number) {
    return Math.round(channel).toString(16).padStart(2, '0');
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
  let saturation = $state(0);
  let lightness = $state(0);
  let opacity = $state(1);
  let hexInput = $state(value);

  $effect(() => {
    hue = hsl.h;
    saturation = hsl.s;
    lightness = hsl.l;
    opacity = parsed.a;
    hexInput = value;
  });

  function emit(h: number, s: number, l: number, alpha = opacity) {
    const hex = hslToHex(h, s, l).slice(1);
    onValueChange('#' + hex + (alpha < 0.999 ? toHex(alpha * 255) : ''));
  }

  function updateHue(nextHue: number) {
    hue = nextHue;
    if (saturation === 0) saturation = 1;
    if (lightness === 0 || lightness === 1) lightness = 0.5;
    emit(nextHue, saturation, lightness);
  }

  function updateSaturationAndLightness(next: { saturation: number; lightness: number }) {
    saturation = next.saturation;
    lightness = next.lightness;
    emit(hue, saturation, lightness);
  }

  function updateOpacity(nextOpacity: number) {
    opacity = nextOpacity;
    emit(hue, saturation, lightness, nextOpacity);
  }

  function updateHex() {
    const normalized = hexInput.startsWith('#') ? hexInput : '#' + hexInput;
    if (/^#[0-9a-fA-F]{6}([0-9a-fA-F]{2})?$/.test(normalized)) onValueChange(normalized.toLowerCase());
    else hexInput = value;
  }

  const hueColor = $derived(hslToHex(hue, 1, 0.5));
</script>

<div class="space-y-3">
  <ColorGrid
    {hue}
    {saturation}
    {lightness}
    onValueChange={updateSaturationAndLightness}
  />
  <HueSlider value={hue} onValueChange={updateHue} />
  <OpacitySlider value={opacity} color={hueColor} onValueChange={updateOpacity} />
  <div class="flex items-center gap-2">
    <div class="size-7 shrink-0 rounded-md border border-black/10" style="background-color: {value}"></div>
    <input
      aria-label="Code couleur hexadécimal"
      class="h-8 min-w-0 flex-1 rounded-md border bg-background px-2 font-mono text-xs uppercase"
      value={hexInput}
      oninput={(event) => hexInput = event.currentTarget.value}
      onblur={updateHex}
      onkeydown={(event) => event.key === 'Enter' && updateHex()}
    />
  </div>
</div>
