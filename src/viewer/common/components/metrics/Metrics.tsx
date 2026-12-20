import styles from '../../../../style/metrics.module.scss';
import { Metrics as MetricsProto } from '../../../proto/spark_pb';
import CpuMetric from './types/CpuMetric';
import MemoryAllocMetric from './types/MemoryAllocMetric';
import MemoryMetric from './types/MemoryMetric';
import MsptMetric from './types/MsptMetric';
import PlayerPingMetric from './types/PlayerPingMetric';
import TpsMetric from './types/TpsMetric';
import WorldMetric from './types/WorldMetric';

export interface MetricsProps {
    metrics: MetricsProto;
    /** time range to show, in minutes */
    timeRange: number;
}

export default function Metrics({ metrics, timeRange }: MetricsProps) {
    return (
        <div className={styles.metrics}>
            <div className="metrics-container">
                <TpsMetric metrics={metrics} timeRange={timeRange} />
                <MsptMetric metrics={metrics} timeRange={timeRange} />
                <CpuMetric metrics={metrics} timeRange={timeRange} />
                <MemoryMetric metrics={metrics} timeRange={timeRange} />
                <MemoryAllocMetric metrics={metrics} timeRange={timeRange} />
                <WorldMetric metrics={metrics} timeRange={timeRange} />
                <PlayerPingMetric metrics={metrics} timeRange={timeRange} />
            </div>
        </div>
    );
}
