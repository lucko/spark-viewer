import { Dispatch, RefObject, SetStateAction, useRef } from 'react';
import styles from '../../../../style/controls.module.scss';
import StickyLogo from '../../../common/components/StickyLogo';
import ViewerTabs, {
    ViewerTab,
    ViewerTabId,
} from '../../../common/components/ViewerTabs';
import ExportButton from '../../../common/components/controls/ExportButton';
import useIsStuck from '../../../common/hooks/useIsStuck';
import { ExportCallback } from '../../../common/logic/export';
import { SamplerMetadata } from '../../../proto/spark_pb';
import { SocketBinding } from '../../hooks/useSocketBindings';
import SamplerTitle from '../SamplerTitle';
import LastUpdateSpinner from './LastUpdateSpinner';

export interface ControlsProps {
    metadata: SamplerMetadata;
    tabs: ViewerTab[];
    activeTab: ViewerTabId;
    setActiveTab: (tab: ViewerTabId) => void;
    exportCallback: ExportCallback;
    socket: SocketBinding;
    showSocketInfo: boolean;
    setShowSocketInfo: Dispatch<SetStateAction<boolean>>;
    /** ref to the sticky top bar, used to offset the profiler toolbar */
    barRef?: RefObject<HTMLDivElement>;
}

/**
 * The sticky top bar: title, page-level tabs, export and live-update status.
 * Call tree / flame graph controls live in ProfilerToolbar
 */
export default function Controls({
    metadata,
    tabs,
    activeTab,
    setActiveTab,
    exportCallback,
    socket,
    showSocketInfo,
    setShowSocketInfo,
    barRef,
}: ControlsProps) {
    const localRef = useRef<HTMLDivElement>(null);
    const ref = barRef ?? localRef;
    const stuck = useIsStuck(ref);

    return (
        <div className={styles.controls} ref={ref}>
            <div className="controls-row">
                <StickyLogo visible={stuck} />
                <SamplerTitle metadata={metadata} />
                <ViewerTabs
                    tabs={tabs}
                    active={activeTab}
                    setActive={setActiveTab}
                />
                <ExportButton exportCallback={exportCallback} />
                <LastUpdateSpinner
                    socket={socket}
                    showSocketInfo={showSocketInfo}
                    setShowSocketInfo={setShowSocketInfo}
                />
            </div>
        </div>
    );
}
