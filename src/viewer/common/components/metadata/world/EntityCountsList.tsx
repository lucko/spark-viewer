import { lazy, Suspense } from 'react';

const MinecraftIcon = lazy(
    () => import('../../../../../components/MinecraftIcon')
);

export interface EntityCountsListProps {
    entityCounts: Record<string, number>;
}

const MAX_ENTITY_TYPES = 10;

export default function EntityCountsList({
    entityCounts,
}: EntityCountsListProps) {
    const entries = Object.entries(entityCounts).sort((a, b) => b[1] - a[1]);
    const entriesToDisplay = entries.slice(0, MAX_ENTITY_TYPES);
    const max = entriesToDisplay[0]?.[1] || 1;

    return (
        <ol className="ranked-counts">
            {entriesToDisplay.map(([id, count], i) => {
                const name = id.replace(/^minecraft:/, '');
                return (
                    <li key={name}>
                        <span className="count-rank">#{i + 1}</span>
                        <span className="count-name">
                            <Suspense fallback={null}>
                                <MinecraftIcon name={name} />
                            </Suspense>
                            {name}
                        </span>
                        <span className="count-value">
                            {count.toLocaleString()}
                        </span>
                        <span className="count-bar" aria-hidden>
                            <span
                                style={{ width: `${(count / max) * 100}%` }}
                            />
                        </span>
                    </li>
                );
            })}
        </ol>
    );
}
