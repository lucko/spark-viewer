import { faStream } from '@fortawesome/free-solid-svg-icons';
import dynamic from 'next/dynamic';
import {
    CSSProperties,
    Suspense,
    useEffect,
    useMemo,
    useRef,
    useState,
} from 'react';
import { Item, ItemParams, Menu } from 'react-contexify';
import 'react-contexify/dist/ReactContexify.css';
import { Tooltip } from 'react-tooltip';
import styles from '../../../style/sampler.module.scss';
import Notice from '../../common/components/Notice';
import VersionWarning from '../../common/components/VersionWarning';
import ViewerTabContent, {
    ViewerTabSection,
} from '../../common/components/ViewerTabContent';
import { getViewerTabs } from '../../common/components/ViewerTabs';
import useElementHeight from '../../common/hooks/useElementHeight';
import useSocketClient from '../../common/hooks/useSocketClient';
import useToggle from '../../common/hooks/useToggle';
import useViewerSections from '../../common/hooks/useViewerSections';
import { ExportCallback } from '../../common/logic/export';
import { SamplerMetadata } from '../../proto/spark_pb';
import useHighlight from '../hooks/useHighlight';
import useInfoPoints from '../hooks/useInfoPoints';
import useMappings from '../hooks/useMappings';
import useSearchQuery from '../hooks/useSearchQuery';
import useSocketBindings from '../hooks/useSocketBindings';
import useTimeSelector from '../hooks/useTimeSelector';
import BasicVirtualNode from '../node/BasicVirtualNode';
import VirtualNode from '../node/VirtualNode';
import SamplerData from '../SamplerData';
import { FlatViewData } from '../worker/FlatViewGenerator';
import RemoteSamplerWorker from '../worker/RemoteSamplerWorker';
import { SourcesViewData } from '../worker/SourceViewGenerator';
import Controls from './controls/Controls';
import { DisplayMode } from './controls/DisplayModeToggle';
import ProfilerToolbar from './controls/ProfilerToolbar';
import Flame from './flamegraph/Flame';
import FlameControls, { threadKey } from './flamegraph/FlameControls';
import NoData from './misc/NoData';
import SocketInfo from './misc/SocketInfo';
import SamplerContext from './SamplerContext';
import SettingsMenu from './settings/SettingsMenu';
import AllView from './views/AllView';
import PackageNamesButton from './views/button/PackageNamesButton';
import FlatView from './views/FlatView';
import SourcesView from './views/SourcesView';
import { View, VIEW_ALL, VIEW_FLAT } from './views/types';

