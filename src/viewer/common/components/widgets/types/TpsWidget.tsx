import { PlatformStatistics_Tps } from '../../../../proto/spark_pb';
import { tpsColor } from '../../../util/thresholds';
import { Formatter } from '../format';
import Widget from '../Widget';
import WidgetValue from '../WidgetValue';

export interface TpsWidgetProps {
    tps: PlatformStatistics_Tps;
}

export default function TpsWidget({ tps }: TpsWidgetProps) {
    const formatter: Formatter = {
        color: value => tpsColor(value, tps.gameTargetTps),
        format: value => {
            return value.toLocaleString('en-US', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
            });
        },
    };

    return (
        <Widget title="TPS" formatter={formatter}>
            <WidgetValue value={tps.last1M} label="1m" />
            <WidgetValue value={tps.last5M} label="5m" />
            <WidgetValue value={tps.last15M} label="15m" />
        </Widget>
    );
}
