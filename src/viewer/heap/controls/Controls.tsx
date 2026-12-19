import { useRef } from 'react';
import styles from '../../../style/controls.module.scss';
import StickyLogo from '../../common/components/StickyLogo';
import ViewerTabs, {
    ViewerTab,
    ViewerTabId,
} from '../../common/components/ViewerTabs';
import ExportButton from '../../common/components/controls/ExportButton';
import useIsStuck from '../../common/hooks/useIsStuck';
import { ExportCallback } from '../../common/logic/export';
import { HeapMetadata } from '../../proto/spark_pb';
import HeapTitle from '../HeapTitle';

export interface ControlsProps {
    metadata: HeapMetadata;
    tabs: ViewerTab[];
    activeTab: ViewerTabId;
    setActiveTab: (tab: ViewerTabId) => void;
    exportCallback: ExportCallback;
}

export default function Controls({
    metadata,
    tabs,
    activeTab,
    setActiveTab,
    exportCallback,
}: ControlsProps) {
    const ref = useRef<HTMLDivElement>(null);
    const stuck = useIsStuck(ref);

    return (
        <div className={styles.controls} ref={ref}>
            <div className="controls-row">
                <StickyLogo visible={stuck} />
                <HeapTitle metadata={metadata} />
                <ViewerTabs
                    tabs={tabs}
                    active={activeTab}
                    setActive={setActiveTab}
                />
                <ExportButton exportCallback={exportCallback} />
            </div>
        </div>
    );
}
