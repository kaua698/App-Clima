import { buildCurve } from '@/utils/chart';

const series = Array.from({ length: 48 }, (_, i) => 20 + (i % 10));

test('48 pontos vão de ponta a ponta', () => {
  const c = buildCurve(series, 330, 140);
  expect(c.points).toHaveLength(48);
  expect(c.points[0].x).toBe(0);
  expect(c.points[47].x).toBe(330);
});

test('a mínima fica embaixo e a máxima em cima', () => {
  const c = buildCurve([10, 20], 100, 140);
  expect(c.points[0].y).toBe(126);
  expect(c.points[1].y).toBe(14);
});

test('linha começa em M0 e a área fecha', () => {
  const c = buildCurve(series, 330, 140);
  expect(c.line.startsWith('M0,')).toBe(true);
  expect(c.area.endsWith('Z')).toBe(true);
});

test('temperatura constante não gera NaN', () => {
  expect(buildCurve([22, 22, 22], 300, 140).line).not.toMatch(/NaN/);
});

test('um ponto só não gera NaN', () => {
  expect(buildCurve([22], 300, 140).line).not.toMatch(/NaN/);
});

test('sem horas devolve caminhos vazios sem quebrar', () => {
  const c = buildCurve([], 300, 140);
  expect(c.points).toHaveLength(0);
  expect(c.line).toBe('');
  expect(c.area).toBe('');
});
