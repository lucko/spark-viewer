import { Dispatch, RefObject, SetStateAction } from 'react';
import ViewerToolbar from '../../../common/components/ViewerToolbar';
import ExportButton from '../../../common/components/controls/ExportButton';
import { ExportCallback } from '../../../common/logic/export';
import { HealthMetadata } from '../../../proto/spark_pb';
import HealthTitle from '../../HealthTitle';
import { SocketBinding } from '../../hooks/useSocketBindings';
import LastUpdateSpinner from './LastUpdateSpinner';

export interface ControlsProps {
    metadata: HealthMetadata;
    /** ref to the sticky top bar, used to offset the sticky section headers */
    barRef?: RefObject<HTMLDivElement>;
    exportCallback: ExportCallback;
    socket: SocketBinding;
    showSocketInfo: boolean;
    setShowSocketInfo: Dispatch<SetStateAction<boolean>>;
}

export default function Controls({
    metadata,
    barRef,
    exportCallback,
    socket,
    showSocketInfo,
    setShowSocketInfo,
}: ControlsProps) {
    return (
        <ViewerToolbar barRef={barRef}>
            <HealthTitle metadata={metadata} />
            <ExportButton exportCallback={exportCallback} />
            <LastUpdateSpinner
                socket={socket}
                showSocketInfo={showSocketInfo}
                setShowSocketInfo={setShowSocketInfo}
            />
        </ViewerToolbar>
    );
}
