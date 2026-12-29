// Formatação de horários, dias e medidas. Os horários do Open-Meteo já estão no fuso
// da cidade ("2026-10-07T14:00"), então são lidos como texto, sem converter fuso.

const WEEKDAYS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const WEEKDAYS_LONG = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const MONTHS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

export function round(n: number) {
  return Math.round(n);
}

export function hourLabel(time: string) {
  return `${Number(time.slice(11, 13))}h`;
}

export function clockLabel(time: string) {
  return time.slice(11, 16);
}

export function minutesOfDay(time: string) {
  return Number(time.slice(11, 13)) * 60 + Number(time.slice(14, 16));
}

function dateFromIso(date: string) {
  const [y, m, d] = date.slice(0, 10).split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function weekdayLabel(date: string, todayDate: string, long = false) {
  if (date.slice(0, 10) === todayDate.slice(0, 10)) return 'Hoje';
  const day = dateFromIso(date).getDay();
  return long ? WEEKDAYS_LONG[day] : WEEKDAYS[day];
}

export function shortDate(date: string) {
  const d = dateFromIso(date);
  return `${d.getDate()} ${MONTHS[d.getMonth()]}`;
}

const DIRECTIONS = ['N', 'NE', 'L', 'SE', 'S', 'SO', 'O', 'NO'];

export function windDirectionLabel(deg: number) {
  return DIRECTIONS[Math.round((((deg % 360) + 360) % 360) / 45) % 8];
}

export function uvLevel(uv: number): { label: string; tone: 'good' | 'warn' | 'bad' } {
  if (uv < 3) return { label: 'Baixo', tone: 'good' };
  if (uv < 6) return { label: 'Moderado', tone: 'warn' };
  if (uv < 8) return { label: 'Alto', tone: 'warn' };
  if (uv < 11) return { label: 'Muito alto', tone: 'bad' };
  return { label: 'Extremo', tone: 'bad' };
}

export function aqiLevel(aqi: number): { label: string; tone: 'good' | 'warn' | 'bad' } {
  if (aqi <= 50) return { label: 'Boa', tone: 'good' };
  if (aqi <= 100) return { label: 'Moderada', tone: 'warn' };
  if (aqi <= 150) return { label: 'Ruim para sensíveis', tone: 'bad' };
  if (aqi <= 200) return { label: 'Ruim', tone: 'bad' };
  return { label: 'Muito ruim', tone: 'bad' };
}

export function daylightLabel(sunrise: string, sunset: string) {
  const total = Math.max(0, minutesOfDay(sunset) - minutesOfDay(sunrise));
  return `${Math.floor(total / 60)}h ${String(total % 60).padStart(2, '0')}min de luz`;
}

export function placeSubtitle(admin1?: string, country?: string) {
  return [admin1, country].filter(Boolean).join(', ');
}

export function updatedLabel(timestamp: number) {
  const d = new Date(timestamp);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

// "29/12 ÀS 14:32" para dados guardados, que podem ser de outro dia
export function savedLabel(timestamp: number) {
  const d = new Date(timestamp);
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')} ÀS ${updatedLabel(timestamp)}`;
}

const MONTHS_LONG = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

// "QUARTA, 7 DE OUTUBRO" para o cabeçalho da edição
export function mastheadDate(date: string) {
  const d = dateFromIso(date);
  return `${WEEKDAYS_LONG[d.getDay()]}, ${d.getDate()} de ${MONTHS_LONG[d.getMonth()]}`.toUpperCase();
}

// "7 DE OUTUBRO"
export function dayMonth(date: string) {
  const d = dateFromIso(date);
  return `${d.getDate()} de ${MONTHS_LONG[d.getMonth()]}`;
}
