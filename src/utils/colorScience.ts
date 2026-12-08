export interface RGB {
  r: number;
  g: number;
  b: number;
}

export interface HSL {
  h: number;
  s: number;
  l: number;
}

export interface CMYK {
  c: number;
  m: number;
  y: number;
  k: number;
}

export interface OKLCH {
  L: number;
  C: number;
  H: number;
}

export interface LAB {
  L: number;
  a: number;
  b: number;
}

export function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function normalizeHex(hex: string): string {
  const cleaned = hex.trim().replace(/^#/, '');
  if (/^[0-9A-Fa-f]{6}$/.test(cleaned)) {
    return `#${cleaned.toUpperCase()}`;
  }
  if (/^[0-9A-Fa-f]{3}$/.test(cleaned)) {
    return `#${cleaned
      .split('')
      .map((ch) => ch + ch)
      .join('')
      .toUpperCase()}`;
  }
  return '#8B5CF6';
}

export function hexToRgb(hex: string): RGB {
  const norm = normalizeHex(hex);
  const n = parseInt(norm.slice(1), 16);
  return {
    r: (n >> 16) & 255,
    g: (n >> 8) & 255,
    b: n & 255,
  };
}

export function rgbToHex({ r, g, b }: RGB): string {
  return (
    '#' +
    [r, g, b]
      .map((x) => {
        const h = clamp(Math.round(x), 0, 255).toString(16).toUpperCase();
        return h.length === 1 ? '0' + h : h;
      })
      .join('')
  );
}

export function rgbToHsl(r: number, g: number, b: number): HSL {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn:
        h = (gn - bn) / d + (gn < bn ? 6 : 0);
        break;
      case gn:
        h = (bn - rn) / d + 2;
        break;
      case bn:
        h = (rn - gn) / d + 4;
        break;
    }
    h /= 6;
  }
  return {
    h: Math.round(h * 360) % 360,
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  };
}

export function hslToRgb(h: number, s: number, l: number): RGB {
  const hn = (((h % 360) + 360) % 360) / 360;
  const sn = clamp(s, 0, 100) / 100;
  const ln = clamp(l, 0, 100) / 100;
  if (sn === 0) {
    const v = Math.round(ln * 255);
    return { r: v, g: v, b: v };
  }
  const hue2rgb = (p: number, q: number, t: number) => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };
  const q = ln < 0.5 ? ln * (1 + sn) : ln + sn - ln * sn;
  const p = 2 * ln - q;
  return {
    r: Math.round(hue2rgb(p, q, hn + 1 / 3) * 255),
    g: Math.round(hue2rgb(p, q, hn) * 255),
    b: Math.round(hue2rgb(p, q, hn - 1 / 3) * 255),
  };
}

export function rgbToCmyk(r: number, g: number, b: number): CMYK {
  const c = 1 - r / 255;
  const m = 1 - g / 255;
  const y = 1 - b / 255;
  const k = Math.min(c, m, y);
  if (k >= 0.9999) return { c: 0, m: 0, y: 0, k: 100 };
  return {
    c: Math.round(((c - k) / (1 - k)) * 100),
    m: Math.round(((m - k) / (1 - k)) * 100),
    y: Math.round(((y - k) / (1 - k)) * 100),
    k: Math.round(k * 100),
  };
}

function srgbToLinear(c: number): number {
  const v = c / 255;
  return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
}

function linearToSrgb(v: number): number {
  const clamped = clamp(v, 0, 1);
  const s = clamped <= 0.0031308 ? 12.92 * clamped : 1.055 * Math.pow(clamped, 1 / 2.4) - 0.055;
  return Math.round(clamp(s * 255, 0, 255));
}

export function rgbToOklab(rgb: RGB): { L: number; a: number; b: number } {
  const r = srgbToLinear(rgb.r);
  const g = srgbToLinear(rgb.g);
  const b = srgbToLinear(rgb.b);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return {
    L: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    a: 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    b: 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  };
}

