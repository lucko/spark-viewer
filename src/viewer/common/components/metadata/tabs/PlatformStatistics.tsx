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
    HealthMetadata,
    HeapMetadata,
    SamplerMetadata,
    SamplerMetadata_DataAggregator_ThreadGrouper,
    SamplerMetadata_DataAggregator_Type,
    SamplerMetadata_SamplerEngine,
    SamplerMetadata_SamplerMode,
    SamplerMetadata_ThreadDumper,
    SamplerMetadata_ThreadDumper_Type,
    SystemStatistics,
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

export default function PlatformStatistics({
    metadata,
    platformType,
    onlineMode,
}: PlatformStatisticsProps) {
    const { platform, platformStatistics, systemStatistics } = metadata;
    const isApplication = platformType === 'application';

    const stats: Stat[] = [
        {
            label: isApplication ? 'Application' : 'Platform',
            value: platform?.brand || platform?.name,
            icon: faCube,
        },
        {
            label: 'Minecraft',
            value: platform?.minecraftVersion,
            icon: faGamepad,
        },
        {
            label: 'Players',
            value: ifPositive(
                platformStatistics?.playerCount
            )?.toLocaleString(),
            icon: faUsers,
        },
        {
            label: 'Uptime',
            value: formatPositiveDuration(serverUptime(metadata)),
            icon: faClock,
        },
    ];

    return (
        <div className="platform">
            <SummaryStrip stats={stats} />
            <div className="platform-cards">
                <ServerCard
                    metadata={metadata}
                    platformType={platformType}
                    onlineMode={onlineMode}
                />
                {systemStatistics && (
                    <SystemCard systemStatistics={systemStatistics} />
                )}
                {systemStatistics && (
                    <JavaCard
                        systemStatistics={systemStatistics}
                        platformStatistics={platformStatistics}
                    />
                )}
                {isSamplerMetadata(metadata) ? (
                    <ProfileCard metadata={metadata} />
                ) : (
                    <ReportCard metadata={metadata} />
                )}
            </div>
        </div>
    );
}

interface Stat {
    label: string;
    value?: ReactNode;
    icon: IconDefinition;
}

