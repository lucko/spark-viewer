import React, { Suspense } from 'react';

const MinecraftIcon = React.lazy(
    () => import('../../../../../components/MinecraftIcon')
);

export interface EntityCountsListProps {
    entityCounts: Record<string, number>;
}

export default function EntityCountsList({
    entityCounts,
}: EntityCountsListProps) {
    const entries = Object.entries(entityCounts).sort((a, b) => b[1] - a[1]);
    const entriesToDisplay = entries.slice(0, 15);
    const max = entriesToDisplay[0]?.[1] || 1;

    return (
        <ol className="ranked-counts">
            {entriesToDisplay.map(([name, count], i) => {
                if (name.startsWith('minecraft:')) {
                    name = name.substring('minecraft:'.length);
                }
                return (
                    <li key={name}>
                        <span className="count-rank">{i + 1}</span>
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
