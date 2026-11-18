// Blur de verdade só onde ele é barato: iOS e Android 12+ (API 31, RenderNode).
// Android antigo e web usam o vidro mais opaco, sem desfoque.
export function canBlur(os: string, version: number | string): boolean {
  if (os === 'ios') return true;
  if (os === 'android') return Number(version) >= 31;
  return false;
}
