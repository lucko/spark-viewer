import { faChevronDown, faChevronUp } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import styles from '../../../style/widgets.module.scss';
import { SparkMetadata } from '../../proto/guards';
import useToggle from '../hooks/useToggle';
import Widgets from './widgets/Widgets';

export interface WidgetStripProps {
    metadata: SparkMetadata;
}

/**
 * A compact, always visible row of the key widgets, with a button to expand
 * and show all of them.
 */
export default function WidgetStrip({ metadata }: WidgetStripProps) {
    const [showAll, , toggleShowAll] = useToggle('prefShowAllWidgets', false);

    if (!metadata.platformStatistics) {
        return null;
    }

    return (
        <div className={styles.widgetStrip}>
            <Widgets metadata={metadata} expanded={showAll} />
            <button className="expand-toggle" onClick={toggleShowAll}>
                <FontAwesomeIcon icon={showAll ? faChevronUp : faChevronDown} />{' '}
                {showAll ? 'show less' : 'show all stats'}
            </button>
        </div>
    );
}
