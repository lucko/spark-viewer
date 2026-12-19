import { Tooltip } from 'react-tooltip';
import { WorldStatistics_Chunk } from '../../../../proto/spark_pb';

export interface ChunkCountsListProps {
    chunks: WorldStatistics_Chunk[];
}

export default function ChunkCountsList({ chunks }: ChunkCountsListProps) {
    const chunksToDisplay = chunks.slice(0, 10);
    const more = chunks.length - 10;

    return (
        <>
            <ul>
                {chunksToDisplay.map(chunk => (
                    <li key={`${chunk.x},${chunk.z}`}>
                        <span
                            className="count-name"
                            data-tooltip-id="chunk-tp-tooltip"
                            data-tooltip-content={`/tp ${chunk.x * 16} ~ ${chunk.z * 16}`}
                        >
                            {chunk.x}, {chunk.z}
                        </span>
                        <span
                            className="count-value"
                            title={`${chunk.totalEntities.toLocaleString()} entities`}
                        >
                            {chunk.totalEntities.toLocaleString()}
                        </span>
                    </li>
                ))}
                {more > 0 && <li className="count-more">and {more} more</li>}
            </ul>
            <Tooltip id="chunk-tp-tooltip" place="left" clickable />
        </>
    );
}
