import {
    createContext,
    MouseEvent,
    ReactNode,
    useCallback,
    useContext,
    useMemo,
    useRef,
    useState,
} from 'react';
import { Tooltip } from 'react-tooltip';
import { List, RowComponentProps } from 'react-window';
import useContainerWidth from '../../../common/hooks/useContainerWidth';
import useFlameHover from '../../hooks/useFlameHover';
import VirtualNode from '../../node/VirtualNode';

export interface FlameNode {
    id: string; // unique, and stable across live data updates
    name: string;
    value: number;
    children: FlameNode[]; // sorted largest first
    node: VirtualNode;
}

export interface FlameGraphProps {
    data: FlameNode;
    onContextMenu?: (event: MouseEvent, node: VirtualNode) => void;
    renderTooltip: (node: VirtualNode, parent: VirtualNode | null) => ReactNode;
}

export default function FlameGraph({
    data,
    onContextMenu,
    renderTooltip,
}: FlameGraphProps) {
    const { hover, onHover, onLeave } = useFlameHover();
    const containerRef = useRef<HTMLDivElement>(null);
    const width = useContainerWidth(containerRef);

    const chart = useMemo(() => buildFlameChart(data), [data]);

    // The zoomed frame, as ids from the root. Kept when live data comes in:
    // re-focused on the same frame, or the nearest ancestor that still exists.
    const [focusPath, setFocusPath] = useState<string[]>([]);
    const focus = findFocus(chart, focusPath);
    const onFocus = useCallback((frame: Frame) => {
        const path = [];
        for (let f: Frame | undefined = frame; f; f = f.parent) {
            path.unshift(f.id);
        }
        setFocusPath(path);
    }, []);

    const hovered = hover && chart.frames.get(hover.id);

    const state = useMemo(
        () =>
            width
                ? {
                      chart,
                      focus,
                      width,
                      onFocus,
                      onContextMenu,
                      onHover,
                      onLeave,
                  }
                : undefined,
        [chart, focus, width, onFocus, onContextMenu, onHover, onLeave]
    );

    // only count rows that are actually drawn (frames narrower than 1px are
    // skipped, and only the focused subtree is shown when zoomed)
    const rows = width
        ? focus.depth + visibleDepth(focus, focus.width, width)
        : 0;
    const fullHeight = Math.max(rows, 1) * ROW_HEIGHT;
    const height = Math.min(fullHeight, MAX_HEIGHT);

    return (
        <div ref={containerRef} style={{ height }}>
            {state && (
                <FlameGraphContext.Provider value={state}>
                    <List
                        rowComponent={Row}
                        rowCount={chart.levels.length}
                        rowHeight={ROW_HEIGHT}
                        rowProps={NO_ROW_PROPS}
                        style={{
                            height,
                            overflowX: 'clip',
                            // the list counts every row, even undrawn ones,
                            // so only scroll when the height is capped
                            overflowY:
                                fullHeight > MAX_HEIGHT ? 'auto' : 'hidden',
                        }}
                    />
                </FlameGraphContext.Provider>
            )}
            <Tooltip
                className="flame-tooltip"
                isOpen={!!hovered}
                position={hover?.position}
                place={hover?.place}
                offset={4}
                imperativeModeOnly
                noArrow
                opacity={1}
            >
                {hovered &&
                    renderTooltip(hovered.node, hovered.parent?.node ?? null)}
            </Tooltip>
        </div>
    );
}

interface Frame extends Omit<FlameNode, 'value' | 'children'> {
    depth: number;
    left: number; // offset from the root's left edge, as a fraction of the root
    width: number; // as a fraction of the root
    background: string;
    parent?: Frame;
    children: Frame[];
}

interface FlameChart {
    root: Frame;
    frames: Map<string, Frame>;
    levels: Frame[][]; // frames at each depth
}

interface FlameGraphState {
    chart: FlameChart;
    focus: Frame;
    width: number;
    onFocus: (frame: Frame) => void;
    onContextMenu?: FlameGraphProps['onContextMenu'];
    onHover: (event: MouseEvent, id: string) => void;
    onLeave: () => void;
}

/**
 * The rows get the chart through context rather than props: in development,
 * React logs a diff of every changed prop to the performance timeline, which
 * for the whole chart is slow and keeps a lot of memory.
 */
const FlameGraphContext = createContext<FlameGraphState | null>(null);

