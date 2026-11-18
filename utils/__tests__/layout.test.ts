import { layoutScale } from '@/utils/layout';

test('390 é a base', () => {
  expect(layoutScale(390)).toMatchObject({ s: 1, gutter: 16, compact: false, tiny: false });
});

test('320 limita a escala e marca tiny', () => {
  expect(layoutScale(320)).toMatchObject({ s: 0.85, gutter: 14, compact: true, tiny: true });
});

test('430 escala um pouco acima da base', () => {
  expect(layoutScale(430).s).toBeCloseTo(1.103, 2);
});

test('tablet trava a escala em 1.12 e o conteúdo em 560', () => {
  const l = layoutScale(1024);
  expect(l.s).toBe(1.12);
  expect(l.gutter).toBe(24);
  expect(l.contentWidth).toBe(560 - 48);
});
