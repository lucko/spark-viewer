import { faTimes } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useRouter } from 'next/router';
import styles from '../../../style/notice.module.scss';
import useToggle from '../hooks/useToggle';

const NOTICE_PREF_KEY = 'prefNoticeDismissed-2026-12-ui-test';

const TEST_BASE_URL = 'https://spark-test.lucko.me';

export default function Notice() {
    const router = useRouter();
    const [dismissed, setDismissed] = useToggle(NOTICE_PREF_KEY, false);

    const code = router.query['code'] as string | undefined;

    // we can't link to local files ('_'), so don't show the notice
    if (dismissed || !code || code === '_') {
        return null;
    }

    const url = TEST_BASE_URL + router.asPath;
    return (
        <div className={styles.notice}>
            <span>
                Hi! 👋 I am working on spark viewer UI changes and would
                appreciate your feedback. Please <a href={url}>click here</a> to
                try it out. Thanks! 💛
            </span>
            <FontAwesomeIcon
                icon={faTimes}
                title="Dismiss"
                onClick={() => setDismissed(true)}
            />
        </div>
    );
}
