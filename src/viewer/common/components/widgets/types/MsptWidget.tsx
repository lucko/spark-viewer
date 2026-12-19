import { PlatformStatistics_Mspt } from '../../../../proto/spark_pb';
import { formatNumber } from '../../../util/format';
import { msptColor } from '../../../util/thresholds';
import { Formatter } from '../format';
import Widget from '../Widget';
import WidgetValue from '../WidgetValue';

export interface MsptWidgetProps {
    mspt: PlatformStatistics_Mspt;
}

export default function MsptWidget({ mspt }: MsptWidgetProps) {
    const formatter: Formatter = {
        color: value => msptColor(value, mspt.gameMaxIdealMspt),
        format: value => {
            return formatNumber(value);
        },
    };

    return (
        <Widget title="MSPT" formatter={formatter}>
            <WidgetValue value={mspt.last5M!.min} label="min" />
            <WidgetValue value={mspt.last5M!.median} label="med" />
            <WidgetValue value={mspt.last5M!.percentile95} label="95%ile" />
            <WidgetValue value={mspt.last5M!.max} label="max" />
        </Widget>
    );
}