const ROW_HEIGHT = 20;
const MAX_HEIGHT = 5000;
const MIN_FRAME_WIDTH = 1;
const MIN_LABEL_WIDTH = 12;
const DIMMED = 'brightness(115%) grayscale(50%)';
const NO_ROW_PROPS = {};

function Row({ index, style, ariaAttributes }: RowComponentProps) {
    const { chart, focus, width, onFocus, onContextMenu, onHover, onLeave } =
        useContext(FlameGraphContext)!;
    const scale = focus.width > 0 ? width / focus.width : 0;
    const focusLeft = focus.left * scale;

    return (
        <div style={style} {...ariaAttributes}>
            {chart.levels[index].map(frame => {
                const left = frame.left * scale - focusLeft;
                // only the part within the graph counts: siblings of the
                // focused frame's ancestors end up (almost) entirely outside
                const x = Math.max(left, 0);
                const visible = Math.min(left + frame.width * scale, width) - x;

                // skip frames with too little on screen to see
                if (visible < MIN_FRAME_WIDTH) {
                    return null;
                }
                const w = visible - 1; // leave a gap between frames

                return (
                    <div
                        key={frame.id}
                        className="flame-frame"
                        onMouseMove={e => onHover(e, frame.id)}
                        onMouseLeave={onLeave}
                        onClick={() => {
                            onLeave();
                            onFocus(frame);
                        }}
                        onContextMenu={e => {
                            onLeave();
                            onContextMenu?.(e, frame.node);
                        }}
                        style={{
                            backgroundColor: frame.background,
                            width: w,
                            height: ROW_HEIGHT - 1,
                            transform: `translateX(${x}px)`,
                            filter: index < focus.depth ? DIMMED : undefined,
                        }}
                    >
                        {'\u00a0'}
                        {w >= MIN_LABEL_WIDTH ? frame.name : ''}
                    </div>
                );
            })}
        </div>
    );
}

function buildFlameChart(data: FlameNode): FlameChart {
    const frames = new Map<string, Frame>();
    const levels: Frame[][] = [];
    const total = data.value;

    const visit = (
        node: FlameNode,
        parent: Frame | undefined,
        depth: number,
        left: number,
        scale: number
    ) => {
        const { value, children, ...label } = node;
        const width = total > 0 ? (value / total) * scale : 0;
        const frame: Frame = {
            ...label,
            depth,
            left,
            width,
            background: frameBackground(width),
            parent,
            children: [],
        };

        frames.set(frame.id, frame);
        if (!levels[depth]) {
            levels[depth] = [];
        }
        levels[depth].push(frame);

        // in some profiles the children add up to more than their parent:
        // shrink them to fit, so they don't spill over other frames
        const childTotal = children.reduce((acc, c) => acc + c.value, 0);
        const childScale =
            childTotal > value ? scale * (value / childTotal) : scale;

        let childLeft = left;
        for (const child of children) {
            const childFrame = visit(
                child,
                frame,
                depth + 1,
                childLeft,
                childScale
            );
            frame.children.push(childFrame);
            childLeft += childFrame.width;
        }
        return frame;
    };

    return { root: visit(data, undefined, 0, 0, 1), frames, levels };
}

/** The deepest frame on the focus path that still exists. */
function findFocus(chart: FlameChart, path: string[]): Frame {
    for (let i = path.length - 1; i >= 0; i--) {
        const frame = chart.frames.get(path[i]);
        if (frame) {
            return frame;
        }
    }
    return chart.root;
}

/**
 * Number of rows drawn for `frame` and its descendants when a frame of
 * `focusWidth` spans `width` pixels.
 */
function visibleDepth(frame: Frame, focusWidth: number, width: number): number {
    if (focusWidth <= 0 || (frame.width / focusWidth) * width < 1) {
        return 0;
    }

    let deepest = 0;
    for (const child of frame.children) {
        // children are sorted largest first, so stop at the first hidden one
        const d = visibleDepth(child, focusWidth, width);
        if (d === 0) {
            break;
        }
        deepest = Math.max(deepest, d);
    }
    return 1 + deepest;
}

/**
 * Background colour for a frame of the given width (fraction of the root):
 * from teal for the narrowest, to the theme's yellow for the widest.
 */
function frameBackground(width: number) {
    const pct = Math.round(width * 100);
    return `color-mix(in oklab, var(--accent-yellow) ${pct}%, #37afa9)`;
}
