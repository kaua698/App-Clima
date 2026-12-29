// Curva suave para o gráfico de 48 horas (quadráticas pelos pontos médios)
export function buildCurve(values: number[], width: number, height: number, padTop = 14, padBottom = 14) {
  if (values.length === 0) return { line: '', area: '', points: [] as { x: number; y: number }[] };
  const min = Math.min(...values);
  const span = Math.max(...values) - min || 1;
  const usable = height - padTop - padBottom;
  const step = values.length > 1 ? width / (values.length - 1) : 0;
  const points = values.map((v, i) => ({ x: i * step, y: padTop + (1 - (v - min) / span) * usable }));

  const f = (n: number) => Math.round(n * 10) / 10;
  let line = `M${f(points[0].x)},${f(points[0].y)}`;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    line += ` Q${f(a.x)},${f(a.y)} ${f((a.x + b.x) / 2)},${f((a.y + b.y) / 2)}`;
  }
  const last = points[points.length - 1];
  line += ` L${f(last.x)},${f(last.y)}`;
  const area = `${line} L${f(width)},${f(height)} L0,${f(height)} Z`;

  return { line, area, points };
}
