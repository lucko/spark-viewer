import { faTable } from '@fortawesome/free-solid-svg-icons';
import { CSSProperties, useMemo, useRef, useState } from 'react';
import styles from '../../style/heap.module.scss';
import Notice from '../common/components/Notice';
import ViewerTabContent, {
    ViewerTabSection,
} from '../common/components/ViewerTabContent';
import { getViewerTabs } from '../common/components/ViewerTabs';
import useElementHeight from '../common/hooks/useElementHeight';
import useViewerSections from '../common/hooks/useViewerSections';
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
    const sections = useViewerSections(true);
    const controlsRef = useRef<HTMLDivElement>(null);
    const controlsHeight = useElementHeight(controlsRef);
    const mainTab = tabs.find(tab => tab.id === 'main')!;
    const [searchQuery, setSearchQuery] = useState('');
    const entries = useMemo(() => {
        const query = searchQuery.trim().toLowerCase();
        return query
            ? data.entries.filter(entry =>
                  entry.type.toLowerCase().includes(query)
              )
            : data.entries;
    }, [data, searchQuery]);

    return (
        <div
            className={styles.heap}
            style={
                {
                    '--controls-height': `${controlsHeight ?? 60}px`,
                } as CSSProperties
            }
        >
            <Notice />
            <Controls
                metadata={metadata}
                tabs={tabs}
                sections={sections}
                exportCallback={exportCallback}
                barRef={controlsRef}
            />
            <ViewerTabContent
                tabs={tabs}
                sections={sections}
                metadata={metadata}
            />
            <ViewerTabSection tab={mainTab} sections={sections}>
                <HeapToolbar
                    searchQuery={searchQuery}
                    setSearchQuery={setSearchQuery}
                    matchCount={entries.length}
                    totalCount={data.entries.length}
                />
                <div className="heap-table-container">
                    <HeapTable entries={entries} />
                </div>
            </ViewerTabSection>
        </div>
    );
}
