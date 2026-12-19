import { SystemStatistics_Disk } from '../../../../proto/spark_pb';
import { formatBytes } from '../../../util/format';
import { diskColor } from '../../../util/thresholds';
import { Formatter } from '../format';
import Widget from '../Widget';
import WidgetSingleValue from '../WidgetSingleValue';

export interface DiskWidgetProps {
    disk: SystemStatistics_Disk;
}

export default function DiskWidget({ disk }: DiskWidgetProps) {
    const formatter: Formatter = {
        color: (value, total) => diskColor(value / total),
        format: value => {
            return formatBytes(value);
        },
    };

    return (
        <Widget title="Disk" formatter={formatter}>
            <WidgetSingleValue value={disk.used} total={disk.total} />
        </Widget>
    );
}
