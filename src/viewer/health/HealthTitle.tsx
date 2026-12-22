import { faClock, faHeartbeat } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import Head from 'next/head';
import Avatar from '../common/components/Avatar';
import { formatDate } from '../common/util/format';
import { HealthMetadata } from '../proto/spark_pb';

export interface HealthTitleProps {
    metadata: HealthMetadata;
}

export default function HealthTitle({ metadata }: HealthTitleProps) {
    const { user, generatedTime } = metadata;

    const [timeStr, dateStr] = formatDate(generatedTime);

    return (
        <div className="textbox title">
            <Head>
                <title>
                    Health Report @ {timeStr} {dateStr} | spark
                </title>
            </Head>
            <span>
                <FontAwesomeIcon icon={faHeartbeat} />
                Health Report
            </span>
            <span>
                <Avatar user={user} platform={metadata.platform} />
                {user?.name}
            </span>
            <span>
                <FontAwesomeIcon icon={faClock} />
                {timeStr} {dateStr}
            </span>
        </div>
    );
}
