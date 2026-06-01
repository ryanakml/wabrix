import { useId } from 'react';
import { motion } from 'motion/react';
import { useMotionPreference } from '../../preferences/motionPreference';
import { dayLabel, type Point } from './metrics';

export type ChartColor = 'blue' | 'purple' | 'green';
type Coordinate = [number, number];

const EASE_STEEP = [0.22, 1, 0.36, 1] as const;
const SHORT_DATE = new Intl.DateTimeFormat('en-US', { month: 'numeric', day: 'numeric', timeZone: 'UTC' });

const bars = {
  blue: { group: 'inbound-months', height: 'h-[118px]', plot: 'h-[92px]', bar: 'sm:w-[14px]' },
  purple: { group: 'rag-months', height: 'h-[115px]', plot: 'h-[88px]', bar: 'sm:w-[14px]' },
  green: { group: 'webhook-months', height: 'h-[115px]', plot: 'h-[88px]', bar: 'sm:w-[13px]' },
} as const;

const trends = {
  blue: { group: 'handoffs-days', width: 380, height: 115, left: 10, right: 372, top: 16, bottom: 105, css: 'h-[110px]', radius: 3 },
  purple: { group: 'latency-days', width: 220, height: 56, left: 6, right: 214, top: 8, bottom: 54, css: 'h-[52px]', radius: 2.5 },
  green: { group: 'edge-latency-months', width: 360, height: 105, left: 8, right: 352, top: 17, bottom: 98, css: 'h-[100px]', radius: 2.5 },
} as const;

function Tick({ at, color, current, first = false }: {
  at: number; color: ChartColor; current: boolean; first?: boolean;
}) {
  return (
    <span data-chart-tick-label title={dayLabel(at)}
      className={`inline-flex items-center justify-center leading-none whitespace-nowrap ${current
        ? 'px-1 py-0.5 rounded-full text-[8.5px] sm:text-[9.5px] font-semibold'
        : 'text-[9px] sm:text-[10px]'} ${first && !current ? 'rounded-full border border-[var(--bento-neutral-ring)] px-1 py-0.5' : ''}`}
      style={current ? { backgroundColor: `var(--bento-${color}-bar)`, color: `var(--bento-${color}-pill-fg)` }
        : { color: `var(--bento-${color}-muted)` }}>
      {SHORT_DATE.format(at)}
    </span>
  );
}

