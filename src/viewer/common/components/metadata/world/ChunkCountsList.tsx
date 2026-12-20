import { Tooltip } from 'react-tooltip';
import { WorldStatistics_Chunk } from '../../../../proto/spark_pb';

export interface ChunkCountsListProps {
    chunks: WorldStatistics_Chunk[];
}

const MAX_CHUNKS = 10;

export default function ChunkCountsList({ chunks }: ChunkCountsListProps) {
    const chunksToDisplay = chunks.slice(0, MAX_CHUNKS);
    const more = chunks.length - MAX_CHUNKS;
    const max = chunksToDisplay[0]?.totalEntities || 1;

    return (
        <>
            <ol className="ranked-counts chunk-counts">
                {chunksToDisplay.map((chunk, i) => (
                    <li key={`${chunk.x},${chunk.z}`}>
                        <span className="count-rank">#{i + 1}</span>
                        <span
                            className="count-name"
                            data-tooltip-id="chunk-tp-tooltip"
                            data-tooltip-content={`/tp ${chunk.x * 16} ~ ${chunk.z * 16}`}
                        >
                            <span className="coord">
                                <span className="md-muted">x</span> {chunk.x}
                            </span>
                            <span className="coord">
                                <span className="md-muted">z</span> {chunk.z}
                            </span>
                        </span>
                        <span className="count-value">
                            {chunk.totalEntities.toLocaleString()}{' '}
                            <span className="md-muted">entities</span>
                        </span>
                        <span className="count-bar" aria-hidden>
                            <span
                                style={{
                                    width: `${(chunk.totalEntities / max) * 100}%`,
                                }}
                            />
                        </span>
                    </li>
                ))}
            </ol>
            {more > 0 && <p className="count-more">and {more} more</p>}
            <Tooltip id="chunk-tp-tooltip" place="left" clickable />
        </>
    );
}
