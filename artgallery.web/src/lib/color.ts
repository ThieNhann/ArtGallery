function hash(value: string): number {
  let result = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    result ^= value.charCodeAt(index);
    result = Math.imul(result, 16777619);
  }
  return result >>> 0;
}

export function coldPalette(seed: string): {
  ground: string;
  light: string;
  middle: string;
  deep: string;
  accent: string;
} {
  const value = hash(seed);
  const hue = 165 + (value % 42);
  const shift = (value >>> 8) % 12;
  return {
    ground: `hsl(${hue} 17% ${12 + (shift % 3)}%)`,
    light: `hsl(${hue - 18} 20% ${71 + (shift % 5)}%)`,
    middle: `hsl(${hue} 18% ${43 + (shift % 7)}%)`,
    deep: `hsl(${hue + 9} 25% ${18 + (shift % 4)}%)`,
    accent: `hsl(${hue - 38} 27% ${58 + (shift % 6)}%)`,
  };
}