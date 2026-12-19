import {
    faChevronDown,
    faChevronUp,
    faRuler,
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { Dispatch, SetStateAction, useState } from 'react';
import { WindowStatistics } from '../../../proto/spark_pb';
import { TimeSelector } from '../../hooks/useTimeSelector';
import RefineGraphChart from './RefineGraphChart';
import RefineGraphLegend from './RefineGraphLegend';
import { ChartDataWrapper, IGNORED_KEYS, WindowStatisticsKey } from './util';

export interface GraphProps {
    show: boolean;
    setShow: Dispatch<SetStateAction<boolean>>;
    timeSelector: TimeSelector;
    windowStatistics: Record<number, WindowStatistics>;
}

export default function RefineGraph({
    show,
    setShow,
    timeSelector,
    windowStatistics,
}: GraphProps) {
    // get an array of all window times
    const times = Array.from(timeSelector.times).sort();

    // decide which statistics to show
    const sampleStatistics = windowStatistics[times[0]];
    const availableStatisticKeys = (
        Object.keys(sampleStatistics) as WindowStatisticsKey[]
    ).filter(
        key =>
            !!sampleStatistics[key] &&
            sampleStatistics[key] != -1 && // only show statistics we have values for
            !IGNORED_KEYS.includes(key)
    );

    const [statisticKeys, setStatisticKeys] = useState(() => {
        let keys = availableStatisticKeys;
        if (keys.includes('msptMedian')) {
            keys = keys.filter(el => ['msptMedian', 'tps'].includes(el));
        } else if (keys.includes('tps')) {
            keys = keys.filter(el => ['cpuProcess', 'tps'].includes(el));
        } else {
            keys = keys.filter(el => ['cpuProcess', 'cpuSystem'].includes(el));
        }
        return keys;
    });

    const toggle = (
        <button
            className="expand-toggle"
            onClick={() => setShow(value => !value)}
        >
            <FontAwesomeIcon icon={show ? faChevronUp : faChevronDown} />{' '}
            {show ? 'hide refine graph' : 'show refine graph'}
        </button>
    );

    if (!show) {
        return <div className="graph graph-collapsed">{toggle}</div>;
    }

    const maxTime = Math.max(...times);
    const data: ChartDataWrapper[] = statisticKeys.map((statisticName, i) => {
        return {
            statisticName,
            data: times.map(time => ({
                i,
                unit: statisticName,
                x: time - maxTime,
                y: windowStatistics[time][statisticName],
                active: timeSelector.isTimeSelected(time),
            })),
        };
    });

    // calculate maximas so that we can normalise the data & display within the same domain/axis
    const maxima = data.map(wrapper => {
        if (['cpuProcess', 'cpuSystem'].includes(wrapper.statisticName)) {
            return 1; // 100%
        }

        const max = Math.max(...wrapper.data.map(d => d.y));
        if (wrapper.statisticName === 'tps') {
            return Math.max(max, 20);
        }
        if (wrapper.statisticName === 'msptMedian') {
            return Math.ceil(max / 10) * 10; // round up to nearest 5
        }

        const divisor = max > 1000 ? 1000 : max > 100 ? 100 : 10;
        return Math.ceil(max / divisor) * divisor; // round up to nearest 10
    });

    const scale = times.length - 1;

    return (
        <div className="graph">
            <div className="header">
                <h2>
                    <FontAwesomeIcon icon={faRuler} /> Refine
                </h2>
                <p>
                    The graph below shows some key metrics over the course of
                    the profile. You can drag + select with your cursor to
                    refine the profile to a specific time period.
                </p>
            </div>

            <RefineGraphChart
                scale={scale}
                data={data}
                maxima={maxima}
                selectionCallback={(range: [number, number]) => {
                    timeSelector.setSelectedTimes(time => {
                        const x = time - maxTime;
                        return x >= range[0] && x <= range[1];
                    });
                }}
            />

            <RefineGraphLegend
                availableStatisticKeys={availableStatisticKeys}
                statisticKeys={statisticKeys}
                setStatisticKeys={setStatisticKeys}
            />

            {toggle}
        </div>
    );
}
