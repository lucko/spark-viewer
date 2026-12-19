import { useEffect, useState } from 'react';
import styles from '../../../style/metadata.module.scss';
import { SparkMetadata } from '../../proto/guards';
import MetadataDetail from './metadata/MetadataDetail';
import Metrics from './metrics/Metrics';
import { ViewerTabId } from './ViewerTabs';

export interface ViewerTabContentProps {
    tab: ViewerTabId;
    metadata: SparkMetadata;
}

/**
 * Renders the content for the shared "Metrics" and "Metadata" tabs.
 * The "main" tab is rendered by each viewer itself.
 *
 * Each tab is mounted the first time it is opened and then kept mounted
 * (hidden when inactive), so state such as the selected metadata sub-tab,
 * search text and time range survives switching tabs.
 */
export default function ViewerTabContent({
    tab,
    metadata,
}: ViewerTabContentProps) {
    const [visited, setVisited] = useState<Set<ViewerTabId>>(
        () => new Set([tab])
    );

    useEffect(() => {
        setVisited(prev => (prev.has(tab) ? prev : new Set(prev).add(tab)));
    }, [tab]);

    const isVisited = (id: ViewerTabId) => visited.has(id) || tab === id;
    const display = (id: ViewerTabId) => (tab === id ? undefined : 'none');

    return (
        <>
            {!!metadata.metrics && isVisited('metrics') && (
                <div style={{ display: display('metrics') }}>
                    <Metrics metrics={metadata.metrics} />
                </div>
            )}
            {!!metadata.platform && isVisited('metadata') && (
                <div
                    className={styles.metadata}
                    style={{ display: display('metadata') }}
                >
                    <MetadataDetail metadata={metadata} />
                </div>
            )}
        </>
    );
}
