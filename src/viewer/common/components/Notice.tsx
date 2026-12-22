import { faTimes } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useRouter } from 'next/router';
import styles from '../../../style/notice.module.scss';
import useToggle from '../hooks/useToggle';

const NOTICE_PREF_KEY = 'prefNoticeDismissed-2026-12-new-ui';

export default function Notice() {
    const router = useRouter();
    const [dismissed, setDismissed] = useToggle(NOTICE_PREF_KEY, false);

    const code = router.query['code'] as string | undefined;
    if (dismissed || !code || code === '_') {
        return null;
    }

    const url = 'https://github.com/lucko/spark-viewer/discussions/105';
    return (
        <div className={styles.notice}>
            <span>
                Hi! 👋 I&apos;ve made some changes to the viewer UI - I hope you
                like them! If you have feedback, please{' '}
                <a href={url} target="_blank">
                    share it here
                </a>
                . Thanks! ~lucko 💛
            </span>
            <FontAwesomeIcon
                icon={faTimes}
                title="Dismiss"
                onClick={() => setDismissed(true)}
            />
        </div>
    );
}
