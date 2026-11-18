import { skyScene } from '@/constants/sky';

const KINDS = ['clear', 'partly', 'cloudy', 'fog', 'drizzle', 'rain', 'storm', 'snow'] as const;

test('sempre 6 nuvens, de dia e de noite', () => {
  KINDS.forEach((k) => {
    expect(skyScene(k, true).clouds).toHaveLength(6);
    expect(skyScene(k, false).clouds).toHaveLength(6);
  });
});

test('céu limpo de dia: sol cheio, sem chuva, sem nuvens', () => {
  const s = skyScene('clear', true);
  expect(s.sun).toBe('full');
  expect(s.precip).toBeNull();
  expect(s.clouds.every((c) => c.opacity === 0)).toBe(true);
  expect(s.topInkLight).toBe(false);
});

test('trovoada: clarão, 36 traços e texto do topo claro', () => {
  const s = skyScene('storm', true);
  expect(s.flash).toBe(true);
  expect(s.precip).toMatchObject({ type: 'storm', count: 36 });
  expect(s.topInkLight).toBe(true);
});

test('noite limpa: lua e estrelas no lugar do sol', () => {
  const s = skyScene('clear', false);
  expect(s.sun).toBeNull();
  expect(s.moon).toBe(true);
  expect(s.stars).toBe(true);
  expect(s.topInkLight).toBe(true);
});

test('neblina: faixas e sol difuso', () => {
  const s = skyScene('fog', true);
  expect(s.fog).toBe(true);
  expect(s.sun).toBe('fog');
});

test('neve: 26 flocos', () => {
  expect(skyScene('snow', true).precip).toMatchObject({ type: 'snow', count: 26 });
});

test('chuva de noite: sem lua, sem estrelas', () => {
  const s = skyScene('rain', false);
  expect(s.moon).toBe(false);
  expect(s.stars).toBe(false);
});
