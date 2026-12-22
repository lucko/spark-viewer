import { faClock, faMemory } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import Head from 'next/head';
import Avatar from '../common/components/Avatar';
import { formatDate } from '../common/util/format';
import { HeapMetadata } from '../proto/spark_pb';

export interface HeapTitleProps {
    metadata: HeapMetadata;
}

export default function HeapTitle({ metadata }: HeapTitleProps) {
    const { user, generatedTime } = metadata;

    let time;
    if (generatedTime) {
        const [timeStr, dateStr] = formatDate(generatedTime);
        time = `${timeStr} ${dateStr}`;
    }

    return (
        <div className="textbox title">
            <Head>
                <title>
                    {time
                        ? `Heap Summary @ ${time} | spark`
                        : 'Heap Summary | spark'}
                </title>
            </Head>
            <span>
                <FontAwesomeIcon icon={faMemory} />
                Heap Summary
            </span>
            <span>
                <Avatar user={user} platform={metadata.platform} />
                {user?.name}
            </span>
            {time && (
                <span>
                    <FontAwesomeIcon icon={faClock} />
                    {time}
                </span>
            )}
        </div>
    );
}