export function Columns({ series, color }: { series: Point[]; color: ChartColor }) {
  const { preference, reducedMotion: reduced } = useMotionPreference();
  const { group, height, plot, bar } = bars[color];
  const maximum = Math.max(1, ...series.map(({ value }) => value ?? 0));
  return (
    <div key={preference} data-chart-bar-group={group}
      className={`${height} relative flex items-end justify-between gap-1 sm:gap-2.5 sm:px-1`} aria-hidden="true">
      {color === 'green' && (
        <div className="absolute left-1 right-1 bottom-[62px] border-t border-dashed border-[var(--bento-green-target)] opacity-50" />
      )}
      {series.map(({ at, value }, index) => {
        const percent = value === null ? 0 : value / maximum * 100;
        return (
          <div key={at} data-bar-height={percent} className="relative flex-1 flex flex-col items-center justify-end h-full gap-2 min-w-0">
            <motion.div className={`w-full flex items-end justify-center ${plot}`}
              initial={reduced ? false : 'collapsed'} whileInView="expanded"
              viewport={{ once: true, amount: 0.2 }}>
              {value !== null && <motion.div
                variants={{ collapsed: { height: '0%' }, expanded: { height: `${percent}%` } }}
                transition={{ duration: reduced ? 0 : 0.55, delay: reduced ? 0 : index * 0.04, ease: EASE_STEEP }}
                style={{ height: reduced ? `${percent}%` : undefined, background: `var(--bento-${color}-bar)` }}
                className={`w-[9px] ${bar} rounded-t-[3px]`}
              />}
            </motion.div>
            <div className="h-[14px] flex items-center justify-center">
              <Tick at={at} color={color} current={index === series.length - 1} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

// Limit tangents in each interval so both control points stay ordered within its measured endpoints.
function monotonePath(points: Coordinate[]) {
  const seg = points.slice(1).map(([x, y], i) => (y - points[i][1]) / (x - points[i][0]));
  const slope = points.map((_, i) => {
    if (i === 0) return seg[0] ?? 0;
    if (i === points.length - 1) return seg[i - 1] ?? 0;
    const before = seg[i - 1];
    const after = seg[i];
    return before * after <= 0 ? 0 : 2 * before * after / (before + after);
  });
  let path = `M ${points[0].join(' ')}`;
  for (let i = 1; i < points.length; i += 1) {
    const [x0, y0] = points[i - 1];
    const [x1, y1] = points[i];
    const step = (x1 - x0) / 3;
    const delta = seg[i - 1];
    const factor = delta === 0 ? 0 : Math.min(1, 3 * Math.abs(delta) / (Math.abs(slope[i - 1]) + Math.abs(slope[i])));
    path += ` C ${x0 + step} ${y0 + slope[i - 1] * factor * step} ${x1 - step} ${y1 - slope[i] * factor * step} ${x1} ${y1}`;
  }
  return path;
}

export function Spline({ series, color, small = false }: { series: Point[]; color: ChartColor; small?: boolean }) {
  const id = useId();
  const { preference, reducedMotion: reduce } = useMotionPreference();
  const values = series.flatMap((point) => point.value === null ? [] : [point.value]);
  if (!values.length) return null;

  const frame = trends[color];
  const max = Math.max(...values);
  const min = Math.min(...values);
  const padding = Math.max((max - min) * 0.16, max * 0.08, 1);
  const low = Math.max(0, min - padding);
  const high = max + padding;
  const span = series.at(-1)!.at - series[0].at;
  const yBase = frame.bottom - 5;
  const segments: Coordinate[][] = [];
  let connected: Coordinate[] = [];
  for (const { at, value } of series) {
    if (value === null) {
      connected = [];
      continue;
    }
    if (!connected.length) segments.push(connected);
    connected.push([
      span > 0 ? frame.left + (at - series[0].at) / span * (frame.right - frame.left) : (frame.left + frame.right) / 2,
      yBase - (value - low) / (high - low) * (yBase - frame.top),
    ]);
  }
  const line = `var(--bento-${color}-line)`;
  return (
    <div aria-hidden="true">
      <motion.svg key={preference} viewBox={`0 0 ${frame.width} ${frame.height}`} preserveAspectRatio="none"
        initial={reduce ? false : 'hidden'} whileInView="drawn"
        viewport={{ once: true, amount: 0.25 }}
        className={`w-full overflow-visible ${small ? 'h-[27px]' : frame.css}`}>
        <defs>
          <linearGradient id={id} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={`var(--bento-${color}-grad)`} stopOpacity={0.22} />
            <stop offset="100%" stopColor={`var(--bento-${color}-grad)`} stopOpacity={0} />
          </linearGradient>
        </defs>
        {segments.map((points) => {
          const start = points[0];
          const end = points.at(-1)!;
          const path = monotonePath(points);
          return <g key={start[0]}>
            {points.length > 1 && <>
              <motion.path d={`${path} L ${end[0]} ${frame.bottom} L ${start[0]} ${frame.bottom} Z`} fill={`url(#${id})`}
                variants={{ hidden: { opacity: 0 }, drawn: { opacity: 1 } }}
                transition={{ duration: reduce ? 0 : 0.6, delay: reduce ? 0 : 0.25 }} />
              <motion.path d={path} data-overview-curve fill="none" stroke={line} strokeWidth={small ? 1.25 : 1.75}
                variants={{ hidden: { pathLength: 0, opacity: 0 }, drawn: { pathLength: 1, opacity: 1 } }}
                transition={{ duration: reduce ? 0 : 0.85, ease: EASE_STEEP }} />
            </>}
            {!small && [start, ...(points.length > 1 ? [end] : [])].map(([x, y], index) => (
              <motion.circle key={x} cx={x} cy={y} r={frame.radius}
                fill={color === 'purple' ? 'var(--bento-purple-dot)' : `var(--bento-${color}-bar)`}
                variants={{ hidden: { scale: 0, opacity: 0 }, drawn: { scale: 1, opacity: 1 } }}
                transition={{ duration: reduce ? 0 : 0.3, delay: reduce ? 0 : index === 0 ? 0.1 : 0.7 }} />
            ))}
            {small && points.length === 1 && <circle cx={start[0]} cy={start[1]} r={2} fill={line} />}
          </g>;
        })}
      </motion.svg>
      {!small && (
        <div data-chart-ticks={frame.group} className="flex items-center justify-between gap-0.5 mt-0.5">
          {series.filter((_, i) => color !== 'purple' || series.length < 6 || i % 2 === 0 || i === series.length - 1)
            .map(({ at }, index) => <Tick key={at} at={at} color={color} first={index === 0} current={at === series.at(-1)?.at} />)}
        </div>
      )}
    </div>
  );
}

export function Gauge({ value, color }: { value: number; color: 'blue' | 'green' }) {
  const { preference, reducedMotion: reduce } = useMotionPreference();
  const r = color === 'blue' ? 48 : 46;
  const circumference = 2 * Math.PI * r;
  const offset = circumference * (1 - Math.min(value, 100) / 100);
  return (
    <svg key={preference} className="w-full h-full -rotate-90 absolute inset-0" viewBox="0 0 120 120" aria-hidden="true">
      <circle cx="60" cy="60" r={r} fill="none" stroke="var(--bento-neutral-track)" strokeWidth="7" />
      {value > 0 && <motion.circle cx="60" cy="60" r={r} fill="none" stroke={`var(--bento-${color}-bar)`}
        strokeWidth="7" strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={reduce ? offset : undefined}
        initial={reduce ? false : { strokeDashoffset: circumference }}
        whileInView={{ strokeDashoffset: offset }}
        viewport={{ once: true, amount: 0.3 }} transition={{ duration: reduce ? 0 : 0.9, delay: reduce ? 0 : 0.12, ease: EASE_STEEP }} />}
    </svg>
  );
}
