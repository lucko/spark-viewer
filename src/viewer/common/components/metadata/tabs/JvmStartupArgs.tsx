import { useMemo, useState } from 'react';
import { SystemStatistics as SystemStatisticsProto } from '../../../../proto/spark_pb';
import { valueType } from '../../../util/format';

export interface JvmStartupArgsProps {
    systemStatistics: SystemStatisticsProto;
}

interface FlagGroup {
    title: string;
    flags: string[];
}

const GROUPS: { title: string; test: (flag: string) => boolean }[] = [
    {
        title: 'Memory',
        test: f =>
            /^-Xm[sxn]/.test(f) ||
            /^-Xss/.test(f) ||
            /^-XX:[+-]?\w*(Heap|Metaspace|RAM|DirectMemory|NewSize|AlwaysPreTouch|LargePages)/.test(
                f
            ),
    },
    {
        title: 'Garbage collection',
        test: f =>
            /^-XX:[+-]?(Use\w*GC|G1|Z[A-Z]|Shenandoah|Parallel|ConcGC|MaxGC|GC|SurvivorRatio|MaxTenuring|InitiatingHeapOccupancy)/.test(
                f
            ),
    },
    { title: 'JVM options', test: f => f.startsWith('-XX:') },
    { title: 'System properties', test: f => f.startsWith('-D') },
    { title: 'Other', test: () => true },
];

// GC flags are matched before memory flags, so that e.g. -XX:G1HeapRegionSize
// or -XX:G1NewSizePercent aren't caught by the Memory "Heap"/"NewSize" match.
// (GROUPS order above is the display order.)
const MATCH_ORDER = [
    'Garbage collection',
    'Memory',
    'JVM options',
    'System properties',
    'Other',
].map(title => GROUPS.findIndex(g => g.title === title));

// Prefixes that start a new JVM argument. Splitting only before these (rather
// than before any '-') keeps values such as "-Dlauncher.args=--nogui --port 1"
// intact. Only known "--" JVM options start a new argument.
const FLAG_START =
    /\s+(?=-(?:XX:|X|D|ea\b|da\b|esa\b|dsa\b|enableassertions|disableassertions|javaagent|agentlib|agentpath|server\b|client\b|cp\b|classpath\b|verbose|jar\b|splash|showversion|version\b|-(?:add-|enable-|illegal-|sun-misc-|module|upgrade-module|limit-modules|patch-module|class-path|source\b)))/;

/**
 * Splits the raw JVM arguments string into individual flags. Splits on
 * whitespace followed by a known flag prefix, so that values containing
 * spaces (or ' -') are kept together.
 */
export function parseJvmArgs(vmArgs: string): string[] {
    return vmArgs.trim().split(FLAG_START).filter(Boolean);
}

function groupFlags(flags: string[]): FlagGroup[] {
    const groups: FlagGroup[] = GROUPS.map(g => ({
        title: g.title,
        flags: [],
    }));
    for (const flag of flags) {
        const index = MATCH_ORDER.find(i => GROUPS[i].test(flag))!;
        groups[index].flags.push(flag);
    }
    return groups.filter(g => g.flags.length);
}

export default function JvmStartupArgs({
    systemStatistics,
}: JvmStartupArgsProps) {
    const vmArgs = systemStatistics.java!.vmArgs;
    const groups = useMemo(() => groupFlags(parseJvmArgs(vmArgs)), [vmArgs]);
    const count = groups.reduce((acc, g) => acc + g.flags.length, 0);
    const [showRaw, setShowRaw] = useState(false);

    return (
        <div className="jvm-flags">
            <div className="jvm-flags-header">
                <p className="md-intro">
                    The JVM was started with <span>{count}</span> argument
                    {count === 1 ? '' : 's'}.
                </p>
                <div className="md-segmented" role="group" aria-label="Display">
                    <button
                        className={showRaw ? undefined : 'toggled'}
                        aria-pressed={!showRaw}
                        onClick={() => setShowRaw(false)}
                    >
                        Grouped
                    </button>
                    <button
                        className={showRaw ? 'toggled' : undefined}
                        aria-pressed={showRaw}
                        onClick={() => setShowRaw(true)}
                    >
                        Raw
                    </button>
                </div>
            </div>
            {showRaw && (
                <pre className="jvm-flags-raw">
                    {/* keep each argument together when wrapping; the
                        selected/copied text is still the original string */}
                    {vmArgs
                        .split(/(\s+)/)
                        .map((token, i) =>
                            /^\s*$/.test(token) ? (
                                token
                            ) : (
                                <span key={i}>{token}</span>
                            )
                        )}
                </pre>
            )}
            {!showRaw && (
                <div className="jvm-flag-groups">
                    {groups.map(group => (
                        <section key={group.title}>
                            <h3>
                                {group.title} <span>{group.flags.length}</span>
                            </h3>
                            {group.title === 'System properties' ? (
                                <table>
                                    <tbody>
                                        {group.flags.map((flag, i) => {
                                            const [key, ...rest] = flag
                                                .substring(2)
                                                .split('=');
                                            return (
                                                <tr key={i}>
                                                    <td className="flag-key">
                                                        {key}
                                                    </td>
                                                    <td
                                                        className={`flag-value md-value-${valueType(
                                                            rest.join('=')
                                                        )}`}
                                                    >
                                                        {rest.join('=')}
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            ) : (
                                <ul>
                                    {group.flags.map((flag, i) => (
                                        <li key={i}>
                                            <Flag flag={flag} />
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </section>
                    ))}
                </div>
            )}
        </div>
    );
}

// -Xmx32G style memory flags: the size is the value
const X_MEMORY = /^(Xms|Xmx|Xss|Xmn)(.+)$/;

/**
 * Renders a single flag as a muted prefix (-XX:, -D, --, -), an optional
 * +/- switch, the key, and a value coloured by type.
 */
function Flag({ flag }: { flag: string }) {
    // -X options (-Xmx, -Xlog:…) are options in their own right, so the X
    // belongs to the key rather than the prefix
    const prefix = /^(-XX:|--|-D|-)/.exec(flag)?.[1] ?? '';
    let rest = flag.substring(prefix.length);

    let sign: string | undefined;
    if (prefix === '-XX:' && (rest[0] === '+' || rest[0] === '-')) {
        sign = rest[0];
        rest = rest.substring(1);
    }

    let key = rest;
    let separator = '';
    let value: string | undefined;
    const eq = rest.indexOf('=');
    const xMemory = prefix === '-' ? X_MEMORY.exec(rest) : null;
    if (eq !== -1) {
        key = rest.substring(0, eq);
        separator = '=';
        value = rest.substring(eq + 1);
    } else if (xMemory) {
        [, key, value] = xMemory;
    }

    return (
        <code>
            <span className="flag-prefix">{prefix}</span>
            {sign && (
                <span className={sign === '+' ? 'flag-on' : 'flag-off'}>
                    {sign}
                </span>
            )}
            <span className="flag-key">{key}</span>
            {separator}
            {value !== undefined && (
                <span className={`md-value-${valueType(value)}`}>{value}</span>
            )}
        </code>
    );
}
