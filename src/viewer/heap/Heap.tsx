import { faTable } from '@fortawesome/free-solid-svg-icons';
import { useMemo, useState } from 'react';
import styles from '../../style/heap.module.scss';
import Notice from '../common/components/Notice';
import ViewerTabContent from '../common/components/ViewerTabContent';
import { getViewerTabs, ViewerTabId } from '../common/components/ViewerTabs';
import WidgetStrip from '../common/components/WidgetStrip';
import { ExportCallback } from '../common/logic/export';
import { HeapMetadata } from '../proto/spark_pb';
import Controls from './controls/Controls';
import HeapToolbar from './controls/HeapToolbar';
import HeapData from './HeapData';
import HeapTable from './HeapTable';

export interface HeapProps {
    data: HeapData;
    metadata: HeapMetadata;
    exportCallback: ExportCallback;
}

export default function Heap({ data, metadata, exportCallback }: HeapProps) {
    const tabs = useMemo(
        () => getViewerTabs(metadata, { label: 'Heap', icon: faTable }),
        [metadata]
    );
    const [activeTab, setActiveTab] = useState<ViewerTabId>('main');
    const [searchQuery, setSearchQuery] = useState('');
    const entries = useMemo(() => {
        const query = searchQuery.trim().toLowerCase();
        return query
            ? data.entries.filter(entry =>
                  entry.type.toLowerCase().includes(query)
              )
            : data.entries;
    }, [data, searchQuery]);
    const onHeapTab = activeTab === 'main';

    return (
        <div className={styles.heap}>
            <Notice />
            <Controls
                metadata={metadata}
                tabs={tabs}
                activeTab={activeTab}
                setActiveTab={setActiveTab}
                exportCallback={exportCallback}
            />
            <WidgetStrip metadata={metadata} />
            <ViewerTabContent tab={activeTab} metadata={metadata} />
            {onHeapTab && (
                <HeapToolbar
                    searchQuery={searchQuery}
                    setSearchQuery={setSearchQuery}
                    matchCount={entries.length}
                    totalCount={data.entries.length}
                />
            )}
            <div
                className="heap-table-container"
                style={{ display: onHeapTab ? undefined : 'none' }}
            >
                <HeapTable entries={entries} />
            </div>
        </div>
    );
}
