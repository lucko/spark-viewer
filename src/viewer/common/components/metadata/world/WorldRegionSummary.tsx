import { useEffect, useMemo, useRef, useState } from 'react';
import {
    WorldStatistics_Chunk,
    WorldStatistics_Region,
    WorldStatistics_World,
} from '../../../../proto/spark_pb';
import ChunkCountsList from './ChunkCountsList';
import EntityCountsList from './EntityCountsList';

interface Region extends WorldStatistics_Region {
    world: string;
    key: string;
}

export interface WorldRegionSummaryProps {
    worlds: WorldStatistics_World[];
}

export default function WorldRegionSummary({
    worlds,
}: WorldRegionSummaryProps) {
    const regions = useMemo(() => {
        const regions: Region[] = [];
        for (const world of worlds) {
            for (const worldRegion of world.regions) {
                // copy the chunks array so the proto data isn't sorted in place
                const chunks: WorldStatistics_Chunk[] = [
                    ...worldRegion.chunks,
                ].sort((a, b) => b.totalEntities - a.totalEntities);
                regions.push({
                    ...worldRegion,
                    chunks,
                    world: world.name,
                    key: regionKey(world.name, chunks),
                });
            }
        }
        regions.sort((a, b) => b.totalEntities - a.totalEntities);
        return regions;
    }, [worlds]);

    const [selectedKey, setSelectedKey] = useState<string>();
    const listRef = useRef<HTMLDivElement>(null);

    // fall back to the busiest region (e.g. if live data no longer has the
    // selected one)
    const selectedIdx = Math.max(
        0,
        regions.findIndex(r => r.key === selectedKey)
    );
    const region = regions[selectedIdx];

    const combinedEntities = useMemo(() => {
        const combinedEntities: Record<string, number> = {};
        for (const chunk of region?.chunks ?? []) {
            for (const [name, count] of Object.entries(chunk.entityCounts)) {
                combinedEntities[name] = (combinedEntities[name] ?? 0) + count;
            }
        }
        return combinedEntities;
    }, [region]);

    // keep the selected row visible within the scrolling list (e.g. when
    // live data moves it); only scrolls the list, never the page
    useEffect(() => {
        const list = listRef.current;
        const row = list?.querySelector<HTMLElement>('[aria-selected=true]');
        if (!list || !row) return;
        const top = row.offsetTop - list.offsetTop;
        if (top < list.scrollTop) {
            list.scrollTop = top;
        } else if (
            top + row.offsetHeight >
            list.scrollTop + list.clientHeight
        ) {
            list.scrollTop = top + row.offsetHeight - list.clientHeight;
        }
    }, [selectedIdx]);

    if (!region) {
        return null;
    }

    return (
        <div className="md-card region-view">
            <div
                className="region-list"
                role="listbox"
                aria-label="Regions"
                ref={listRef}
            >
                {regions.map((r, rank) => (
                    <button
                        key={r.key}
                        role="option"
                        aria-selected={rank === selectedIdx}
                        className={
                            rank === selectedIdx ? 'selected' : undefined
                        }
                        onClick={() => setSelectedKey(r.key)}
                    >
                        <span className="region-rank">#{rank + 1}</span>
                        <span className="region-world">{r.world}</span>
                        <span className="region-stats">
                            {r.totalEntities.toLocaleString()}{' '}
                            <span className="md-muted">entities</span> ·{' '}
                            {r.chunks.length}{' '}
                            <span className="md-muted">chunks</span>
                        </span>
                    </button>
                ))}
            </div>
            <div className="region-details">
                <div>
                    <h4>
                        <span>
                            Entities{' '}
                            <span className="md-muted">
                                {region.totalEntities.toLocaleString()}
                            </span>
                        </span>
                    </h4>
                    <EntityCountsList entityCounts={combinedEntities} />
                </div>
                <div>
                    <h4>
                        <span>
                            Chunks{' '}
                            <span className="md-muted">
                                {region.chunks.length}
                            </span>
                        </span>
                        <span className="md-muted">entities</span>
                    </h4>
                    <ChunkCountsList chunks={region.chunks} />
                </div>
            </div>
        </div>
    );
}

/**
 * Identifies a region by world and its lowest chunk coordinates, so the
 * selection follows the same region when live data re-sorts the list.
 */
function regionKey(world: string, chunks: WorldStatistics_Chunk[]) {
    const minX = Math.min(...chunks.map(c => c.x));
    const minZ = Math.min(...chunks.map(c => c.z));
    return `${world}@${minX},${minZ}`;
}
