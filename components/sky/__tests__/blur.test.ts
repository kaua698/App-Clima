import { canBlur } from '@/components/sky/blur-support';

test('iOS sempre desfoca', () => expect(canBlur('ios', '17.4')).toBe(true));
test('Android 11 (API 30) cai no fallback', () => expect(canBlur('android', 30)).toBe(false));
test('Android 12 (API 31) desfoca', () => expect(canBlur('android', 31)).toBe(true));
test('web usa o fallback', () => expect(canBlur('web', 0)).toBe(false));
