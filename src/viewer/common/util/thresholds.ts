import { Color, WidgetFormat } from '../components/widgets/format';

// Colour thresholds shared by the widgets and metadata tabs.
// Limits are inclusive.

export type NetworkLevel = 'negligible' | 'normal' | 'high';

interface Limits {
    yellow: number;
    red: number;
}

interface GcRule {
    // avg ms per collection, omitted for concurrent collectors
    time?: Limits;
    // avg ms between collections
    frequency: Limits;
}

interface NetworkLimits {
    negligible: number;
    high: number;
}

const { green, yellow, red } = WidgetFormat.colors;
const neutral: Color = 'var(--text-white)';

// usage values are fractions of 1
const CPU: Limits = { yellow: 0.65, red: 0.9 };
const MEMORY: Limits = { yellow: 0.65, red: 0.9 };
const DISK: Limits = { yellow: 0.8, red: 0.95 };

const PING: Limits = { yellow: 100, red: 200 };

const DEFAULT_MAX_IDEAL_MSPT = 50;
const DEFAULT_TARGET_TPS = 20;

const DEFAULT_GC: GcRule = {
    time: { yellow: 50, red: 150 },
    frequency: { yellow: 20000, red: 10000 },
};

// ZGC/Shenandoah report pauses and concurrent cycles separately. Cycles run
// alongside the application, so their duration isn't coloured.
// "ZGC" (JDK 11-16) times whole cycles; "G1 Concurrent GC" (JDK 20+) reports
// real Remark/Cleanup pauses, so it uses the default limits.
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

const NETWORK: Record<'bytes' | 'packets', NetworkLimits> = {
    bytes: { negligible: 1024, high: 10 * 1024 * 1024 }, // 1 KB/s, 10 MB/s
    packets: { negligible: 10, high: 10000 }, // per second
};

export function cpuColor(usage: number): Color {
    return colorAbove(usage, CPU);
}

export function memoryColor(usage: number): Color {
    return colorAbove(usage, MEMORY);
}

export function diskColor(usage: number): Color {
    return colorAbove(usage, DISK);
}

export function pingColor(ms: number): Color {
    return colorAbove(ms, PING);
}

export function msptColor(mspt: number, gameMaxIdealMspt: number): Color {
    const max =
        gameMaxIdealMspt > 0 ? gameMaxIdealMspt : DEFAULT_MAX_IDEAL_MSPT;
    return colorAbove(mspt, { yellow: max * 0.8, red: max });
}

export function tpsColor(tps: number, gameTargetTps: number): Color {
    const target = gameTargetTps > 0 ? gameTargetTps : DEFAULT_TARGET_TPS;
    return colorBelow(tps, { yellow: target * 0.9, red: target * 0.8 });
}

export function gcIsConcurrent(name: string): boolean {
    return !gcRule(name).time;
}

export function gcTimeColor(name: string, avgTimeMs: number): Color {
    const { time } = gcRule(name);
    return time ? colorAbove(avgTimeMs, time) : neutral;
}

// an average of 0 means the collector hasn't run
export function gcFrequencyColor(name: string, avgFrequencyMs: number): Color {
    if (avgFrequencyMs === 0) return green;
    return colorBelow(avgFrequencyMs, gcRule(name).frequency);
}

export function networkLevel(
    value: number,
    unit: 'bytes' | 'packets'
): NetworkLevel {
    const limits = NETWORK[unit];
    if (value >= limits.high) return 'high';
    if (value < limits.negligible) return 'negligible';
    return 'normal';
}

function colorAbove(value: number, limits: Limits): Color {
    if (value >= limits.red) return red;
    if (value >= limits.yellow) return yellow;
    return green;
}

function colorBelow(value: number, limits: Limits): Color {
    if (value <= limits.red) return red;
    if (value <= limits.yellow) return yellow;
    return green;
}

function gcRule(name: string): GcRule {
    return GC_RULES.find(r => r.test(name))?.rule ?? DEFAULT_GC;
}
