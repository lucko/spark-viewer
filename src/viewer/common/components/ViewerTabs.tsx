import { IconProp } from '@fortawesome/fontawesome-svg-core';
import {
    faChartLine,
    faGauge,
    faInfoCircle,
} from '@fortawesome/free-solid-svg-icons';
import { SparkMetadata } from '../../proto/guards';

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
