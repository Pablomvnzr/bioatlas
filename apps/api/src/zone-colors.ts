const macrozoneColors: Record<string, string> = {
  '#ff557f': '#A17680',
  '#ff5500': '#AD7956',
  '#aaff00': '#89945F',
  '#00aaff': '#628D98',
  '#0000ff': '#667D9B',
  '#ffff00': '#AB985D',
  '#00ff7f': '#72A08A',
  '#00aa00': '#527E66',
  '#ff0000': '#A36B5D',
  '#ffaaff': '#AB8D9D',
  '#ffff7f': '#B6A37B',
  '#aa00ff': '#897393',
};

export function zoneDisplayColor(color: string, kind: string) {
  return kind === 'macrozone' ? (macrozoneColors[color.toLowerCase()] ?? color) : color;
}
