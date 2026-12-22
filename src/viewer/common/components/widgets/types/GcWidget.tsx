import { PlatformStatistics_Gc } from '../../../../proto/spark_pb';
import { formatNumber } from '../../../util/format';
import { gcFrequencyColor, gcTimeColor } from '../../../util/thresholds';
import { Formatter, WidgetFormat } from '../format';
import Widget from '../Widget';
import WidgetValue from '../WidgetValue';

export interface GcWidgetProps {
    gc: PlatformStatistics_Gc;
    title: string;
    label: string;
}

export interface GcFormat {
    label: string;
    time: Formatter;
    frequency: Formatter;
}

/** Short label and colour-coded formatters for a garbage collector. */
export function gcFormat(name: string): GcFormat {
    let label = name;
    if (label === 'G1 Young Generation') {
        label = 'G1 Young';
    } else if (label === 'G1 Old Generation') {
        label = 'G1 Old';
    } else if (label.startsWith('Shenandoah ')) {
        // 'Shenandoah Pauses' => 'Shen Pauses'
        // 'Shenandoah Cycles' => 'Shen Cycles'
        label = 'Shen ' + label.substring('Shenandoah '.length);
    }

    const timeFormatter: Formatter = {
        color: value => gcTimeColor(name, value),
        format: value => {
            return formatNumber(value) + 'ms';
        },
    };

    const freqFormatter: Formatter = {
        color: value => gcFrequencyColor(name, value),
        format: value => {
            if (value < 1000) {
                return (
                    value.toLocaleString('en-US', {
                        maximumSignificantDigits: 2,
                        useGrouping: false,
                    }) + 'ms'
                );
            }

            let minutes = 0;
            let seconds = value / 1000;
            if (seconds > 60) {
                minutes = Math.floor(seconds / 60);
                seconds -= minutes * 60;
            }

            if (minutes) {
                return minutes + 'm' + Math.round(seconds) + 's';
            } else {
                return (
                    seconds.toLocaleString('en-US', {
                        maximumFractionDigits: 1,
                    }) + 's'
                );
            }
        },
    };

    return { label, time: timeFormatter, frequency: freqFormatter };
}

export default function GcWidget({ gc, title, label }: GcWidgetProps) {
    const format = gcFormat(label);
    return (
        <Widget title="GC" label={format.label + ', ' + title}>
            <WidgetValue
                value={gc.total}
                label="total"
                formatter={WidgetFormat.defaultFormatter}
            />
            <WidgetValue
                value={gc.avgTime}
                label="avg time"
                formatter={format.time}
            />
            <WidgetValue
                value={gc.avgFrequency}
                label="avg freq"
                formatter={format.frequency}
            />
        </Widget>
    );
}