const SummaryStrip = ({ stats }: { stats: Stat[] }) => {
    const visible = stats.filter(({ value }) => value);
    if (!visible.length) {
        return null;
    }
    return (
        <div className="md-cards platform-summary">
            {visible.map(({ label, value, icon }) => (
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
};

const ServerCard = ({
    metadata: { platform, platformStatistics, sources },
    platformType,
    onlineMode,
}: PlatformStatisticsProps) => {
    const isApplication = platformType === 'application';
    const worlds = platformStatistics?.world?.worlds ?? [];
    const chunkCount = worlds
        .flatMap(world => world.regions)
        .reduce((count, region) => count + region.chunks.length, 0);

    return (
        <InfoCard
            title={isApplication ? 'Application' : capitalize(platformType)}
            icon={faServer}
            rows={[
                {
                    label: isApplication ? 'spark version' : 'Version',
                    value: platform?.version,
                },
                { label: 'Mode', value: onlineMode },
                {
                    label: capitalize(sourceNoun(platform?.name).plural),
                    value: ifPositive(
                        Object.keys(sources ?? {}).length
                    )?.toLocaleString(),
                },
                {
                    label: 'Worlds',
                    value: ifPositive(worlds.length)?.toLocaleString(),
                },
                {
                    label: 'Entities',
                    value: ifPositive(
                        platformStatistics?.world?.totalEntities
                    )?.toLocaleString(),
                },
                {
                    label: 'Chunks',
                    value: ifPositive(chunkCount)?.toLocaleString(),
                },
            ]}
        />
    );
};

const SystemCard = ({
    systemStatistics: { os, cpu, memory, disk },
}: {
    systemStatistics: SystemStatistics;
}) => (
    <InfoCard
        title="System"
        icon={faMicrochip}
        rows={[
            {
                label: 'OS',
                value:
                    os &&
                    joinParts(
                        stripUndecodableChars(os.name),
                        !!os.arch && `(${os.arch})`
                    ),
            },
            { label: 'OS version', value: os?.version },
            { label: 'CPU', value: cpu?.modelName },
            { label: 'CPU threads', value: ifPositive(cpu?.threads) },
            {
                label: 'Memory',
                value: hasTotal(memory?.physical) && (
                    <CapacityUsage
                        capacity={memory.physical}
                        color={memoryColor}
                    />
                ),
            },
            {
                label: 'Swap',
                value: hasTotal(memory?.swap) && (
                    <CapacityUsage capacity={memory.swap} color={memoryColor} />
                ),
            },
            {
                label: 'Disk',
                value: hasTotal(disk) && (
                    <CapacityUsage capacity={disk} color={diskColor} />
                ),
            },
        ]}
    />
);

const JavaCard = ({
    systemStatistics,
    platformStatistics,
}: {
    systemStatistics: SystemStatistics;
    platformStatistics: SparkMetadata['platformStatistics'];
}) => {
    const { java, jvm, uptime } = systemStatistics;
    const heapMax = ifPositive(platformStatistics?.memory?.heap?.max);
    const gcNames = [
        ...Object.keys(platformStatistics?.gc ?? {}),
        ...Object.keys(systemStatistics.gc ?? {}),
    ];

    return (
        <InfoCard
            title="Java"
            icon={faCoffee}
            rows={[
                { label: 'Version', value: java?.version },
                {
                    label: 'Vendor',
                    value:
                        java &&
                        [java.vendor, java.vendorVersion]
                            .filter(isKnown)
                            .join(' · '),
                },
                { label: 'JVM', value: jvm?.name },
                { label: 'GC', value: detectGc(gcNames) },
                { label: 'Max heap', value: heapMax && formatBytes(heapMax) },
                { label: 'Uptime', value: formatPositiveDuration(uptime) },
            ]}
        />
    );
};

const ProfileCard = ({ metadata }: { metadata: SamplerMetadata }) => {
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

    const isAllocation = samplerMode === SamplerMetadata_SamplerMode.ALLOCATION;
    const isLock = samplerMode === SamplerMetadata_SamplerMode.LOCK;
    const isTicked =
        dataAggregator?.type === SamplerMetadata_DataAggregator_Type.TICKED;
    const tickThreshold = isTicked
        ? ifPositive(dataAggregator?.tickLengthThreshold)
        : undefined;

    return (
        <InfoCard
            title="Profile"
            icon={faStopwatch}
            rows={[
                {
                    label: 'Started by',
                    value: metadata.user?.name && (
                        <UserAvatar
                            user={metadata.user}
                            platform={metadata.platform}
                        />
                    ),
                },
                { label: 'Started', value: formatPositiveDate(startTime) },
                {
                    label: 'Duration',
                    value:
                        ifPositive(startTime) &&
                        endTime > startTime &&
                        formatDuration(endTime - startTime),
                },
                { label: 'Mode', value: describeSamplerMode(samplerMode) },
                {
                    label: 'Engine',
                    // 0 (java) is also the proto default for older profiles
                    // that never recorded an engine, so it can't be shown
                    // reliably
                    value:
                        samplerEngine === SamplerMetadata_SamplerEngine.ASYNC &&
                        joinParts('async', samplerEngineVersion),
                },
                {
                    label: isLock ? 'Threshold' : 'Interval',
                    value:
                        ifPositive(interval) &&
                        (isAllocation
                            ? formatBytesShort(interval)
                            : `${interval / 1000}ms`),
                },
                {
                    label: 'Threads',
                    value: threadDumper && describeThreads(threadDumper),
                },
                {
                    label: 'Grouping',
                    value:
                        dataAggregator &&
                        THREAD_GROUPER_NAMES[dataAggregator.threadGrouper],
                },
                {
                    label: 'Tick threshold',
                    value: tickThreshold && `≥ ${tickThreshold}ms`,
                },
                {
                    label: 'Ticks',
                    value: ifPositive(numberOfTicks)?.toLocaleString(),
                },
                {
                    label: 'Ticks over threshold',
                    value: ifPositive(
                        dataAggregator?.numberOfIncludedTicks
                    )?.toLocaleString(),
                },
                { label: 'Comment', value: comment },
            ]}
        />
    );
};

const ReportCard = ({
    metadata,
}: {
    metadata: HealthMetadata | HeapMetadata;
}) => (
    <InfoCard
        title="Report"
        icon={faStopwatch}
        rows={[
            {
                label: 'Created by',
                value: metadata.user?.name && (
                    <UserAvatar
                        user={metadata.user}
                        platform={metadata.platform}
                    />
                ),
            },
            {
                label: 'Created',
                value: formatPositiveDate(metadata.generatedTime),
            },
        ]}
    />
);

interface Row {
    label: string;
    value: ReactNode;
}

const InfoCard = ({
    title,
    icon,
    rows,
}: {
    title: string;
    icon: IconDefinition;
    rows: Row[];
}) => {
    const visible = rows.filter(({ value }) => value);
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
                {visible.map(({ label, value }) => (
                    <Fragment key={label}>
                        <dt>{label}</dt>
                        <dd>{value}</dd>
                    </Fragment>
                ))}
            </dl>
        </div>
    );
};

const UserAvatar = ({
    user,
    platform,
}: {
    user: NonNullable<SparkMetadata['user']>;
    platform: SparkMetadata['platform'];
}) => (
    <span className="platform-user">
        <Avatar user={user} platform={platform} />
        {user.name}
    </span>
);

interface Capacity {
    used: number;
    total: number;
}

const CapacityUsage = ({
    capacity: { used, total },
    color,
}: {
    capacity: Capacity;
    color: (fraction: number) => string;
}) => {
    const clampedUsed = Math.max(used, 0);
    const fraction = Math.min(clampedUsed / total, 1);
    return (
        <div className="platform-usage">
            {formatBytes(clampedUsed)} / {formatBytes(total)}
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
};

// Some platforms never record when the server started, so the "uptime" is
// measured from the epoch; a real server uptime can't exceed the JVM's.
function serverUptime({ platformStatistics, systemStatistics }: SparkMetadata) {
    const uptime = platformStatistics?.uptime ?? 0;
    const jvmUptime = systemStatistics?.uptime ?? 0;
    const slack = 60 * 1000;
    const oneYear = 365 * 24 * 60 * 60 * 1000;
    if (jvmUptime > 0 ? uptime > jvmUptime + slack : uptime > oneYear) {
        return undefined;
    }
    return uptime;
}

const GC_NAMES: [RegExp, string][] = [
    [/^ZGC (Minor|Major)/, 'ZGC (generational)'],
    [/^ZGC/, 'ZGC'],
    [/^Shenandoah/, 'Shenandoah'],
    [/^G1/, 'G1'],
    [/^PS /, 'Parallel'],
    [/ConcurrentMarkSweep|^ParNew/, 'CMS'],
    [/^(Copy|MarkSweepCompact)$/, 'Serial'],
    [/^Epsilon/, 'Epsilon'],
];

export function detectGc(collectorNames: string[]): string | undefined {
    return GC_NAMES.find(([pattern]) =>
        collectorNames.some(name => pattern.test(name))
    )?.[1];
}

function describeSamplerMode(mode: SamplerMetadata_SamplerMode) {
    switch (mode) {
        case SamplerMetadata_SamplerMode.ALLOCATION:
            return 'Allocation';
        case SamplerMetadata_SamplerMode.LOCK:
            return 'Lock contention';
        default:
            return 'Execution';
    }
}

function describeThreads({
    type,
    ids,
    patterns,
}: SamplerMetadata_ThreadDumper): string | undefined {
    switch (type) {
        case SamplerMetadata_ThreadDumper_Type.ALL:
            return 'All threads';
        case SamplerMetadata_ThreadDumper_Type.SPECIFIC:
            return ids.length
                ? pluralize(ids.length, 'specific thread')
                : 'Specific threads';
        case SamplerMetadata_ThreadDumper_Type.REGEX:
            return patterns.length
                ? `Matching ${patterns.join(', ')}`
                : 'Matching a pattern';
    }
}

const THREAD_GROUPER_NAMES: Record<
    SamplerMetadata_DataAggregator_ThreadGrouper,
    string
> = {
    [SamplerMetadata_DataAggregator_ThreadGrouper.BY_NAME]: 'By thread name',
    [SamplerMetadata_DataAggregator_ThreadGrouper.BY_POOL]: 'By thread pool',
    [SamplerMetadata_DataAggregator_ThreadGrouper.AS_ONE]: 'All threads as one',
};

function hasTotal(capacity: Capacity | undefined): capacity is Capacity {
    return !!capacity && capacity.total > 0;
}

function ifPositive(value: number | undefined | null): number | undefined {
    return typeof value === 'number' && value > 0 ? value : undefined;
}

function formatPositiveDuration(ms: number | undefined) {
    const duration = ifPositive(ms);
    return duration && formatDuration(duration);
}

function formatPositiveDate(time: number | undefined) {
    const date = ifPositive(time);
    return date && formatDate(date).join(' ');
}

function isKnown(value: string | undefined) {
    return !!value && value.toLowerCase() !== 'unknown';
}

function pluralize(count: number, one: string, many = `${one}s`) {
    return `${count.toLocaleString()} ${count === 1 ? one : many}`;
}

function joinParts(...parts: (string | undefined | false)[]) {
    return parts.filter(Boolean).join(' ');
}

function capitalize(str: string) {
    return str.charAt(0).toUpperCase() + str.slice(1);
}

function stripUndecodableChars(text: string) {
    return text.replace(/\uFFFD/g, '').trim();
}
