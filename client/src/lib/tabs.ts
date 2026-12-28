export function tabIdFor(panelId: string, id: string) {
  return `${panelId}-tab-${id || 'all'}`;
}
