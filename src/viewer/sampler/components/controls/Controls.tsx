import { Dispatch, RefObject, SetStateAction } from 'react';
import ViewerToolbar from '../../../common/components/ViewerToolbar';
import ExportButton from '../../../common/components/controls/ExportButton';
import { ExportCallback } from '../../../common/logic/export';
import { SamplerMetadata } from '../../../proto/spark_pb';
import { SocketBinding } from '../../hooks/useSocketBindings';
import SamplerTitle from '../SamplerTitle';
import LastUpdateSpinner from './LastUpdateSpinner';

export interface ControlsProps {
    metadata: SamplerMetadata;
    exportCallback: ExportCallback;
    socket: SocketBinding;
    showSocketInfo: boolean;
    setShowSocketInfo: Dispatch<SetStateAction<boolean>>;
    /** ref to the sticky top bar, used to offset the profiler toolbar */
    barRef?: RefObject<HTMLDivElement>;
}

/**
 * The sticky top bar: logo, title, export, live-update status and theme toggle.
 * Call tree / flame graph controls live in ProfilerToolbar
 */
export default function Controls({
    metadata,
    exportCallback,
    socket,
    showSocketInfo,
    setShowSocketInfo,
    barRef,
}: ControlsProps) {
    return (
        <ViewerToolbar barRef={barRef}>
            <SamplerTitle metadata={metadata} />
            <ExportButton exportCallback={exportCallback} />
            <LastUpdateSpinner
                socket={socket}
                showSocketInfo={showSocketInfo}
                setShowSocketInfo={setShowSocketInfo}
            />
        </ViewerToolbar>
    );
}
