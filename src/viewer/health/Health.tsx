import { useMemo, useState } from 'react';
import Notice from '../common/components/Notice';
import ViewerTabContent from '../common/components/ViewerTabContent';
import { getViewerTabs, ViewerTabId } from '../common/components/ViewerTabs';
import WidgetStrip from '../common/components/WidgetStrip';
import useSocketClient from '../common/hooks/useSocketClient';
import useToggle from '../common/hooks/useToggle';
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
    const [activeTab, setActiveTab] = useState<ViewerTabId>(
        tabs[0]?.id ?? 'metadata'
    );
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
        <div>
            <Notice />
            <Controls
                metadata={metadata}
                tabs={tabs}
                activeTab={activeTab}
                setActiveTab={setActiveTab}
                exportCallback={exportCallback}
                socket={socket}
                showSocketInfo={showSocketInfo}
                setShowSocketInfo={setShowSocketInfo}
            />
            {showSocketInfo && socket.socket.socket && (
                <SocketInfo socket={socket} />
            )}
            <WidgetStrip metadata={metadata} />
            <ViewerTabContent tab={activeTab} metadata={metadata} />
        </div>
    );
}
