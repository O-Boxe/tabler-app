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

  function rgbToHsv(r: number, g: number, b: number) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const delta = max - min;
    let h = 0;

    if (delta !== 0) {
      if (max === r) h = ((g - b) / delta) % 6;
      else if (max === g) h = (b - r) / delta + 2;
      else h = (r - g) / delta + 4;
      h *= 60;
      if (h < 0) h += 360;
    }

    return { h, s: max === 0 ? 0 : delta / max, v: max };
  }

  function hsvToHex(h: number, s: number, v: number) {
    const chroma = v * s;
    const segment = (((h % 360) + 360) % 360) / 60;
    const secondary = chroma * (1 - Math.abs((segment % 2) - 1));
    const offset = v - chroma;
    let rgb: number[];

    if (segment < 1) rgb = [chroma, secondary, 0];
    else if (segment < 2) rgb = [secondary, chroma, 0];
    else if (segment < 3) rgb = [0, chroma, secondary];
    else if (segment < 4) rgb = [0, secondary, chroma];
    else if (segment < 5) rgb = [secondary, 0, chroma];
    else rgb = [chroma, 0, secondary];

    return '#' + rgb.map(channel => toHex((channel + offset) * 255)).join('');
  }

  const parsed = $derived(parseColor(value));
  const hsv = $derived(rgbToHsv(parsed.r, parsed.g, parsed.b));
  let hue = $state(0);
  let saturation = $state(0);
  let brightness = $state(0);
  let opacity = $state(1);
  let hexInput = $state(value);

  $effect(() => {
    // Hue is circular: 0° and 360° represent the same color.
    // Preserve the user's 360° endpoint when RGB is converted back to HSV,
    // and keep the last hue while the color is fully desaturated.
    const nextHue = hsv.s < 0.0001 || (hsv.h < 0.0001 && hue > 359.999)
      ? hue
      : hsv.h;

    hue = nextHue;
    saturation = hsv.s;
    brightness = hsv.v;
    opacity = parsed.a;
    hexInput = value;
  });

  function emit(h: number, s: number, v: number, alpha = opacity) {
    const hex = hsvToHex(h, s, v).slice(1);
    onValueChange('#' + hex + (alpha < 0.999 ? toHex(alpha * 255) : ''));
  }

  function updateHue(nextHue: number) {
    hue = nextHue;
    if (saturation === 0) saturation = 1;
    if (brightness === 0) brightness = 0.5;
    emit(nextHue, saturation, brightness);
  }

  function updateSaturationAndBrightness(next: { saturation: number; brightness: number }) {
    saturation = next.saturation;
    brightness = next.brightness;
    emit(hue, saturation, brightness);
  }

  function updateOpacity(nextOpacity: number) {
    opacity = nextOpacity;
    emit(hue, saturation, brightness, nextOpacity);
  }

  function updateHex() {
    const normalized = hexInput.startsWith('#') ? hexInput : '#' + hexInput;
    if (/^#[0-9a-fA-F]{6}([0-9a-fA-F]{2})?$/.test(normalized)) onValueChange(normalized.toLowerCase());
    else hexInput = value;
  }

  const hueColor = $derived(hsvToHex(hue, 1, 1));
</script>

<div class="space-y-3">
  <ColorGrid
    {hue}
    {saturation}
    {brightness}
    onValueChange={updateSaturationAndBrightness}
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
