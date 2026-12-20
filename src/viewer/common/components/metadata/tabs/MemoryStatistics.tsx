import classNames from 'classnames';
import { ReactNode } from 'react';
import {
    MemoryUsage,
    PlatformStatistics_Gc,
    PlatformStatistics_Memory,
    PlatformStatistics_Memory_MemoryPool,
} from '../../../../proto/spark_pb';
import { formatBytes, formatNumber } from '../../../util/format';
import { gcIsConcurrent, memoryColor } from '../../../util/thresholds';
import { gcFormat } from '../../widgets/types/GcWidget';

export interface MemoryStatisticsProps {
    memory: PlatformStatistics_Memory;
    gc: Record<string, PlatformStatistics_Gc>;
}

export default function MemoryStatistics({
    memory,
    gc,
}: MemoryStatisticsProps) {
    const pools = sortPools((memory.pools ?? []).filter(pool => pool.usage));
    const collectors = Object.entries(gc ?? {});

    return (
        <div className="md-tab memory">
            {(memory.heap || pools.length > 0) && (
                <HeapSection heap={memory.heap} pools={pools} />
            )}
            {memory.nonHeap && <NonHeapSection nonHeap={memory.nonHeap} />}
            {collectors.length > 0 && (
                <GarbageCollectorsSection collectors={collectors} />
            )}
        </div>
    );
}

const HeapSection = ({
    heap,
    pools,
}: {
    heap?: MemoryUsage;
    pools: PlatformStatistics_Memory_MemoryPool[];
}) => (
    <section>
        <h3 className="md-section-title">Heap</h3>
        {heap && <UsageCard name="Total Heap" usage={heap} wide />}
        {pools.length > 0 && (
            <div className="memory-pools">
                {pools.map(pool => (
                    <UsageCard
                        key={pool.name}
                        name={pool.name}
                        usage={pool.usage!}
                        collectionUsage={pool.collectionUsage}
                    />
                ))}
            </div>
        )}
    </section>
);

const NonHeapSection = ({ nonHeap }: { nonHeap: MemoryUsage }) => (
    <section>
        <h3 className="md-section-title">Non-Heap</h3>
        <UsageCard
            name="Total Non-Heap"
            usage={nonHeap}
            description="Metaspace, code cache and other memory managed by the JVM outside the heap."
            wide
        />
    </section>
);

const GarbageCollectorsSection = ({
    collectors,
}: {
    collectors: [string, PlatformStatistics_Gc][];
}) => (
    <section>
        <h3 className="md-section-title">Garbage Collectors</h3>
        <div className="md-card">
            <table className="md-table">
                <thead>
                    <tr>
                        <th>Collector</th>
                        <th className="num">Total collections</th>
                        <th className="num">Avg time</th>
                        <th className="num">Avg frequency</th>
                    </tr>
                </thead>
                <tbody>
                    {collectors.map(([name, stats]) => (
                        <GarbageCollectorRow
                            key={name}
                            name={name}
                            stats={stats}
                        />
                    ))}
                </tbody>
            </table>
        </div>
    </section>
);

const GarbageCollectorRow = ({
    name,
    stats: { total, avgTime, avgFrequency },
}: {
    name: string;
    stats: PlatformStatistics_Gc;
}) => {
    const { time, frequency } = gcFormat(name);
    return (
        <tr>
            <td className="key">
                {name}
                {gcIsConcurrent(name) && (
                    <span
                        className="md-muted gc-concurrent"
                        title="Runs alongside the server, so its time isn't a pause"
                    >
                        concurrent
                    </span>
                )}
            </td>
            <td className="num">{formatNumber(total)}</td>
            <td className="num" style={{ color: time.color(avgTime, 0) }}>
                {time.format(avgTime)}
            </td>
            <td
                className="num"
                style={{ color: frequency.color(avgFrequency, 0) }}
            >
                {avgFrequency ? `every ${frequency.format(avgFrequency)}` : '–'}
            </td>
        </tr>
    );
};

