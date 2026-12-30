import { useEffect, useMemo, useRef, useState } from 'react';
import {
    WorldStatistics_Chunk,
    WorldStatistics_Region,
    WorldStatistics_World,
} from '../../../../proto/spark_pb';
import ChunkCountsList from './ChunkCountsList';
import EntityCountsList from './EntityCountsList';

// rendering thousands of rows makes the page slow, so only list the busiest
const MAX_REGIONS = 100;

export interface WorldRegionSummaryProps {
    worlds: WorldStatistics_World[];
    entityTypesDictionary: string[];
}

export default function WorldRegionSummary({
    worlds,
    entityTypesDictionary,
}: WorldRegionSummaryProps) {
    const allRegions = useMemo(() => regionsByEntityCount(worlds), [worlds]);
    const regions = allRegions.slice(0, MAX_REGIONS);
    const more = allRegions.length - regions.length;
    const [selectedKey, setSelectedKey] = useState<string>();

    // fall back to the busiest region (e.g. if live data no longer has the
    // selected one)
    const selectedIndex = Math.max(
        0,
        regions.findIndex(region => region.key === selectedKey)
    );
    const selected = regions[selectedIndex];

    if (!selected) {
        return null;
    }

    return (
        <div className="md-card region-view">
            <RegionList
                regions={regions}
                more={more}
                selectedIndex={selectedIndex}
                onSelect={setSelectedKey}
            />
            <RegionDetails
                region={selected}
                entityTypesDictionary={entityTypesDictionary}
            />
        </div>
    );
}

const RegionList = ({
    regions,
    more,
    selectedIndex,
    onSelect,
}: {
    regions: Region[];
    more: number;
    selectedIndex: number;
    onSelect: (key: string) => void;
}) => {
    const listRef = useRef<HTMLDivElement>(null);

    // keep the selected row visible within the scrolling list (e.g. when
    // live data moves it); only scrolls the list, never the page
    useEffect(() => {
        const list = listRef.current;
        const row = list?.querySelector<HTMLElement>('[aria-selected=true]');
        if (!list || !row) {
            return;
        }
        const top = row.offsetTop - list.offsetTop;
        const bottom = top + row.offsetHeight;
        if (top < list.scrollTop) {
            list.scrollTop = top;
        } else if (bottom > list.scrollTop + list.clientHeight) {
            list.scrollTop = bottom - list.clientHeight;
        }
    }, [selectedIndex]);

    return (
        <div
            className="region-list"
            role="listbox"
            aria-label="Regions"
            ref={listRef}
        >
            {regions.map((region, rank) => {
                const isSelected = rank === selectedIndex;
                return (
                    <button
                        key={region.key}
                        role="option"
                        aria-selected={isSelected}
                        className={isSelected ? 'selected' : undefined}
                        onClick={() => onSelect(region.key)}
                    >
                        <span className="region-rank">#{rank + 1}</span>
                        <span className="region-world">{region.world}</span>
                        <span className="region-stats">
                            {region.totalEntities.toLocaleString()}{' '}
                            <span className="md-muted">entities</span>,{' '}
                            {region.chunks.length}{' '}
                            <span className="md-muted">chunks</span>
                        </span>
                    </button>
                );
            })}
            {more > 0 && <p className="count-more">and {more} more</p>}
        </div>
    );
};

const RegionDetails = ({
    region,
    entityTypesDictionary,
}: {
    region: Region;
    entityTypesDictionary: string[];
}) => {
    const entityCounts = useMemo(
        () => combineEntityCounts(region.chunks, entityTypesDictionary),
        [region, entityTypesDictionary]
    );
    return (
        <div className="region-details">
            <div>
                <DetailsHeading
                    title="Entities"
                    count={region.totalEntities.toLocaleString()}
                />
                <EntityCountsList entityCounts={entityCounts} />
            </div>
            <div>
                <DetailsHeading title="Chunks" count={region.chunks.length} />
                <ChunkCountsList chunks={region.chunks} />
            </div>
        </div>
    );
};

const DetailsHeading = ({
    title,
    count,
}: {
    title: string;
    count: string | number;
}) => (
    <h4>
        <span>
            {title} <span className="md-muted">({count})</span>
        </span>
    </h4>
);

interface Region extends WorldStatistics_Region {
    world: string;
    key: string;
}

function regionsByEntityCount(worlds: WorldStatistics_World[]): Region[] {
    return worlds
        .flatMap(world =>
            world.regions.map(region => {
                const chunks = [...region.chunks].sort(
                    (a, b) => b.totalEntities - a.totalEntities
                );
                return {
                    ...region,
                    chunks,
                    world: world.name,
                    key: regionKey(world.name, chunks),
                };
            })
        )
        .sort((a, b) => b.totalEntities - a.totalEntities);
}

// Keyed by world and its lowest chunk (a chunk only belongs to one region), so
// the selection follows the same region when live data re-sorts the list.
function regionKey(world: string, chunks: WorldStatistics_Chunk[]) {
    const { x, z } = chunks.reduce((min, chunk) =>
        chunk.x < min.x || (chunk.x === min.x && chunk.z < min.z) ? chunk : min
    );
    return `${world}@${x},${z}`;
}

function combineEntityCounts(
    chunks: WorldStatistics_Chunk[],
    entityTypesDictionary: string[]
): Record<string, number> {
    const counts: Record<string, number> = {};
    for (const chunk of chunks) {
        for (const [name, count] of Object.entries(chunk.entityCounts)) {
            counts[name] = (counts[name] ?? 0) + count;
        }
        for (const [typeId, count] of Object.entries(
            chunk.entityTypeIdCounts
        )) {
            const name = entityTypesDictionary[parseInt(typeId, 10)];
            counts[name] = (counts[name] ?? 0) + count;
        }
    }
    return counts;
}
