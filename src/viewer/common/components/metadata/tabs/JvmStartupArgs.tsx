import { ComponentType, MouseEventHandler, useMemo, useState } from 'react';
import { Tooltip } from 'react-tooltip';
import { SystemStatistics as SystemStatisticsProto } from '../../../../proto/spark_pb';
import { valueType } from '../../../util/format';

const TOOLTIP_ID = 'jvm-flag-tooltip';

export interface JvmStartupArgsProps {
    systemStatistics: SystemStatisticsProto;
}

export default function JvmStartupArgs({
    systemStatistics,
}: JvmStartupArgsProps) {
    const vmArgs = systemStatistics.java!.vmArgs;
    const flags = useMemo(() => parseJvmArgs(vmArgs), [vmArgs]);
    const groups = useMemo(() => groupFlags(flags), [flags]);
    const [showRaw, setShowRaw] = useState(false);

    return (
        <div className="jvm-flags">
            <Header
                numberOfFlags={flags.length}
                showRaw={showRaw}
                setShowRaw={setShowRaw}
            />
            {showRaw ? (
                <RawDisplay vmArgs={vmArgs} />
            ) : (
                <GroupedDisplay groups={groups} />
            )}
            <Tooltip id={TOOLTIP_ID} className="jvm-flags-tooltip" clickable />
        </div>
    );
}

interface DisplayModeProps {
    showRaw: boolean;
    setShowRaw: (show: boolean) => void;
}

const Header = ({
    numberOfFlags,
    ...displayMode
}: DisplayModeProps & { numberOfFlags: number }) => (
    <div className="jvm-flags-header">
        <p className="md-intro">
            The JVM was started with <span>{numberOfFlags}</span> argument
            {numberOfFlags === 1 ? '' : 's'}.
        </p>
        <RawToggle {...displayMode} />
    </div>
);

const RawToggle = ({ showRaw, setShowRaw }: DisplayModeProps) => (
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
);

// Wrapping each argument in a span keeps it together when wrapping, while
// selected/copied text is still the original string.
const RawDisplay = ({ vmArgs }: { vmArgs: string }) => (
    <pre className="jvm-flags-raw">
        {vmArgs
            .split(/(\s+)/)
            .map((token, i) =>
                /^\s*$/.test(token) ? token : <span key={i}>{token}</span>
            )}
    </pre>
);

const GroupedDisplay = ({ groups }: { groups: FlagGroup[] }) => (
    <div className="jvm-flag-groups">
        {groups.map(group => (
            <FlagGroupSection key={group.type.title} {...group} />
        ))}
    </div>
);

const FlagGroupSection = ({ type: { title, Display }, flags }: FlagGroup) => (
    <section>
        <h3>
            {title} <span className="md-muted">({flags.length})</span>
        </h3>
        <Display flags={flags} />
    </section>
);

const FlagList = ({ flags }: { flags: string[] }) => (
    <ul>
        {flags.map((flag, i) => (
            <li key={i}>
                <Flag flag={flag} />
            </li>
        ))}
    </ul>
);

