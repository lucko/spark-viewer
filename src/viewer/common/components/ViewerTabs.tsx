import { IconProp } from '@fortawesome/fontawesome-svg-core';
import {
    faChartLine,
    faGauge,
    faInfoCircle,
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import classNames from 'classnames';
import { SparkMetadata } from '../../proto/guards';
import { ViewerSections } from '../hooks/useViewerSections';

export type ViewerTabId = 'stats' | 'metadata' | 'metrics' | 'main';

export interface ViewerTab {
    id: ViewerTabId;
    label: string;
    icon: IconProp;
}

/**
 * Builds the list of tabs (sections) available for a viewer, in page order.
 * Tabs are only included if the data they display is present in the metadata.
 */
export function getViewerTabs(
    metadata: SparkMetadata,
    mainTab?: { label: string; icon: IconProp }
): ViewerTab[] {
    const tabs: ViewerTab[] = [];
    if (metadata.platformStatistics) {
        tabs.push({ id: 'stats', label: 'Stats', icon: faGauge });
    }
    if (metadata.platform) {
        tabs.push({ id: 'metadata', label: 'Metadata', icon: faInfoCircle });
    }
    if (metadata.metrics) {
        tabs.push({ id: 'metrics', label: 'Metrics', icon: faChartLine });
    }
    if (mainTab) {
        tabs.push({ id: 'main', ...mainTab });
    }
    return tabs;
}

export interface ViewerTabsProps {
    tabs: ViewerTab[];
    sections: ViewerSections;
}

/**
 * Buttons to show/hide each section. Showing a section also scrolls to it.
 */
export default function ViewerTabs({ tabs, sections }: ViewerTabsProps) {
    if (tabs.length <= 1) {
        return null;
    }

    return (
        <nav className="viewer-tabs">
            {tabs.map(tab => (
                <button
                    key={tab.id}
                    aria-pressed={sections.isOpen(tab.id)}
                    className={classNames('textbox', 'viewer-tab', {
                        toggled: sections.isOpen(tab.id),
                    })}
                    onClick={() => sections.select(tab.id)}
                >
                    <FontAwesomeIcon icon={tab.icon} />
                    <span>{tab.label}</span>
                </button>
            ))}
        </nav>
    );
}
