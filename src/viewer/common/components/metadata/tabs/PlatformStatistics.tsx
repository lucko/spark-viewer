import {
    faClock,
    faCoffee,
    faCube,
    faGamepad,
    faMicrochip,
    faServer,
    faStopwatch,
    faUsers,
    IconDefinition,
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { Fragment, ReactNode } from 'react';
import { isSamplerMetadata, SparkMetadata } from '../../../../proto/guards';
import {
    SamplerMetadata,
    SamplerMetadata_DataAggregator_ThreadGrouper,
    SamplerMetadata_DataAggregator_Type,
    SamplerMetadata_SamplerEngine,
    SamplerMetadata_SamplerMode,
    SamplerMetadata_ThreadDumper_Type,
} from '../../../../proto/spark_pb';
import {
    formatBytes,
    formatBytesShort,
    formatDate,
    formatDuration,
} from '../../../util/format';
import { sourceNoun } from '../../../util/metadata';
import { diskColor, memoryColor } from '../../../util/thresholds';
import Avatar from '../../Avatar';

export interface PlatformStatisticsProps {
    metadata: SparkMetadata;
    platformType: string;
    onlineMode?: string;
}

/**
 * The Platform tab: a headline strip plus cards for the server, system, JVM
 * and the profile itself. Every field is optional in the data (older spark
 * versions, other platforms), so anything missing is simply left out.
 */
export default function PlatformStatistics({
    metadata,
    platformType,
    onlineMode,
}: PlatformStatisticsProps) {
    const { platform, platformStatistics, systemStatistics } = metadata;
    const isApplication = platformType === 'application';
    const os = systemStatistics?.os;
    const cpu = systemStatistics?.cpu;
    const java = systemStatistics?.java;
    const world = platformStatistics?.world;

    const sourceCount = Object.keys(metadata.sources ?? {}).length;
    const worldCount = world?.worlds?.length ?? 0;
    const chunkCount =
        world?.worlds?.reduce(
            (acc, w) =>
                acc + w.regions.reduce((n, r) => n + r.chunks.length, 0),
            0
        ) ?? 0;
    const heapMax = positive(platformStatistics?.memory?.heap?.max);
    // protobuf maps default to {}, so merge both rather than using ??
    const gcNames = [
        ...Object.keys(platformStatistics?.gc ?? {}),
        ...Object.keys(systemStatistics?.gc ?? {}),
    ];

    const stats: Stat[] = [
        [
            isApplication ? 'Application' : 'Platform',
            platform?.brand || platform?.name,
            faCube,
        ],
        ['Minecraft', platform?.minecraftVersion, faGamepad],
        [
            'Players',
            positive(platformStatistics?.playerCount)?.toLocaleString(),
            faUsers,
        ],
        ['Uptime', duration(serverUptime(metadata)), faClock],
    ];

    return (
        <div className="platform">
            <SummaryStrip stats={stats} />
            <div className="platform-cards">
                <InfoCard
                    title={
                        isApplication ? 'Application' : capitalize(platformType)
                    }
                    icon={faServer}
                    rows={[
                        [
                            isApplication ? 'spark version' : 'Version',
                            platform?.version,
                        ],
                        ['Mode', onlineMode],
                        [
                            capitalize(sourceNoun(platform?.name).plural),
                            positive(sourceCount)?.toLocaleString(),
                        ],
                        ['Worlds', positive(worldCount)?.toLocaleString()],
                        [
                            'Entities',
                            positive(world?.totalEntities)?.toLocaleString(),
                        ],
                        ['Chunks', positive(chunkCount)?.toLocaleString()],
                    ]}
                />
                {!!systemStatistics && (
                    <InfoCard
                        title="System"
                        icon={faMicrochip}
                        rows={[
                            [
                                'OS',
                                os &&
                                    joinParts(
                                        cleanText(os.name),
                                        !!os.arch && `(${os.arch})`
                                    ),
                            ],
                            ['OS version', os?.version],
                            ['CPU', cpu?.modelName],
                            ['CPU threads', positive(cpu?.threads)],
                            [
                                'Memory',
                                usage(
                                    systemStatistics.memory?.physical,
                                    memoryColor
                                ),
                            ],
                            [
                                'Swap',
                                usage(
                                    systemStatistics.memory?.swap,
                                    memoryColor
                                ),
                            ],
                            ['Disk', usage(systemStatistics.disk, diskColor)],
                        ]}
                    />
                )}
                {!!systemStatistics && (
                    <InfoCard
                        title="Java"
                        icon={faCoffee}
                        rows={[
                            ['Version', java?.version],
                            [
                                'Vendor',
                                java &&
                                    [java.vendor, java.vendorVersion]
                                        .filter(known)
                                        .join(' · '),
                            ],
                            ['JVM', systemStatistics.jvm?.name],
                            ['GC', detectGc(gcNames)],
                            ['Max heap', heapMax && formatBytes(heapMax)],
                            ['Uptime', duration(systemStatistics.uptime)],
                        ]}
                    />
                )}
                {isSamplerMetadata(metadata) ? (
                    <ProfileCard metadata={metadata} />
                ) : (
                    <InfoCard
                        title="Report"
                        icon={faStopwatch}
                        rows={[
                            ['Created by', user(metadata)],
                            ['Created', date(metadata.generatedTime)],
                        ]}
                    />
                )}
            </div>
        </div>
    );
}

function ProfileCard({ metadata }: { metadata: SamplerMetadata }) {
    const {
        startTime,
        endTime,
        interval,
        samplerMode,
        samplerEngine,
        samplerEngineVersion,
        threadDumper,
        dataAggregator,
        numberOfTicks,
        comment,
    } = metadata;

    const alloc = samplerMode === SamplerMetadata_SamplerMode.ALLOCATION;
    const lock = samplerMode === SamplerMetadata_SamplerMode.LOCK;
    const ticked =
        dataAggregator?.type === SamplerMetadata_DataAggregator_Type.TICKED;
    const tickThreshold = ticked
        ? positive(dataAggregator?.tickLengthThreshold)
        : undefined;

    return (
        <InfoCard
            title="Profile"
            icon={faStopwatch}
            rows={[
                ['Started by', user(metadata)],
                ['Started', date(startTime)],
                [
                    'Duration',
                    positive(startTime) &&
                        endTime > startTime &&
                        formatDuration(endTime - startTime),
                ],
                [
                    'Mode',
                    alloc
                        ? 'Allocation'
                        : lock
                          ? 'Lock contention'
                          : 'Execution',
                ],
                [
                    'Engine',
                    // 0 (java) is also the proto default for older profiles
                    // that never recorded an engine, so it can't be shown
                    // reliably
                    samplerEngine === SamplerMetadata_SamplerEngine.ASYNC &&
                        joinParts('async', samplerEngineVersion),
                ],
                [
                    lock ? 'Threshold' : 'Interval',
                    positive(interval) &&
                        (alloc
                            ? formatBytesShort(interval)
                            : `${interval / 1000}ms`),
                ],
                ['Threads', threadDumper && describeThreads(threadDumper)],
                [
                    'Grouping',
                    dataAggregator && GROUPERS[dataAggregator.threadGrouper],
                ],
                ['Tick threshold', tickThreshold && `≥ ${tickThreshold}ms`],
                ['Ticks', positive(numberOfTicks)?.toLocaleString()],
                [
                    'Ticks over threshold',
                    positive(
                        dataAggregator?.numberOfIncludedTicks
                    )?.toLocaleString(),
                ],
                ['Comment', comment],
            ]}
        />
    );
}

const GROUPERS: Record<SamplerMetadata_DataAggregator_ThreadGrouper, string> = {
    [SamplerMetadata_DataAggregator_ThreadGrouper.BY_NAME]: 'By thread name',
    [SamplerMetadata_DataAggregator_ThreadGrouper.BY_POOL]: 'By thread pool',
    [SamplerMetadata_DataAggregator_ThreadGrouper.AS_ONE]: 'All threads as one',
};

function describeThreads(
    dumper: NonNullable<SamplerMetadata['threadDumper']>
): string | undefined {
    switch (dumper.type) {
        case SamplerMetadata_ThreadDumper_Type.ALL:
            return 'All threads';
        case SamplerMetadata_ThreadDumper_Type.SPECIFIC:
            return dumper.ids.length
                ? plural(dumper.ids.length, 'specific thread')
                : 'Specific threads';
        case SamplerMetadata_ThreadDumper_Type.REGEX:
            return dumper.patterns.length
                ? 'Matching ' + dumper.patterns.join(', ')
                : 'Matching a pattern';
    }
}

/** Avatar + name of whoever started the profile/report, if recorded. */
function user({ user, platform }: SparkMetadata): ReactNode {
    if (!user?.name) {
        return undefined;
    }
    return (
        <span className="platform-user">
            <Avatar user={user} platform={platform} />
            {user.name}
        </span>
    );
}

/** Name the garbage collector from the names of its collectors. */
export function detectGc(names: string[]): string | undefined {
    const has = (re: RegExp) => names.some(n => re.test(n));
    if (has(/^ZGC (Minor|Major)/)) return 'ZGC (generational)';
    if (has(/^ZGC/)) return 'ZGC';
    if (has(/^Shenandoah/)) return 'Shenandoah';
    if (has(/^G1/)) return 'G1';
    if (has(/^PS /)) return 'Parallel';
    if (has(/ConcurrentMarkSweep|^ParNew/)) return 'CMS';
    if (has(/^(Copy|MarkSweepCompact)$/)) return 'Serial';
    if (has(/^Epsilon/)) return 'Epsilon';
    return undefined;
}

type Row = [string, ReactNode];
type Stat = [string, ReactNode, IconDefinition];

function SummaryStrip({ stats }: { stats: Stat[] }) {
    const visible = stats.filter(([, value]) => isPresent(value));
    if (!visible.length) {
        return null;
    }
    return (
        <div className="md-cards platform-summary">
            {visible.map(([label, value, icon]) => (
                <div key={label} className="md-card md-stat">
                    <div className="platform-stat-icon">
                        <FontAwesomeIcon icon={icon} />
                    </div>
                    <div className="platform-stat-text">
                        <div className="md-stat-label">{label}</div>
                        <div className="md-stat-value">{value}</div>
                    </div>
                </div>
            ))}
        </div>
    );
}

function InfoCard({
    title,
    icon,
    rows,
}: {
    title: string;
    icon: IconDefinition;
    rows: Row[];
}) {
    const visible = rows.filter(([, value]) => isPresent(value));
    if (!visible.length) {
        return null;
    }

    return (
        <div className="info-card">
            <h3>
                <FontAwesomeIcon icon={icon} />
                {title}
            </h3>
            <dl>
                {visible.map(([key, value]) => (
                    <Fragment key={key}>
                        <dt>{key}</dt>
                        <dd>{value}</dd>
                    </Fragment>
                ))}
            </dl>
        </div>
    );
}

/** Missing values (undefined, null, false, '', 0, NaN) are hidden. */
function isPresent(value: ReactNode): boolean {
    if (value === undefined || value === null || value === false) return false;
    if (value === '' || value === 0) return false;
    if (typeof value === 'number' && isNaN(value)) return false;
    return true;
}

/**
 * Server uptime, if it looks sane. Some platforms never record when the server
 * started, so the "uptime" is measured from the epoch (decades); in that case
 * it can't be longer than the JVM has been running.
 */
function serverUptime({ platformStatistics, systemStatistics }: SparkMetadata) {
    const uptime = platformStatistics?.uptime ?? 0;
    const jvmUptime = systemStatistics?.uptime ?? 0;
    const slack = 60 * 1000;
    if (jvmUptime > 0 && uptime > jvmUptime + slack) return undefined;
    if (jvmUptime <= 0 && uptime > 365 * 24 * 60 * 60 * 1000) {
        return undefined;
    }
    return uptime;
}

function known(value: string | undefined) {
    return !!value && value.toLowerCase() !== 'unknown';
}

/** The value if it's a positive number, otherwise undefined. */
function positive(value: number | undefined | null): number | undefined {
    return typeof value === 'number' && value > 0 ? value : undefined;
}

function duration(ms: number | undefined) {
    return positive(ms) && formatDuration(ms!);
}

function date(time: number | undefined) {
    return positive(time) && formatDate(time!).join(' ');
}

/** "used / total", with a bar coloured by how full it is. */
function usage(
    pool: { used: number; total: number } | undefined,
    color: (fraction: number) => string
): ReactNode {
    if (!pool || !(pool.total > 0)) return undefined;
    const used = Math.max(pool.used, 0);
    const fraction = Math.min(used / pool.total, 1);
    return (
        <div className="platform-usage">
            {formatBytes(used)} / {formatBytes(pool.total)}
            <div className="usage-bar thin" aria-hidden>
                <div
                    style={{
                        width: `${fraction * 100}%`,
                        background: color(fraction),
                    }}
                />
            </div>
        </div>
    );
}

function plural(n: number, one: string, many = one + 's') {
    return `${n.toLocaleString()} ${n === 1 ? one : many}`;
}

function joinParts(...parts: (string | undefined | false)[]) {
    return parts.filter(Boolean).join(' ');
}

function capitalize(str: string) {
    return str.charAt(0).toUpperCase() + str.slice(1);
}

/** Drop characters that couldn't be decoded (U+FFFD), e.g. from a mis-encoded OS name. */
function cleanText(text: string) {
    return text.replace(/\uFFFD/g, '').trim();
}