const Flag = ({ flag }: { flag: string }) => {
    const { prefix, sign, key, separator, value } = parseFlag(flag);
    return (
        <code {...getTooltipProps(flag)}>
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
};

const SystemPropertiesTable = ({ flags }: { flags: string[] }) => (
    <table>
        <tbody>
            {flags.map((flag, i) => {
                const [key, value = ''] = splitOnce(flag.slice(2), '=');
                return (
                    <tr key={i}>
                        <td className="flag-key">{key}</td>
                        <td
                            className={`flag-value md-value-${valueType(value)}`}
                            {...getTooltipProps(value)}
                        >
                            {value}
                        </td>
                    </tr>
                );
            })}
        </tbody>
    </table>
);

function getTooltipProps(text: string) {
    const hover: MouseEventHandler<HTMLElement> = ({ currentTarget: el }) => {
        // only offer a tooltip if the text has actually been cut off
        if (el.scrollWidth > el.clientWidth) {
            el.dataset.tooltipContent = text;
        } else {
            delete el.dataset.tooltipContent;
        }
    };

    return {
        'data-tooltip-id': TOOLTIP_ID,
        'onMouseEnter': hover,
    };
}

// Only split before known flag prefixes (rather than any '-') so that values
// such as "-Dlauncher.args=--nogui --port 1" stay intact.
const FLAG_START =
    /\s+(?=-(?:XX:|X|D|ea\b|da\b|esa\b|dsa\b|enableassertions|disableassertions|javaagent|agentlib|agentpath|server\b|client\b|cp\b|classpath\b|verbose|jar\b|splash|showversion|version\b|-(?:add-|enable-|illegal-|sun-misc-|module|upgrade-module|limit-modules|patch-module|class-path|source\b)))/;

function parseJvmArgs(vmArgs: string): string[] {
    return vmArgs.trim().split(FLAG_START).filter(Boolean);
}

interface FlagGroupType {
    title: string;
    matches: (flag: string) => boolean;
    matchPriority?: number;
    Display: ComponentType<{ flags: string[] }>;
}

interface FlagGroup {
    type: FlagGroupType;
    flags: string[];
}

const FLAG_GROUP_TYPES: FlagGroupType[] = [
    {
        title: 'Memory',
        matches: f =>
            /^-Xm[sxn]/.test(f) ||
            /^-Xss/.test(f) ||
            /^-XX:[+-]?\w*(Heap|Metaspace|RAM|DirectMemory|NewSize|AlwaysPreTouch|LargePages)/.test(
                f
            ),
        Display: FlagList,
    },
    {
        title: 'Garbage collection',
        matches: f =>
            /^-XX:[+-]?(Use\w*GC|G1|Z[A-Z]|Shenandoah|Parallel|ConcGC|MaxGC|GC|SurvivorRatio|MaxTenuring|InitiatingHeapOccupancy)/.test(
                f
            ),
        // ahead of Memory, so that e.g. -XX:G1HeapRegionSize isn't caught by "Heap"
        matchPriority: 1,
        Display: FlagList,
    },
    {
        title: 'JVM options',
        matches: f => f.startsWith('-XX:'),
        Display: FlagList,
    },
    {
        title: 'System properties',
        matches: f => f.startsWith('-D'),
        Display: SystemPropertiesTable,
    },
    {
        title: 'Other',
        matches: () => true,
        matchPriority: -1,
        Display: FlagList,
    },
];

const FLAG_GROUP_TYPES_BY_MATCH_PRIORITY = [...FLAG_GROUP_TYPES].sort(
    (a, b) => (b.matchPriority ?? 0) - (a.matchPriority ?? 0)
);

function groupFlags(flags: string[]): FlagGroup[] {
    const flagsByType = new Map<FlagGroupType, string[]>();
    for (const flag of flags) {
        const type = FLAG_GROUP_TYPES_BY_MATCH_PRIORITY.find(type =>
            type.matches(flag)
        )!;
        flagsByType.set(type, [...(flagsByType.get(type) ?? []), flag]);
    }
    return FLAG_GROUP_TYPES.filter(type => flagsByType.has(type)).map(type => ({
        type,
        flags: flagsByType.get(type)!,
    }));
}

// -X options (-Xmx, -Xlog:…) are options in their own right, so the X belongs
// to the key rather than the prefix.
const FLAG_PREFIX = /^(-XX:|--|-D|-)/;
const X_MEMORY = /^(Xms|Xmx|Xss|Xmn)(.+)$/;

function parseFlag(flag: string) {
    const prefix = FLAG_PREFIX.exec(flag)?.[1] ?? '';
    let rest = flag.slice(prefix.length);

    let sign: string | undefined;
    if (prefix === '-XX:' && /^[+-]/.test(rest)) {
        sign = rest[0];
        rest = rest.slice(1);
    }

    const [key, value] = splitOnce(rest, '=');
    if (value !== undefined) {
        return { prefix, sign, key, separator: '=', value };
    }

    const xMemory = prefix === '-' ? X_MEMORY.exec(rest) : null;
    if (xMemory) {
        return {
            prefix,
            sign,
            key: xMemory[1],
            separator: '',
            value: xMemory[2],
        };
    }

    return { prefix, sign, key: rest, separator: '' };
}

function splitOnce(str: string, separator: string): [string, string?] {
    const index = str.indexOf(separator);
    return index === -1
        ? [str]
        : [str.slice(0, index), str.slice(index + separator.length)];
}
