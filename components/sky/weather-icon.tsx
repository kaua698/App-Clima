import React from 'react';
import Svg, { Circle, Path } from 'react-native-svg';

import { colors } from '@/constants/theme';
import type { ConditionKind } from '@/types/weather';

const CLOUD_HIGH = 'M7.4 14.5h9.4a3.8 3.8 0 0 0 .4-7.6 5.2 5.2 0 0 0-10-1.1 4.4 4.4 0 0 0 .2 8.7z';
const CLOUD_LOW = 'M7.4 18.5h9.4a3.8 3.8 0 0 0 .4-7.6 5.2 5.2 0 0 0-10-1.1 4.4 4.4 0 0 0 .2 8.7z';
const SMALL_CLOUD = 'M9.6 19.5h7.7a3.4 3.4 0 0 0 .3-6.8 4.6 4.6 0 0 0-8.8-.6 3.7 3.7 0 0 0 .8 7.4z';

// Ícones de traço para as 8 condições (variante noturna em limpo e parcial)
export function WeatherIcon({ kind, night = false, size = 22, color = colors.ink }: { kind: ConditionKind; night?: boolean; size?: number; color?: string }) {
  const stroke = { stroke: color, strokeWidth: 1.6, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' };

  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {kind === 'clear' && !night ? (
        <>
          <Circle cx={12} cy={12} r={4.2} {...stroke} />
          <Path d="M12 2.6v2M12 19.4v2M2.6 12h2M19.4 12h2M5.4 5.4l1.4 1.4M17.2 17.2l1.4 1.4M5.4 18.6l1.4-1.4M17.2 6.8l1.4-1.4" {...stroke} />
        </>
      ) : null}
      {kind === 'clear' && night ? <Path d="M19 14.6A7.4 7.4 0 0 1 9.4 5a7.4 7.4 0 1 0 9.6 9.6z" {...stroke} /> : null}
      {kind === 'partly' && !night ? (
        <>
          <Path d="M8.6 5.6a3.4 3.4 0 0 1 4.6 2.2M8.6 2.6v1.2M3.4 8.6h1.2M4.9 4.9l.9.9M12.3 4.9l-.9.9" {...stroke} />
          <Path d={SMALL_CLOUD} {...stroke} />
        </>
      ) : null}
      {kind === 'partly' && night ? (
        <>
          <Path d="M11.6 7.4A4.4 4.4 0 0 1 6 3.2a4.4 4.4 0 1 0 5.6 4.2z" {...stroke} />
          <Path d={SMALL_CLOUD} {...stroke} />
        </>
      ) : null}
      {kind === 'cloudy' ? <Path d={CLOUD_LOW} {...stroke} /> : null}
      {kind === 'fog' ? <Path d="M5 8h14M3.5 12h17M6 16h12M8.5 20h7" {...stroke} /> : null}
      {kind === 'drizzle' ? (
        <>
          <Path d={CLOUD_HIGH} {...stroke} />
          <Path d="M9 18.2v.4M12.5 19.4v.4M16 18.2v.4" {...stroke} />
        </>
      ) : null}
      {kind === 'rain' ? (
        <>
          <Path d={CLOUD_HIGH} {...stroke} />
          <Path d="M9.2 17.4l-1 2.6M12.7 17.4l-1 2.6M16.2 17.4l-1 2.6" {...stroke} />
        </>
      ) : null}
      {kind === 'storm' ? (
        <>
          <Path d={CLOUD_HIGH} {...stroke} />
          <Path d="M12.8 15.6l-2.2 3.4h3l-2.2 3.4" {...stroke} />
        </>
      ) : null}
      {kind === 'snow' ? (
        <>
          <Path d={CLOUD_HIGH} {...stroke} />
          <Path d="M9 18.4h.01M12.5 20h.01M16 18.4h.01" {...stroke} strokeWidth={2.6} />
        </>
      ) : null}
    </Svg>
  );
}
