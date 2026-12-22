import {
    formatBytesShort,
    formatTime,
    humanFriendlyPercentage,
} from '../../../common/util/format';
import { SamplerMetadata_SamplerMode } from '../../../proto/spark_pb';

export interface NodeTimeAndSourceProps {
    time: number;
    selfTime: number;
    threadTime: number;
    source?: string;
    samplerMode: SamplerMetadata_SamplerMode;
}

export default function NodeTimeAndSource({
    time,
    selfTime,
    threadTime,
    source,
    samplerMode,
}: NodeTimeAndSourceProps) {
    return (
        <span className="time">
            {formatValue(time, samplerMode)}
            {Math.floor(selfTime) > 0 && (
                <>
                    {' '}
                    (self: {formatValue(selfTime, samplerMode)} -{' '}
                    {humanFriendlyPercentage(selfTime / threadTime)})
                </>
            )}
            {!!source && <> ({source})</>}
        </span>
    );
}

export function formatValue(
    value: number,
    samplerMode: SamplerMetadata_SamplerMode
) {
    if (samplerMode === SamplerMetadata_SamplerMode.ALLOCATION) {
        return formatBytesShort(value);
    } else {
        return formatTime(value) + 'ms';
    }
}
