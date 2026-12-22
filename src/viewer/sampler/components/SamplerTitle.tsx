import {
    faClock,
    faFilter,
    faMicrochip,
    faQuoteLeft,
    faStopwatch,
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import Head from 'next/head';
import Avatar from '../../common/components/Avatar';
import { formatBytesShort, formatDate } from '../../common/util/format';
import {
    SamplerMetadata,
    SamplerMetadata_DataAggregator_Type,
    SamplerMetadata_SamplerMode,
} from '../../proto/spark_pb';

export interface SamplerTitleProps {
    metadata: SamplerMetadata;
}

export default function SamplerTitle({ metadata }: SamplerTitleProps) {
    const { user, startTime, interval, dataAggregator } = metadata;

    const [startTimeStr, startDateStr] = formatDate(startTime);

    let ticksOver = '';
    if (
        dataAggregator &&
        dataAggregator.type === SamplerMetadata_DataAggregator_Type.TICKED
    ) {
        ticksOver =
            'ticks >= ' + dataAggregator.tickLengthThreshold / 1000 + 'ms';
    }

    const alloc =
        metadata.samplerMode === SamplerMetadata_SamplerMode.ALLOCATION;
    const lock = metadata.samplerMode === SamplerMetadata_SamplerMode.LOCK;
    const title = alloc ? 'Memory Profile' : lock ? 'Lock Profile' : 'Profile';
    const formattedInterval = alloc
        ? formatBytesShort(interval)
        : `${interval / 1000}ms`;

    return (
        <div className="textbox title">
            <Head>
                <title>
                    {title} @ {startTimeStr} {startDateStr} | spark
                </title>
            </Head>
            <span>
                <FontAwesomeIcon icon={faMicrochip} />
                {title}
            </span>
            {metadata.comment && (
                <span>
                    <FontAwesomeIcon icon={faQuoteLeft} />
                    {metadata.comment}
                </span>
            )}
            <span>
                <Avatar user={user} platform={metadata.platform} />
                {user?.name}
            </span>
            <span>
                <FontAwesomeIcon icon={faClock} />
                {startTimeStr} {startDateStr}
            </span>
            <span>
                <FontAwesomeIcon icon={faStopwatch} />
                {lock ? 'lock contention, threshold' : 'interval'}{' '}
                {formattedInterval}
            </span>
            {ticksOver && (
                <span>
                    <FontAwesomeIcon icon={faFilter} />
                    {ticksOver}
                </span>
            )}
        </div>
    );
}
