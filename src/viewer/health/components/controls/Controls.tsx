import { Dispatch, SetStateAction, useRef } from 'react';
import styles from '../../../../style/controls.module.scss';
import StickyLogo from '../../../common/components/StickyLogo';
import ViewerTabs, {
    ViewerTab,
    ViewerTabId,
} from '../../../common/components/ViewerTabs';
import ExportButton from '../../../common/components/controls/ExportButton';
import useIsStuck from '../../../common/hooks/useIsStuck';
import { ExportCallback } from '../../../common/logic/export';
import { HealthMetadata } from '../../../proto/spark_pb';
import HealthTitle from '../../HealthTitle';
import { SocketBinding } from '../../hooks/useSocketBindings';
import LastUpdateSpinner from './LastUpdateSpinner';

export interface ControlsProps {
    metadata: HealthMetadata;
    tabs: ViewerTab[];
    activeTab: ViewerTabId;
    setActiveTab: (tab: ViewerTabId) => void;
    exportCallback: ExportCallback;
    socket: SocketBinding;
    showSocketInfo: boolean;
    setShowSocketInfo: Dispatch<SetStateAction<boolean>>;
}

export default function Controls({
    metadata,
    tabs,
    activeTab,
    setActiveTab,
    exportCallback,
    socket,
    showSocketInfo,
    setShowSocketInfo,
}: ControlsProps) {
    const ref = useRef<HTMLDivElement>(null);
    const stuck = useIsStuck(ref);

    return (
        <div className={styles.controls} ref={ref}>
            <div className="controls-row">
                <StickyLogo visible={stuck} />
                <HealthTitle metadata={metadata} />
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
