import { useState } from 'react';
import {
    RollingAverageValues,
    SystemStatistics as SystemStatisticsProto,
    SystemStatistics_NetInterface,
} from '../../../../proto/spark_pb';
import { formatBytes, formatNumber } from '../../../util/format';
import { networkLevel } from '../../../util/thresholds';

export interface NetworkStatisticsProps {
    systemStatistics: SystemStatisticsProto;
}

const isLoopback = (name: string) => name === 'lo' || /^loopback/i.test(name);

function traffic(data: SystemStatistics_NetInterface) {
    return (
        (data.rxBytesPerSecond?.max || 0) + (data.txBytesPerSecond?.max || 0)
    );
}

export default function NetworkStatistics({
    systemStatistics,
}: NetworkStatisticsProps) {
    const [showIdle, setShowIdle] = useState(false);

    const interfaces = Object.entries(systemStatistics.net || {}).sort(
        ([aName, a], [bName, b]) =>
            Number(isLoopback(aName)) - Number(isLoopback(bName)) ||
            traffic(b) - traffic(a)
    );
    const active = interfaces.filter(([, data]) => traffic(data) > 0);
    const idle = interfaces.filter(([, data]) => traffic(data) <= 0);

    return (
        <div className="md-tab network">
            <p className="md-intro">
                Measured for the whole machine, so also includes traffic from
                other processes.
            </p>
            {active.map(([name, data]) => (
                <NetworkInterface key={name} name={name} data={data} />
            ))}
            {idle.length > 0 && (
                <>
                    <button
                        className="expand-toggle"
                        onClick={() => setShowIdle(!showIdle)}
                        aria-expanded={showIdle}
                    >
                        {showIdle ? '⌃ hide' : '⌄ show'} {idle.length} idle
                        interface{idle.length === 1 ? '' : 's'}
                    </button>
                    {showIdle &&
                        idle.map(([name, data]) => (
                            <NetworkInterface
                                key={name}
                                name={name}
                                data={data}
                            />
                        ))}
                </>
            )}
        </div>
    );
}

const bytesPerSecond = (value: number) => formatBytes(value) + '/s';
const packetsPerSecond = (value: number) => formatNumber(value) + '/s';

const NetworkInterface = ({
    name,
    data,
}: {
    name: string;
    data: SystemStatistics_NetInterface;
}) => (
    <section className="md-card network-card">
        <table className="md-table network-table">
            <thead>
                <tr>
                    <th className="net-interface">
                        <b>{name}</b>
                        {isLoopback(name) && (
                            <span className="md-muted"> (loopback)</span>
                        )}
                    </th>
                    <th className="num">Min</th>
                    <th className="num">Median</th>
                    <th className="num">95th %ile</th>
                    <th className="num">Max</th>
                </tr>
            </thead>
            <tbody>
                <Row
                    label="Transmit"
                    unit="bytes"
                    values={data.txBytesPerSecond}
                    format={bytesPerSecond}
                />
                <Row
                    label="Receive"
                    unit="bytes"
                    values={data.rxBytesPerSecond}
                    format={bytesPerSecond}
                />
                <Row
                    label="Transmit"
                    unit="packets"
                    values={data.txPacketsPerSecond}
                    format={packetsPerSecond}
                />
                <Row
                    label="Receive"
                    unit="packets"
                    values={data.rxPacketsPerSecond}
                    format={packetsPerSecond}
                />
            </tbody>
        </table>
    </section>
);

const Row = ({
    label,
    unit,
    values,
    format,
}: {
    label: string;
    unit: 'bytes' | 'packets';
    values?: RollingAverageValues;
    format: (value: number) => string;
}) => {
    if (!values) {
        return null;
    }
    const cell = (value: number) => (
        <td className={'num net-' + networkLevel(value, unit)}>
            {format(value)}
        </td>
    );
    return (
        <tr>
            <td className="key">
                {label} <span className="md-muted">{unit}</span>
            </td>
            {cell(values.min)}
            {cell(values.median)}
            {cell(values.percentile95)}
            {cell(values.max)}
        </tr>
    );
};
