import { CSSProperties, useMemo, useRef } from 'react';
import Notice from '../common/components/Notice';
import ViewerTabContent from '../common/components/ViewerTabContent';
import { getViewerTabs } from '../common/components/ViewerTabs';
import useElementHeight from '../common/hooks/useElementHeight';
import useSocketClient from '../common/hooks/useSocketClient';
import useToggle from '../common/hooks/useToggle';
import useViewerSections from '../common/hooks/useViewerSections';
import { ExportCallback } from '../common/logic/export';
import { HealthMetadata } from '../proto/spark_pb';
import Controls from './components/controls/Controls';
import SocketInfo from './components/SocketInfo';
import HealthData from './HealthData';
import useSocketBindings from './hooks/useSocketBindings';

export interface HealthProps {
    data: HealthData;
    metadata: HealthMetadata;
    setMetadata: (metadata: HealthMetadata) => void;
    exportCallback: ExportCallback;
}

export default function Health({
    data,
    metadata,
    setMetadata,
    exportCallback,
}: HealthProps) {
    const tabs = useMemo(() => getViewerTabs(metadata), [metadata]);
    const sections = useViewerSections(false);
    const controlsRef = useRef<HTMLDivElement>(null);
    const controlsHeight = useElementHeight(controlsRef);
    const [showSocketInfo, setShowSocketInfo] = useToggle(
        'prefShowSocket',
        false
    );

    // WebSocket
    const socketClient = useSocketClient(data.channelInfo, () => {});
    const socket = useSocketBindings({
        socket: socketClient,
        fetchUpdatedData: () => {},
        metadata,
        setMetadata,
    });

    return (
        <div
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
                socket={socket}
                showSocketInfo={showSocketInfo}
                setShowSocketInfo={setShowSocketInfo}
                barRef={controlsRef}
            />
            {showSocketInfo && socket.socket.socket && (
                <SocketInfo socket={socket} />
            )}
            <ViewerTabContent
                tabs={tabs}
                sections={sections}
                metadata={metadata}
            />
        </div>
    );
}
