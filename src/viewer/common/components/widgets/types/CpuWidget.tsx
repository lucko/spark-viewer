import { SystemStatistics_Cpu_Usage } from '../../../../proto/spark_pb';
import { cpuColor } from '../../../util/thresholds';
import { Formatter } from '../format';
import Widget from '../Widget';
import WidgetValue from '../WidgetValue';

export interface CpuWidgetProps {
    cpu: SystemStatistics_Cpu_Usage;
    label: string;
}

export default function CpuWidget({ cpu, label }: CpuWidgetProps) {
    const formatter: Formatter = {
        color: value => cpuColor(value),
        format: value => {
            return (
                (value * 100).toLocaleString('en-US', {
                    maximumFractionDigits: 2,
                }) + '%'
            );
        },
    };

    return (
        <Widget title="CPU" label={label} formatter={formatter}>
            <WidgetValue value={cpu.last1M} label="1m" />
            <WidgetValue value={cpu.last15M} label="15m" />
        </Widget>
    );
}
