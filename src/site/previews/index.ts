import type { ColorScheme } from '../colorScheme';

const files = import.meta.glob<string>('./*/*.gif', { eager: true, query: '?url', import: 'default' });

export function previewUrl(id: string, scheme: ColorScheme): string | undefined {
  return files[`./${scheme}/${id}.gif`];
}
