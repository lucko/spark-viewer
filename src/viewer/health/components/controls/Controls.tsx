import { Dispatch, RefObject, SetStateAction, useRef } from 'react';
import styles from '../../../../style/controls.module.scss';
import StickyLogo from '../../../common/components/StickyLogo';
import ViewerTabs, { ViewerTab } from '../../../common/components/ViewerTabs';
import ExportButton from '../../../common/components/controls/ExportButton';
import useIsStuck from '../../../common/hooks/useIsStuck';
import { ViewerSections } from '../../../common/hooks/useViewerSections';
import { ExportCallback } from '../../../common/logic/export';
import { HealthMetadata } from '../../../proto/spark_pb';
import HealthTitle from '../../HealthTitle';
import { SocketBinding } from '../../hooks/useSocketBindings';
import LastUpdateSpinner from './LastUpdateSpinner';

export interface ControlsProps {
    metadata: HealthMetadata;
    tabs: ViewerTab[];
    sections: ViewerSections;
    /** ref to the sticky top bar, used to offset the sticky section headers */
    barRef?: RefObject<HTMLDivElement>;
    exportCallback: ExportCallback;
    socket: SocketBinding;
    showSocketInfo: boolean;
    setShowSocketInfo: Dispatch<SetStateAction<boolean>>;
}

export default function Controls({
    metadata,
    tabs,
    sections,
    barRef,
    exportCallback,
    socket,
    showSocketInfo,
    setShowSocketInfo,
}: ControlsProps) {
    const localRef = useRef<HTMLDivElement>(null);
    const ref = barRef ?? localRef;
    const stuck = useIsStuck(ref);

    return (
        <div className={styles.controls} ref={ref}>
            <div className="controls-row">
                <StickyLogo visible={stuck} />
                <HealthTitle metadata={metadata} />
                <ViewerTabs tabs={tabs} sections={sections} />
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
