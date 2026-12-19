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
    const pools = sortPools((memory.pools || []).filter(pool => pool.usage));
    const collectors = Object.entries(gc || {});

    return (
        <div className="md-tab memory">
            {(memory.heap || pools.length > 0) && (
                <section>
                    <h3 className="md-section-title">Heap</h3>
                    {memory.heap && (
                        <UsageCard name="Total heap" usage={memory.heap} wide />
                    )}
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
            )}

            {memory.nonHeap && (
                <section>
                    <h3 className="md-section-title">Non-heap</h3>
                    <UsageCard
                        name="Total non-heap"
                        usage={memory.nonHeap}
                        description="Metaspace, code cache and other memory managed by the JVM outside the heap."
                        wide
                    />
                </section>
            )}

            {collectors.length > 0 && (
                <section>
                    <h3 className="md-section-title">Garbage collectors</h3>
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
                                {collectors.map(([name, stats]) => {
                                    const format = gcFormat(name);
                                    return (
                                        <tr key={name}>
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
                                            <td className="num">
                                                {formatNumber(stats.total)}
                                            </td>
                                            <td
                                                className="num"
                                                style={{
                                                    color: format.time.color(
                                                        stats.avgTime,
                                                        0
                                                    ),
                                                }}
                                            >
                                                {format.time.format(
                                                    stats.avgTime
                                                )}
                                            </td>
                                            <td
                                                className="num"
                                                style={{
                                                    color: format.frequency.color(
                                                        stats.avgFrequency,
                                                        0
                                                    ),
                                                }}
                                            >
                                                {stats.avgFrequency
                                                    ? 'every ' +
                                                      format.frequency.format(
                                                          stats.avgFrequency
                                                      )
                                                    : '–'}
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </section>
            )}
        </div>
    );
}

// Order generation pools young -> old; unknown pools keep their order at the end.
const POOL_ORDER = [/eden/i, /survivor/i, /young|nursery/i, /old|tenured/i];

function poolRank(name: string) {
    const i = POOL_ORDER.findIndex(re => re.test(name));
    return i === -1 ? POOL_ORDER.length : i;
}

function sortPools(pools: PlatformStatistics_Memory_MemoryPool[]) {
    return pools
        .map((pool, i) => ({ pool, i }))
        .sort(
            (a, b) => poolRank(a.pool.name) - poolRank(b.pool.name) || a.i - b.i
        )
        .map(({ pool }) => pool);
}

interface UsageScale {
    /** used and committed as fractions of the bar's full width */
    used: number;
    committed: number;
    /** true if measured against a real max; otherwise against committed */
    hasLimit: boolean;
}

function usageScale({ used, committed, max }: MemoryUsage): UsageScale {
    const hasLimit = max > 0;
    const total = hasLimit ? max : committed;
    if (total <= 0) return { used: 0, committed: 0, hasLimit };
    return { used: used / total, committed: committed / total, hasLimit };
}

// without a real limit, committed memory just grows on demand, so a high
// percentage isn't a warning
const NEUTRAL_BAR = 'var(--text-secondary)';

function barColor(scale: UsageScale) {
    return scale.hasLimit ? memoryColor(scale.used) : NEUTRAL_BAR;
}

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
    // a real max is the full width of the bar, so it gets its own key entry
    const hasMax = usage.max > 0;
    return (
        <div className={'md-card memory-card' + (wide ? ' wide' : '')}>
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
                <div>
                    <dt>
                        <i className="swatch" style={{ background: color }} />
                        Used
                    </dt>
                    <dd>{formatBytes(usage.used)}</dd>
                </div>
                <div>
                    <dt>
                        <i
                            className="swatch committed"
                            style={{ background: color }}
                        />
                        Committed
                    </dt>
                    <dd>{formatBytes(usage.committed)}</dd>
                </div>
                {hasMax && (
                    <div>
                        <dt>
                            <i className="swatch max" />
                            Max
                        </dt>
                        <dd>{formatBytes(usage.max)}</dd>
                    </div>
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

const toWidth = (fraction: number) =>
    `${Math.min(100, Math.max(0, fraction * 100))}%`;

const UsageBar = ({ scale, thin }: { scale: UsageScale; thin?: boolean }) => {
    const color = barColor(scale);
    return (
        <div className={'usage-bar' + (thin ? ' thin' : '')}>
            <div
                className="usage-bar-committed"
                style={{ width: toWidth(scale.committed), background: color }}
            />
            <div
                className="usage-bar-used"
                style={{ width: toWidth(scale.used), background: color }}
            />
        </div>
    );
};