export function oklabToRgb(L: number, a: number, b: number): RGB {
  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.291485548 * b;
  const l = l_ * l_ * l_;
  const m = m_ * m_ * m_;
  const s = s_ * s_ * s_;
  return {
    r: linearToSrgb(+4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
    g: linearToSrgb(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
    b: linearToSrgb(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s),
  };
}

export function rgbToOklch(rgb: RGB): OKLCH {
  const lab = rgbToOklab(rgb);
  const C = Math.sqrt(lab.a * lab.a + lab.b * lab.b);
  let H = (Math.atan2(lab.b, lab.a) * 180) / Math.PI;
  if (H < 0) H += 360;
  return {
    L: Number(lab.L.toFixed(2)),
    C: Number(C.toFixed(2)),
    H: Math.round(H),
  };
}

export function formatOklch(rgb: RGB): string {
  const { L, C, H } = rgbToOklch(rgb);
  return `OKLCH(${L.toFixed(2)} ${C.toFixed(2)} ${H}°)`;
}

export function rgbToLab(rgb: RGB): LAB {
  const r = srgbToLinear(rgb.r);
  const g = srgbToLinear(rgb.g);
  const b = srgbToLinear(rgb.b);
  const x = (r * 0.4124 + g * 0.3576 + b * 0.1805) / 0.95047;
  const y = (r * 0.2126 + g * 0.7152 + b * 0.0722) / 1.0;
  const z = (r * 0.0193 + g * 0.1192 + b * 0.9505) / 1.08883;
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const fx = f(x);
  const fy = f(y);
  const fz = f(z);
  return {
    L: 116 * fy - 16,
    a: 500 * (fx - fy),
    b: 200 * (fy - fz),
  };
}

export function labToRgb(lab: LAB): RGB {
  const fy = (lab.L + 16) / 116;
  const fx = lab.a / 500 + fy;
  const fz = fy - lab.b / 200;
  const inv = (t: number) => (t * t * t > 0.008856 ? t * t * t : (t - 16 / 116) / 7.787);
  const x = 0.95047 * inv(fx);
  const y = 1.0 * inv(fy);
  const z = 1.08883 * inv(fz);
  return {
    r: linearToSrgb(x * 3.2406 + y * -1.5372 + z * -0.4986),
    g: linearToSrgb(x * -0.9689 + y * 1.8758 + z * 0.0415),
    b: linearToSrgb(x * 0.0557 + y * -0.204 + z * 1.057),
  };
}

export function deltaE(rgbA: RGB, rgbB: RGB): number {
  const la = rgbToLab(rgbA);
  const lb = rgbToLab(rgbB);
  const d = Math.sqrt((la.L - lb.L) ** 2 + (la.a - lb.a) ** 2 + (la.b - lb.b) ** 2);
  return Number(d.toFixed(2));
}

export function mixColors(
  srcA: RGB,
  srcB: RGB,
  ratioPct: number,
  space: 'OKLCH' | 'RGB' | 'Lab',
  tempAdj = 0,
  brightAdj = 0,
  contrastAdj = 0
): RGB {
  const t = clamp(ratioPct, 0, 100) / 100;
  let base: RGB;

  if (space === 'OKLCH') {
    const a = rgbToOklab(srcA);
    const b = rgbToOklab(srcB);
    base = oklabToRgb(
      a.L * (1 - t) + b.L * t,
      a.a * (1 - t) + b.a * t,
      a.b * (1 - t) + b.b * t
    );
  } else if (space === 'Lab') {
    const a = rgbToLab(srcA);
    const b = rgbToLab(srcB);
    base = labToRgb({
      L: a.L * (1 - t) + b.L * t,
      a: a.a * (1 - t) + b.a * t,
      b: a.b * (1 - t) + b.b * t,
    });
  } else {
    base = {
      r: srcA.r * (1 - t) + srcB.r * t,
      g: srcA.g * (1 - t) + srcB.g * t,
      b: srcA.b * (1 - t) + srcB.b * t,
    };
  }

  const contrastFactor = 1 + contrastAdj / 100;
  return {
    r: clamp((base.r - 128) * contrastFactor + 128 - tempAdj * 0.6 + brightAdj * 1.5, 0, 255),
    g: clamp((base.g - 128) * contrastFactor + 128 + brightAdj * 1.5, 0, 255),
    b: clamp((base.b - 128) * contrastFactor + 128 + tempAdj * 0.6 + brightAdj * 1.5, 0, 255),
  };
}

export function getRelativeLuminance(rgb: RGB): number {
  const r = srgbToLinear(rgb.r);
  const g = srgbToLinear(rgb.g);
  const b = srgbToLinear(rgb.b);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function getContrastRatio(hex1: string, hex2: string): number {
  const l1 = getRelativeLuminance(hexToRgb(hex1));
  const l2 = getRelativeLuminance(hexToRgb(hex2));
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return Number(((lighter + 0.05) / (darker + 0.05)).toFixed(2));
}

export function getTemperatureLabel(rgb: RGB): string {
  const warmth = rgb.r - rgb.b;
  if (warmth > 45) return 'Warm · 3200K';
  if (warmth < -30) return 'Cool · 7400K';
  return 'Neutral · 5600K';
}

export function estimateWavelengthNm(hue: number): number {
  const h = ((hue % 360) + 360) % 360;
  // Approximate perceptual mapping from hue degrees to visible spectrum nm
  const nm = Math.round(650 - (h / 300) * 250);
  return clamp(nm, 390, 700);
}

export function generateTintsAndShades(hex: string): string[] {
  const rgb = hexToRgb(hex);
  const hsl = rgbToHsl(rgb.r, rgb.g, rgb.b);
  const steps = [
    Math.min(94, hsl.l + 28),
    Math.min(84, hsl.l + 14),
    hsl.l,
    Math.max(18, hsl.l - 18),
    Math.max(8, hsl.l - 34),
  ];
  return steps.map((l) => rgbToHex(hslToRgb(hsl.h, hsl.s, l)));
}

export type HarmonyMode =
  | 'Complementary'
  | 'Analogous'
  | 'Triadic'
  | 'Split Complementary'
  | 'Tetradic'
  | 'Square'
  | 'Monochromatic';

export interface HarmonyNode {
  role: string;
  name: string;
  hex: string;
  angleOffset: number;
}

export function generateHarmonyNodes(h: number, s: number, l: number, mode: HarmonyMode): HarmonyNode[] {
  const makeHex = (hueOffset: number, satOverride?: number, lightOverride?: number) =>
    rgbToHex(
      hslToRgb(
        (h + hueOffset + 360) % 360,
        satOverride ?? s,
        lightOverride ?? l
      )
    );

  switch (mode) {
    case 'Complementary':
      return [
        { role: 'Primary', name: 'Base Key', hex: makeHex(0), angleOffset: 0 },
        { role: 'Accent', name: 'Direct Complement', hex: makeHex(180), angleOffset: 180 },
        { role: 'Highlight', name: 'Soft Tint', hex: makeHex(0, Math.max(20, s - 15), Math.min(88, l + 20)), angleOffset: 0 },
        { role: 'Surface', name: 'Deep Ground', hex: makeHex(180, Math.max(15, s - 45), 10), angleOffset: 180 },
      ];
    case 'Analogous':
      return [
        { role: 'Primary', name: 'Center Hue', hex: makeHex(0), angleOffset: 0 },
        { role: 'Accent', name: 'Adjacent +30°', hex: makeHex(30), angleOffset: 30 },
        { role: 'Highlight', name: 'Adjacent -30°', hex: makeHex(-30), angleOffset: 330 },
        { role: 'Surface', name: 'Deep Tone', hex: makeHex(15, Math.max(15, s - 40), 10), angleOffset: 15 },
      ];
    case 'Split Complementary':
      return [
        { role: 'Primary', name: 'Base Anchor', hex: makeHex(0), angleOffset: 0 },
        { role: 'Accent', name: 'Split +150°', hex: makeHex(150), angleOffset: 150 },
        { role: 'Highlight', name: 'Split +210°', hex: makeHex(210), angleOffset: 210 },
        { role: 'Surface', name: 'Obsidian Tone', hex: makeHex(0, Math.max(15, s - 50), 9), angleOffset: 0 },
      ];
    case 'Tetradic':
      return [
        { role: 'Primary', name: 'Vertex 0°', hex: makeHex(0), angleOffset: 0 },
        { role: 'Accent', name: 'Vertex +60°', hex: makeHex(60), angleOffset: 60 },
        { role: 'Highlight', name: 'Vertex +180°', hex: makeHex(180), angleOffset: 180 },
        { role: 'Surface', name: 'Vertex +240°', hex: makeHex(240), angleOffset: 240 },
      ];
    case 'Square':
      return [
        { role: 'Primary', name: 'Quad 0°', hex: makeHex(0), angleOffset: 0 },
        { role: 'Accent', name: 'Quad 90°', hex: makeHex(90), angleOffset: 90 },
        { role: 'Highlight', name: 'Quad 180°', hex: makeHex(180), angleOffset: 180 },
        { role: 'Surface', name: 'Quad 270°', hex: makeHex(270), angleOffset: 270 },
      ];
    case 'Monochromatic':
      return [
        { role: 'Primary', name: 'Core Hue', hex: makeHex(0), angleOffset: 0 },
        { role: 'Accent', name: 'Luminous Tint', hex: makeHex(0, s, Math.min(86, l + 18)), angleOffset: 0 },
        { role: 'Highlight', name: 'High Key', hex: makeHex(0, Math.max(25, s - 20), Math.min(94, l + 28)), angleOffset: 0 },
        { role: 'Surface', name: 'Deep Shade', hex: makeHex(0, Math.min(95, s + 5), Math.max(10, l - 44)), angleOffset: 0 },
      ];
    case 'Triadic':
    default:
      return [
        { role: 'Primary', name: 'Triad Key', hex: makeHex(0), angleOffset: 0 },
        { role: 'Accent', name: 'Triad +120°', hex: makeHex(120), angleOffset: 120 },
        { role: 'Highlight', name: 'Triad +240°', hex: makeHex(240), angleOffset: 240 },
        { role: 'Surface', name: 'Obsidian Navy', hex: makeHex(0, Math.max(15, s - 45), 8), angleOffset: 0 },
      ];
  }
}
