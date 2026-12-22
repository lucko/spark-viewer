import { faStream } from '@fortawesome/free-solid-svg-icons';
import { CSSProperties, useMemo, useRef, useState } from 'react';
import { Tooltip } from 'react-tooltip';
import styles from '../../../style/sampler.module.scss';
import Notice from '../../common/components/Notice';
import VersionWarning from '../../common/components/VersionWarning';
import ViewerTabContent, {
    ViewerTabSection,
} from '../../common/components/ViewerTabContent';
import { getViewerTabs } from '../../common/components/ViewerTabs';
import useElementHeight from '../../common/hooks/useElementHeight';
import usePreference from '../../common/hooks/usePreference';
import useSocketClient from '../../common/hooks/useSocketClient';
import useToggle from '../../common/hooks/useToggle';
import useViewerSections from '../../common/hooks/useViewerSections';
import { ExportCallback } from '../../common/logic/export';
import { SamplerMetadata } from '../../proto/spark_pb';
import useFlameGraph from '../hooks/useFlameGraph';
import useGeneratedViews from '../hooks/useGeneratedViews';
import useHighlight from '../hooks/useHighlight';
import useInfoPoints from '../hooks/useInfoPoints';
import useMappings from '../hooks/useMappings';
import useSearchQuery from '../hooks/useSearchQuery';
import useSocketBindings from '../hooks/useSocketBindings';
import useTimeSelector from '../hooks/useTimeSelector';
import VirtualNode from '../node/VirtualNode';
import SamplerData from '../SamplerData';
import Controls from './controls/Controls';
import { DisplayMode } from './controls/DisplayModeToggle';
import ProfilerToolbar from './controls/ProfilerToolbar';
import FlameControls from './flamegraph/FlameControls';
import FlameView from './flamegraph/FlameView';
import NoData from './misc/NoData';
import SocketInfo from './misc/SocketInfo';
import RefineGraph from './refine/RefineGraph';
import SamplerContextMenus from './SamplerContextMenus';
import SettingsMenu from './settings/SettingsMenu';
import SamplerTreeContext from './tree/SamplerTreeContext';
import AllView from './views/AllView';
import FlatView from './views/FlatView';
import SourcesView from './views/SourcesView';
import { View, VIEW_ALL, VIEW_FLAT } from './views/types';

export interface SamplerProps {
    data: SamplerData;
    fetchUpdatedData: (payloadId: string) => void;
    metadata: SamplerMetadata;
    setMetadata: (metadata: SamplerMetadata) => void;
    exportCallback: ExportCallback;
}