const RefineGraph = dynamic(() => import('./refine/RefineGraph'));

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
    const [displayMode, setDisplayMode] = useState<DisplayMode>('tree');
    // the frame the flame graph is rooted at, if opened via "View as Flame
    // Graph". This is a snapshot: it isn't updated by live data.
    const [flameRoot, setFlameRoot] = useState<VirtualNode>();
    const [flameThreadKey, setFlameThreadKey] = useState<string>();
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
    const [showFlamePackageNames, setShowFlamePackageNames] = useToggle(
        'prefFlamePackageNames',
        false
    );
    const [showSocketInfo, setShowSocketInfo] = useToggle(
        'prefShowSocket',
        false
    );

    // views reference nodes by id so keep them tied to their data
    // otherwise old ids gets resolved against the new node map
    const [flatViewData, setFlatViewData] = useState<{
        data: SamplerData;
        viewData: FlatViewData;
    }>();
    const [sourcesViewData, setSourcesViewData] = useState<{
        data: SamplerData;
        viewData: SourcesViewData;
    }>();

    // Generate flat & sources view in the background on first load
    useEffect(() => {
        let cancelled = false;
        (async () => {
            const worker = await RemoteSamplerWorker.create(data);

            try {
                const tasks: Promise<void>[] = [];

                if (data.sources.hasSources()) {
                    tasks.push(
                        worker.generateSourcesView().then(viewData => {
                            if (!cancelled) {
                                setSourcesViewData({
                                    data,
                                    viewData,
                                });
                            }
                        })
                    );
                }

                tasks.push(
                    worker.generateFlatView().then(viewData => {
                        if (!cancelled) {
                            setFlatViewData({ data, viewData });
                        }
                    })
                );

                await Promise.all(tasks);
            } finally {
                worker.close();
            }
        })();
        return () => {
            cancelled = true;
        };
    }, [data]);

    // WebSocket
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

    // Threads available to the flame graph, in the same (alphabetical) order
    // as the call tree. The first is selected by default
    const flameThreads = useMemo(
        () => data.threads.map(thread => new BasicVirtualNode(data, thread)),
        [data]
    );
    const flameThread =
        flameThreads.find(t => threadKey(t) === flameThreadKey) ??
        flameThreads[0];
    const flameData = flameRoot ?? flameThread;
    const showFlame = displayMode === 'flame';

    // like the call tree, keep the flame graph mounted (but hidden) once it's
    // been opened, so its zoom survives switching views
    const [flameOpened, setFlameOpened] = useState(false);
    if (showFlame && !flameOpened) {
        setFlameOpened(true);
    }

    function selectFlameThread(key: string) {
        setFlameThreadKey(key);
        setFlameRoot(undefined);
    }

    // Callback function for the "Toggle bookmark" context menu button
    function handleHighlight(args: ItemParams<{ node: VirtualNode }>) {
        if (!args.props) return;
        highlighted.toggle(args.props.node);
    }

    // Callback function for the "Clear all bookmarks" context menu button
    function handleHighlightClear() {
        highlighted.clear();
    }

    // Callback function for the "View as Flame Graph" context menu button
    function handleFlame(args: ItemParams<{ node: VirtualNode }>) {
        const node = args.props?.node;
        if (!node) return;

        // a whole thread from the "all" view: just select that thread
        if (
            node instanceof BasicVirtualNode &&
            node.getDetails().type === 'thread'
        ) {
            selectFlameThread(threadKey(node));
            setDisplayMode('flame');
            return;
        }

        // select the frame's thread too (if unambiguous), so "whole thread"
        // goes back to it
        let ancestor: VirtualNode | undefined = node;
        while (ancestor && ancestor.getDetails().type !== 'thread') {
            const parents: VirtualNode[] = ancestor.getParents();
            ancestor = parents.length === 1 ? parents[0] : undefined;
        }
        if (ancestor instanceof BasicVirtualNode) {
            setFlameThreadKey(threadKey(ancestor));
        }

        setFlameRoot(node);
        setDisplayMode('flame');
    }

    // Callback function for the "View in Call Tree" flame graph menu button
    function handleViewInTree(args: ItemParams<{ node: VirtualNode }>) {
        const path = args.props && callTreePath(args.props.node);
        if (!path) {
            return;
        }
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
                    <Suspense fallback={null}>
                        <RefineGraph
                            show={showRefineGraph}
                            setShow={setShowRefineGraph}
                            timeSelector={timeSelector}
                            windowStatistics={data.timeWindowStatistics}
                        />
                    </Suspense>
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
                            threads={flameThreads}
                            selectedThread={flameThread}
                            setSelectedThread={selectFlameThread}
                            customRoot={flameRoot}
                            resetRoot={() => setFlameRoot(undefined)}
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

                {flameOpened && flameData && (
                    <div
                        className="flameview"
                        style={{ display: showFlame ? undefined : 'none' }}
                    >
                        <div className="header view-header">
                            <p className="view-description">
                                Click a frame to zoom in, and a parent frame to
                                zoom back out. To graph part of the tree,
                                right-click a frame in the call tree and choose
                                &quot;View as Flame Graph&quot;.
                            </p>
                            <div className="view-options">
                                <PackageNamesButton
                                    showPackageNames={showFlamePackageNames}
                                    setShowPackageNames={
                                        setShowFlamePackageNames
                                    }
                                />
                            </div>
                        </div>
                        <Flame
                            flameData={flameData}
                            mappings={mappings.mappingsResolver}
                            metadata={metadata}
                            timeSelector={timeSelector}
                            showPackageNames={showFlamePackageNames}
                        />
                    </div>
                )}

                <div
                    style={{
                        display: displayMode === 'tree' ? undefined : 'none',
                    }}
                >
                    <SamplerContext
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
                                data={flatViewData?.data ?? data}
                                viewData={flatViewData?.viewData}
                                setLabelMode={setLabelMode}
                            />
                        ) : (
                            <SourcesView
                                data={sourcesViewData?.data ?? data}
                                viewData={sourcesViewData?.viewData}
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
                    </SamplerContext>
                </div>

                {data.threads.length === 0 && (
                    <NoData isConnectedToSocket={!!socket.socket.socket} />
                )}
            </ViewerTabSection>

            <Menu id={'sampler-cm'} theme="dark">
                <Item onClick={handleFlame}>View as Flame Graph</Item>
                <Item onClick={handleHighlight}>Toggle bookmark</Item>
                <Item onClick={handleHighlightClear}>Clear all bookmarks</Item>
            </Menu>
            <Menu id={'flame-cm'} theme="dark">
                <Item
                    onClick={handleViewInTree}
                    disabled={({ props }) => !callTreePath(props.node)}
                >
                    View in Call Tree
                </Item>
            </Menu>
        </div>
    );
}

/**
 * The ids from the thread down to `node` in the "all" call tree, or undefined
 * if the node isn't from it (e.g. graphed from the flat or sources view).
 */
function callTreePath(node: VirtualNode): number[] | undefined {
    const path: number[] = [];
    let n = node;
    while (true) {
        if (!(n instanceof BasicVirtualNode)) {
            return undefined;
        }
        path.unshift(n.getId() as number);
        const parent = n.getParents()[0];
        if (!parent) {
            break;
        }
        n = parent;
    }
    return n.getDetails().type === 'thread' ? path : undefined;
}