interface UsageCardProps {
    name: string;
    usage: MemoryUsage;
    collectionUsage?: MemoryUsage;
    description?: string;
    wide?: boolean;
}

const UsageCard = ({
    name,
    usage,
    collectionUsage,
    description,
    wide,
}: UsageCardProps) => {
    const scale = usageScale(usage);
    const color = barColor(scale);
    const percent = Math.round(scale.used * 100);
    return (
        <div className={classNames('md-card memory-card', { wide })}>
            <div className="memory-card-header">
                <span className="memory-card-name">{name}</span>
                {scale.hasLimit ? (
                    <span className="memory-card-percent" style={{ color }}>
                        {percent}%
                    </span>
                ) : (
                    <span
                        className="memory-card-percent md-muted"
                        title="No maximum is set, so this is measured against committed memory, which grows on demand"
                    >
                        {percent}% of committed
                    </span>
                )}
            </div>
            <UsageBar scale={scale} />
            <dl className="memory-figures">
                <UsageFigure label="Used" bytes={usage.used}>
                    <i className="swatch" style={{ background: color }} />
                </UsageFigure>
                <UsageFigure label="Committed" bytes={usage.committed}>
                    <i
                        className="swatch committed"
                        style={{ background: color }}
                    />
                </UsageFigure>
                {scale.hasLimit && (
                    <UsageFigure label="Max" bytes={usage.max}>
                        <i className="swatch max" />
                    </UsageFigure>
                )}
            </dl>
            {collectionUsage && (
                <div className="memory-after-gc">
                    <span>
                        After last GC: {formatBytes(collectionUsage.used)} used
                    </span>
                    <UsageBar scale={usageScale(collectionUsage)} thin />
                </div>
            )}
            {description && <p className="md-muted">{description}</p>}
        </div>
    );
};

const UsageFigure = ({
    label,
    bytes,
    children: swatch,
}: {
    label: string;
    bytes: number;
    children: ReactNode;
}) => (
    <div>
        <dt>
            {swatch}
            {label}
        </dt>
        <dd>{formatBytes(bytes)}</dd>
    </div>
);

const UsageBar = ({ scale, thin }: { scale: UsageScale; thin?: boolean }) => {
    const background = barColor(scale);
    return (
        <div className={classNames('usage-bar', { thin })}>
            <div
                className="usage-bar-committed"
                style={{ width: toWidth(scale.committed), background }}
            />
            <div
                className="usage-bar-used"
                style={{ width: toWidth(scale.used), background }}
            />
        </div>
    );
};

const POOL_ORDER = [/eden/i, /survivor/i, /young|nursery/i, /old|tenured/i];

function poolRank(name: string) {
    const rank = POOL_ORDER.findIndex(pattern => pattern.test(name));
    return rank === -1 ? POOL_ORDER.length : rank;
}

function sortPools(pools: PlatformStatistics_Memory_MemoryPool[]) {
    return [...pools].sort((a, b) => poolRank(a.name) - poolRank(b.name));
}

interface UsageScale {
    used: number;
    committed: number;
    hasLimit: boolean;
}

function usageScale({ used, committed, max }: MemoryUsage): UsageScale {
    const hasLimit = max > 0;
    const total = hasLimit ? max : committed;
    if (total <= 0) {
        return { used: 0, committed: 0, hasLimit };
    }
    return { used: used / total, committed: committed / total, hasLimit };
}

// Without a real limit, committed memory just grows on demand, so a high
// percentage isn't a warning.
const NEUTRAL_BAR_COLOR = 'var(--text-secondary)';

function barColor({ hasLimit, used }: UsageScale) {
    return hasLimit ? memoryColor(used) : NEUTRAL_BAR_COLOR;
}

function toWidth(fraction: number) {
    return `${Math.min(100, Math.max(0, fraction * 100))}%`;
}
