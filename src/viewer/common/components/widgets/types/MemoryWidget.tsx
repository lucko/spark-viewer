import {
    MemoryUsage,
    SystemStatistics_Memory_MemoryPool,
} from '../../../../proto/spark_pb';
import { formatBytes } from '../../../util/format';
import { memoryColor } from '../../../util/thresholds';
import { Formatter } from '../format';
import Widget from '../Widget';
import WidgetSingleValue from '../WidgetSingleValue';

export interface MemoryWidgetProps {
    memory: MemoryUsage | SystemStatistics_Memory_MemoryPool;
    label: string;
}

export default function MemoryWidget({ memory, label }: MemoryWidgetProps) {
    const formatter: Formatter = {
        color: (value, total) => memoryColor(value / total),
        format: value => {
            return formatBytes(value);
        },
    };

    const total =
        (memory as MemoryUsage).committed ??
        (memory as SystemStatistics_Memory_MemoryPool).total;

    return (
        <Widget title="Memory" label={label} formatter={formatter}>
            <WidgetSingleValue value={memory.used} total={total} />
        </Widget>
    );
}
