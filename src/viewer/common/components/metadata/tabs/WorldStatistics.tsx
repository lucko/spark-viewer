import { useMemo, useState } from 'react';
import { WorldStatistics as WorldStatisticsProto } from '../../../../proto/spark_pb';
import MetadataSearch from '../MetadataSearch';
import EntityCountsList from '../world/EntityCountsList';
import WorldRegionSummary from '../world/WorldRegionSummary';

export interface WorldStatisticsProps {
    worldStatistics: WorldStatisticsProto;
}

interface WorldRow {
    name: string;
    entities: number;
    chunks: number;
}

// show a filter box once the list is long enough to scroll
const WORLDS_FILTER_MIN = 10;

export default function WorldStatistics({
    worldStatistics,
}: WorldStatisticsProps) {
    // computed into new arrays: never sort/mutate the proto data in place
    const rows: WorldRow[] = useMemo(
        () =>
            worldStatistics.worlds
                .map(world => ({
                    name: world.name,
                    entities: world.totalEntities,
                    chunks: world.regions.reduce(
                        (acc, region) => acc + region.chunks.length,
                        0
                    ),
                }))
                .sort((a, b) => b.entities - a.entities || b.chunks - a.chunks),
        [worldStatistics.worlds]
    );
    const totalChunks = rows.reduce((acc, row) => acc + row.chunks, 0);

    const [search, setSearch] = useState('');
    const query = search.trim().toLowerCase();
    const filtered = query
        ? rows.filter(row => row.name.toLowerCase().includes(query))
        : rows;

    const hasRegions = worldStatistics.worlds.some(w => w.regions.length);

    return (
        <div className="md-tab world-stats">
            <section className="md-cards">
                <Stat label="Entities" value={worldStatistics.totalEntities} />
                <Stat label="Chunks" value={totalChunks} />
                <Stat label="Worlds" value={rows.length} />
            </section>

            <section>
                <h3 className="md-section-title">
                    Worlds <span className="md-count">{rows.length}</span>
                </h3>
                <div className="md-card worlds-card">
                    {rows.length > WORLDS_FILTER_MIN && (
                        <MetadataSearch
                            value={search}
                            onChange={setSearch}
                            placeholder="Filter worlds…"
                            status={
                                query && `${filtered.length} of ${rows.length}`
                            }
                        />
                    )}
                    <div className="md-scroll">
                        <table className="md-table worlds-table">
                            <thead>
                                <tr>
                                    <th>World</th>
                                    <th className="num">Entities</th>
                                    <th className="num">Chunks</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filtered.map(row => (
                                    <tr key={row.name}>
                                        <td className="key">{row.name}</td>
                                        <td className="num">
                                            {row.entities.toLocaleString()}
                                        </td>
                                        <td className="num">
                                            {row.chunks.toLocaleString()}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        {query && filtered.length === 0 && (
                            <p className="md-muted md-empty">
                                No worlds match &quot;{search.trim()}&quot;.
                            </p>
                        )}
                    </div>
                </div>
            </section>

            <section>
                <h3 className="md-section-title">Top entity types</h3>
                <div className="md-card entity-grid">
                    <EntityCountsList
                        entityCounts={worldStatistics.entityCounts}
                    />
                </div>
            </section>

            {hasRegions && (
                <section>
                    <h3 className="md-section-title">
                        Busiest regions
                        <span className="md-muted region-hint">
                            regions sorted by entity count
                        </span>
                    </h3>
                    <WorldRegionSummary worlds={worldStatistics.worlds} />
                </section>
            )}
        </div>
    );
}

function Stat({ label, value }: { label: string; value: number }) {
    return (
        <div className="md-card md-stat">
            <div className="md-stat-label">{label}</div>
            <div className="md-stat-value">{value.toLocaleString()}</div>
        </div>
    );
}
