import { Color, WidgetFormat } from '../components/widgets/format';

/*
 * Every "is this value good, worrying or bad?" threshold used by the widgets
 * and metadata tabs lives here, so the colour of a value is the same wherever
 * it's shown.
 *
 * Limits are inclusive: a value that reaches a limit takes that colour.
 * - Higher is worse ({@link colorAbove}): at or above `yellow` is yellow, at
 *   or above `red` is red.
 * - Lower is worse ({@link colorBelow}): at or below `yellow` is yellow, at or
 *   below `red` is red.
 */

const { green, yellow, red } = WidgetFormat.colors;
const neutral: Color = 'var(--text-white)';

interface Limits {
    yellow: number;
    red: number;
}

/** Higher is worse. */
function colorAbove(value: number, limits: Limits): Color {
    if (value >= limits.red) return red;
    if (value >= limits.yellow) return yellow;
    return green;
}

/** Lower is worse. */
function colorBelow(value: number, limits: Limits): Color {
    if (value <= limits.red) return red;
    if (value <= limits.yellow) return yellow;
    return green;
}

// --- usage (fractions 0..1) -------------------------------------------------

const CPU: Limits = { yellow: 0.65, red: 0.9 };
const MEMORY: Limits = { yellow: 0.65, red: 0.9 };
const DISK: Limits = { yellow: 0.8, red: 0.95 };

/** CPU usage, as a fraction of 1. */
export function cpuColor(usage: number): Color {
    return colorAbove(usage, CPU);
}

/** Memory usage, as a fraction of 1. */
export function memoryColor(usage: number): Color {
    return colorAbove(usage, MEMORY);
}

/** Disk usage, as a fraction of 1. */
export function diskColor(usage: number): Color {
    return colorAbove(usage, DISK);
}

// --- game / network latency -------------------------------------------------

const PING: Limits = { yellow: 100, red: 200 };

const DEFAULT_MAX_IDEAL_MSPT = 50;
const DEFAULT_TARGET_TPS = 20;

/** Ping, in ms. */
export function pingColor(ms: number): Color {
    return colorAbove(ms, PING);
}

/**
 * MSPT, in ms: red at the game's ideal maximum (50ms if unknown), yellow at
 * 80% of it.
 */
export function msptColor(mspt: number, gameMaxIdealMspt: number): Color {
    const max =
        gameMaxIdealMspt > 0 ? gameMaxIdealMspt : DEFAULT_MAX_IDEAL_MSPT;
    return colorAbove(mspt, { yellow: max * 0.8, red: max });
}

/**
 * TPS: yellow at 90% of the game's target (20 if unknown), red at 80% of it.
 */
export function tpsColor(tps: number, gameTargetTps: number): Color {
    const target = gameTargetTps > 0 ? gameTargetTps : DEFAULT_TARGET_TPS;
    return colorBelow(tps, { yellow: target * 0.9, red: target * 0.8 });
}

// --- garbage collection -----------------------------------------------------

interface GcRule {
    /** Average time per collection, in ms. Omitted for concurrent work. */
    time?: Limits;
    /** Average time between collections, in ms. */
    frequency: Limits;
}

const DEFAULT_GC: GcRule = {
    time: { yellow: 50, red: 150 },
    frequency: { yellow: 20000, red: 10000 },
};

// Low-pause collectors (ZGC, Shenandoah) report pauses and concurrent cycles
// separately. Pauses should be tiny; cycles run alongside the application, so
// their duration isn't a stall and isn't coloured. Note:
// - "ZGC" (JDK 11-16) times whole concurrent cycles, not pauses.
// - "G1 Concurrent GC" (JDK 20+) reports G1's Remark/Cleanup pauses, which do
//   stop the application, so it uses the default limits.
const LOW_PAUSE_FREQUENCY: Limits = { yellow: 2000, red: 500 };

// thresholds for G1 taken from aikar/timings
// https://github.com/aikar/timings/blob/master/src/js/ui/ServerInfo.jsx#L20
const GC_RULES: { test: (name: string) => boolean; rule: GcRule }[] = [
    {
        test: name => name === 'G1 Young Generation',
        rule: {
            time: { yellow: 75, red: 150 },
            frequency: { yellow: 5000, red: 2000 },
        },
    },
    {
        test: name => name === 'G1 Old Generation',
        rule: {
            time: { yellow: 30, red: 50 },
            // any old gen collection at all is shown as red
            frequency: { yellow: Infinity, red: Infinity },
        },
    },
    {
        test: name => name === 'ZGC' || / Cycles$/.test(name),
        rule: { frequency: LOW_PAUSE_FREQUENCY },
    },
    {
        test: name => / Pauses$/.test(name),
        rule: {
            time: { yellow: 10, red: 15 },
            frequency: LOW_PAUSE_FREQUENCY,
        },
    },
];

function gcRule(name: string): GcRule {
    return GC_RULES.find(r => r.test(name))?.rule ?? DEFAULT_GC;
}

/** Whether this collector runs concurrently (its time isn't a pause). */
export function gcIsConcurrent(name: string): boolean {
    return !gcRule(name).time;
}

/** Average time per collection, in ms. Concurrent collectors are neutral. */
export function gcTimeColor(name: string, avgTimeMs: number): Color {
    const { time } = gcRule(name);
    return time ? colorAbove(avgTimeMs, time) : neutral;
}

/** Average time between collections, in ms. 0 means it hasn't run. */
export function gcFrequencyColor(name: string, avgFrequencyMs: number): Color {
    if (avgFrequencyMs === 0) return green;
    return colorBelow(avgFrequencyMs, gcRule(name).frequency);
}

// --- network ----------------------------------------------------------------

export type NetworkLevel = 'negligible' | 'normal' | 'high';

/** Below `negligible` is negligible; at or above `high` is high. */
interface NetworkLimits {
    negligible: number;
    high: number;
}

const NETWORK: Record<'bytes' | 'packets', NetworkLimits> = {
    bytes: { negligible: 1024, high: 10 * 1024 * 1024 }, // 1 KB/s, 10 MB/s
    packets: { negligible: 10, high: 10000 }, // per second
};

/** How notable a per-second network rate is, used to emphasise busy links. */
export function networkLevel(
    value: number,
    unit: 'bytes' | 'packets'
): NetworkLevel {
    const limits = NETWORK[unit];
    if (value >= limits.high) return 'high';
    if (value < limits.negligible) return 'negligible';
    return 'normal';
}
