import { glassStyle, heatFont } from '@/constants/theme';

test.each([
  [10, 'Outfit_200ExtraLight'],
  [16, 'Outfit_300Light'],
  [24, 'Outfit_400Regular'],
  [30, 'Outfit_500Medium'],
])('heatFont(%d) usa %s', (t, f) => {
  expect(heatFont(t)).toBe(f);
});

const alpha = (c: string) => Number(c.match(/([\d.]+)\)$/)![1]);

test('fallback sem blur fica 0,12 mais opaco', () => {
  expect(alpha(glassStyle(2, false).overlay[0])).toBeCloseTo(alpha(glassStyle(2, true).overlay[0]) + 0.12, 2);
});

test('fallback nunca passa de 0,92', () => {
  expect(alpha(glassStyle(3, false).overlay[0])).toBeLessThanOrEqual(0.92);
});

test('céu escuro (noite/tempestade) deixa o vidro 0,18 mais branco', () => {
  expect(alpha(glassStyle(2, true, true).overlay[0])).toBeCloseTo(alpha(glassStyle(2, true).overlay[0]) + 0.18, 2);
});
