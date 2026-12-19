import { IconProp } from '@fortawesome/fontawesome-svg-core';
import { faChartLine, faInfoCircle } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import classNames from 'classnames';
import { SparkMetadata } from '../../proto/guards';

export type ViewerTabId = 'main' | 'metrics' | 'metadata';

export interface ViewerTab {
    id: ViewerTabId;
    label: string;
    icon: IconProp;
}

/**
 * Builds the list of tabs available for a viewer. Tabs are only included
 * if the data they display is present in the metadata.
 */
export function getViewerTabs(
    metadata: SparkMetadata,
    mainTab?: { label: string; icon: IconProp }
): ViewerTab[] {
    const tabs: ViewerTab[] = [];
    if (mainTab) {
        tabs.push({ id: 'main', ...mainTab });
    }
    if (metadata.metrics) {
        tabs.push({ id: 'metrics', label: 'Metrics', icon: faChartLine });
    }
    if (metadata.platform) {
        tabs.push({ id: 'metadata', label: 'Metadata', icon: faInfoCircle });
    }
    return tabs;
}

export interface ViewerTabsProps {
    tabs: ViewerTab[];
    active: ViewerTabId;
    setActive: (tab: ViewerTabId) => void;
}

export default function ViewerTabs({
    tabs,
    active,
    setActive,
}: ViewerTabsProps) {
    if (tabs.length <= 1) {
        return null;
    }

    return (
        <div className="viewer-tabs" role="tablist">
            {tabs.map(tab => (
                <button
                    key={tab.id}
                    role="tab"
                    aria-selected={active === tab.id}
                    className={classNames('textbox', 'viewer-tab', {
                        toggled: active === tab.id,
                    })}
                    onClick={() => setActive(tab.id)}
                >
                    <FontAwesomeIcon icon={tab.icon} />
                    <span>{tab.label}</span>
                </button>
            ))}
        </div>
    );
}