export default function Sampler({
    data,
    fetchUpdatedData,
    metadata,
    setMetadata,
    exportCallback,
}: SamplerProps) {
    const searchQuery = useSearchQuery(data);
    const highlighted = useHighlight();
    const [labelMode, setLabelMode] = useState(false);
    const timeSelector = useTimeSelector(
        data.timeWindows,
        data.timeWindowStatistics
    );
    const mappings = useMappings(metadata);
    const infoPoints = useInfoPoints();
    const [displayMode, setDisplayMode] = usePreference<DisplayMode>(
        'prefDisplayMode',
        'tree'
    );
    const flame = useFlameGraph(data);
    const generatedViews = useGeneratedViews(data);
    const [view, setView] = useState<View>(VIEW_ALL);
    // call tree path to reveal, set by "View in Call Tree" in the flame graph
    const [revealPath, setRevealPath] = useState<number[]>();
    const reveal = useMemo(
        () =>
            revealPath && {
                path: revealPath,
                done: () => setRevealPath(undefined),
            },
        [revealPath]
    );
    const [showRefineGraph, setShowRefineGraph] = useToggle(
        'prefShowGraph',
        true
    );
    const [showSettings, setShowSettings] = useState<boolean>(false);
    const [showSocketInfo, setShowSocketInfo] = useToggle(
        'prefShowSocket',
        false
    );

    const socketClient = useSocketClient(data.channelInfo, fetchUpdatedData);
    const socket = useSocketBindings({
        socket: socketClient,
        fetchUpdatedData,
        metadata,
        setMetadata,
    });

    // Sections: Metadata | Metrics | Profiler (main)
    const tabs = useMemo(
        () => getViewerTabs(metadata, { label: 'Profiler', icon: faStream }),
        [metadata]
    );
    const sections = useViewerSections(true);
    const mainTab = tabs.find(tab => tab.id === 'main')!;

    // the profiler toolbar sticks directly below the (sticky) top bar
    const controlsRef = useRef<HTMLDivElement>(null);
    const controlsHeight = useElementHeight(controlsRef);

    function viewAsFlame(node: VirtualNode, thread: VirtualNode) {
        flame.showNode(node, thread);
        setDisplayMode('flame');
    }

    function viewInTree(path: number[]) {
        setView(VIEW_ALL);
        setDisplayMode('tree');
        setRevealPath(path);
    }

    const supported =
        metadata?.platform?.sparkVersion && metadata.platform.sparkVersion >= 2;

    return (
        <div
            className={styles.sampler}
            style={
                {
                    '--controls-height': `${controlsHeight ?? 60}px`,
                } as CSSProperties
            }
        >
            <Controls
                barRef={controlsRef}
                metadata={metadata}
                exportCallback={exportCallback}
                socket={socket}
                showSocketInfo={showSocketInfo}
                setShowSocketInfo={setShowSocketInfo}
            />
            <Notice />

            {showSocketInfo && socket.socket.socket && (
                <SocketInfo socket={socket} />
            )}

            {!supported && <VersionWarning />}

            <ViewerTabContent
                tabs={tabs}
                sections={sections}
                metadata={metadata}
            />

            <ViewerTabSection tab={mainTab} sections={sections}>
                {timeSelector.supported && (
                    <RefineGraph
                        show={showRefineGraph}
                        setShow={setShowRefineGraph}
                        timeSelector={timeSelector}
                        windowStatistics={data.timeWindowStatistics}
                    />
                )}

                <ProfilerToolbar
                    metadata={metadata}
                    displayMode={displayMode}
                    setDisplayMode={setDisplayMode}
                    view={view}
                    setView={setView}
                    sourcesViewSupported={data.sources.hasSources()}
                    searchQuery={searchQuery}
                    showSettings={showSettings}
                    setShowSettings={setShowSettings}
                    flameControls={
                        <FlameControls
                            threads={flame.threads}
                            selectedThread={flame.selectedThread}
                            setSelectedThread={flame.selectThread}
                            customRoot={flame.customRoot}
                            resetRoot={flame.resetRoot}
                            mappings={mappings.mappingsResolver}
                        />
                    }
                />

                {showSettings && (
                    <SettingsMenu
                        mappingsMetadata={mappings.mappingsMetadata}
                        mappings={mappings.mappingsType}
                        setMappings={mappings.requestMappings}
                        infoPoints={infoPoints.enabled}
                        toggleInfoPoints={infoPoints.toggleEnabled}
                    />
                )}

                {flame.flameData && (
                    <FlameView
                        hidden={displayMode !== 'flame'}
                        flameData={flame.flameData}
                        thread={flame.thread!}
                        mappings={mappings.mappingsResolver}
                        metadata={metadata}
                        timeSelector={timeSelector}
                        infoPoints={infoPoints}
                    />
                )}

                <div
                    style={{
                        display: displayMode === 'tree' ? undefined : 'none',
                    }}
                >
                    <SamplerTreeContext
                        mappings={mappings.mappingsResolver}
                        infoPoints={infoPoints}
                        highlighted={highlighted}
                        searchQuery={searchQuery}
                        labelMode={labelMode}
                        metadata={metadata}
                        timeSelector={timeSelector}
                    >
                        {view === VIEW_ALL ? (
                            <AllView
                                data={data}
                                setLabelMode={setLabelMode}
                                reveal={reveal}
                            />
                        ) : view === VIEW_FLAT ? (
                            <FlatView
                                data={generatedViews.flat?.data ?? data}
                                viewData={generatedViews.flat?.viewData}
                                setLabelMode={setLabelMode}
                            />
                        ) : (
                            <SourcesView
                                data={generatedViews.sources?.data ?? data}
                                viewData={generatedViews.sources?.viewData}
                                setLabelMode={setLabelMode}
                            />
                        )}
                        {infoPoints.enabled && (
                            <Tooltip
                                id="infopoint-tooltip"
                                place="right"
                                className="infopoint-tooltip"
                                clickable
                            />
                        )}
                    </SamplerTreeContext>
                </div>

                {data.threads.length === 0 && (
                    <NoData isConnectedToSocket={!!socket.socket.socket} />
                )}
            </ViewerTabSection>

            <SamplerContextMenus
                highlighted={highlighted}
                viewAsFlame={viewAsFlame}
                viewInTree={viewInTree}
            />
        </div>
    );
}
