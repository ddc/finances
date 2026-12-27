export interface PieSlice {
  name: string;
  value: number;
  fill: string;
  symbol?: string;
}

export interface SliceSort {
  key: "name" | "value";
  descending: boolean;
}

export function sortSlices(slices: PieSlice[], { key, descending }: SliceSort): PieSlice[] {
  const direction = descending ? -1 : 1;
  return [...slices].sort((a, b) =>
    direction * (key === "name" ? a.name.localeCompare(b.name) : a.value - b.value));
}

export function visibleSlices(slices: PieSlice[], selected: string[]): PieSlice[] {
  const visible = slices.filter((slice) => selected.includes(slice.name));
  return visible.length > 0 ? visible : slices;
}

export function toggleSlice(slices: PieSlice[], selected: string[], name: string, append: boolean): string[] {
  const visible = visibleSlices(slices, selected).map((slice) => slice.name);
  if (!append) return visible.length === 1 && visible[0] === name ? [] : [name];
  return visible.includes(name) ? visible.filter((other) => other !== name) : [...visible, name];
}
