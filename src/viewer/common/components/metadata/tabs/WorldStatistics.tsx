import { useMemo, useState } from 'react';
import {
    WorldStatistics as WorldStatisticsProto,
    WorldStatistics_World,
} from '../../../../proto/spark_pb';
import MetadataSearch from '../MetadataSearch';
import EntityCountsList from '../world/EntityCountsList';
import WorldRegionSummary from '../world/WorldRegionSummary';

export interface WorldStatisticsProps {
    worldStatistics: WorldStatisticsProto;
}

export default function WorldStatistics({
    worldStatistics: { worlds, totalEntities, entityCounts },
}: WorldStatisticsProps) {
    const rows = useMemo(() => worldRows(worlds), [worlds]);
    const totalChunks = rows.reduce((total, row) => total + row.chunks, 0);
    const hasRegions = worlds.some(world => world.regions.length);

    return (
        <div className="md-tab world-stats">
            <section className="md-cards">
                <Stat label="Total Entities" value={totalEntities} />
                <Stat label="Total Chunks" value={totalChunks} />
                <Stat label="Worlds" value={rows.length} />
            </section>
            <WorldsSection rows={rows} />
            <section>
                <h3 className="md-section-title">Top Entity Types</h3>
                <div className="md-card entity-grid">
                    <EntityCountsList entityCounts={entityCounts} />
                </div>
            </section>
            {hasRegions && (
                <section>
                    <h3 className="md-section-title">
                        Busiest Regions
                        <span className="md-muted">
                            (regions sorted by entity count)
                        </span>
                    </h3>
                    <WorldRegionSummary worlds={worlds} />
                </section>
            )}
        </div>
    );
}

const Stat = ({ label, value }: { label: string; value: number }) => (
    <div className="md-card md-stat">
        <div className="md-stat-label">{label}</div>
        <div className="md-stat-value">{value.toLocaleString()}</div>
    </div>
);

const WorldsSection = ({ rows }: { rows: WorldRow[] }) => {
    const [search, setSearch] = useState('');
    const query = search.trim().toLowerCase();
    const filtered = query
        ? rows.filter(row => row.name.toLowerCase().includes(query))
        : rows;

    return (
        <section>
            <h3 className="md-section-title">
                Worlds <span className="md-muted">({rows.length})</span>
            </h3>
            <div className="md-card worlds-card">
                {rows.length > MIN_WORLDS_FOR_FILTER && (
                    <MetadataSearch
                        value={search}
                        onChange={setSearch}
                        placeholder="Filter worlds..."
                        status={query && `${filtered.length} of ${rows.length}`}
                    />
                )}
                <div className="md-scroll">
                    <WorldsTable rows={filtered} />
                    {query && filtered.length === 0 && (
                        <p className="md-muted md-empty">
                            No worlds match &quot;{search.trim()}&quot;.
                        </p>
                    )}
                </div>
            </div>
        </section>
    );
};

const WorldsTable = ({ rows }: { rows: WorldRow[] }) => (
    <table className="md-table worlds-table">
        <thead>
            <tr>
                <th>World</th>
                <th className="num">Entities</th>
                <th className="num">Chunks</th>
            </tr>
        </thead>
        <tbody>
            {rows.map(({ name, entities, chunks }) => (
                <tr key={name}>
                    <td className="key">{name}</td>
                    <td className="num">{entities.toLocaleString()}</td>
                    <td className="num">{chunks.toLocaleString()}</td>
                </tr>
            ))}
        </tbody>
    </table>
);

// show a filter box once the list is long enough to scroll
const MIN_WORLDS_FOR_FILTER = 10;

interface WorldRow {
    name: string;
    entities: number;
    chunks: number;
}

function worldRows(worlds: WorldStatistics_World[]): WorldRow[] {
    return worlds
        .map(world => ({
            name: world.name,
            entities: world.totalEntities,
            chunks: world.regions.reduce(
                (total, region) => total + region.chunks.length,
                0
            ),
        }))
        .sort((a, b) => b.entities - a.entities || b.chunks - a.chunks);
}
