// @ts-ignore
import { FlameGraph } from '@lucko/react-flame-graph';
import { useMemo, useRef, useState } from 'react';
import useContainerWidth from '../../../common/hooks/useContainerWidth';
import { formatBytesShort, formatTime } from '../../../common/util/format';
import {
    SamplerMetadata,
    SamplerMetadata_SamplerMode,
} from '../../../proto/spark_pb';
import { TimeSelector } from '../../hooks/useTimeSelector';
import { MappingsResolver } from '../../mappings/resolver';
import VirtualNode from '../../node/VirtualNode';

export interface FlameProps {
    flameData: VirtualNode;
    mappings: MappingsResolver;
    metadata: SamplerMetadata;
    timeSelector: TimeSelector;
}

export default function Flame({
    flameData,
    mappings,
    metadata,
    timeSelector,
}: FlameProps) {
    const getTimeFunction = timeSelector.getTime;
    const containerRef = useRef<HTMLDivElement>(null);
    const width = useContainerWidth(containerRef);

    const isAlloc =
        metadata.samplerMode === SamplerMetadata_SamplerMode.ALLOCATION;

    const data = useMemo(
        () => toFlameNode(flameData, mappings, getTimeFunction, isAlloc),
        [flameData, mappings, getTimeFunction, isAlloc]
    );

    // the frame the user has zoomed into (by clicking it), if any; it's
    // remembered with the tree it belongs to, so new data starts unzoomed
    const [zoom, setZoom] = useState<{ data: FlameNode; node: FocusedNode }>();
    const focus = zoom?.data === data ? zoom.node : undefined;

    // only count rows the library actually draws: frames narrower than 1px
    // are skipped, and when zoomed only the focused subtree is shown
    const rows = useMemo(() => {
        if (width == null) return 0;
        const root = focus?.source ?? data;
        return (
            (focus?.depth ?? 0) +
            visibleDepth(root, root.value, data.value, width)
        );
    }, [data, focus, width]);
    const fullHeight = Math.max(rows, 1) * ROW_HEIGHT;
    const graphHeight = Math.min(fullHeight, MAX_HEIGHT);

    return (
        <div
            // below the cap everything drawn fits, so the library's scroll
            // container (which still counts the empty rows) shouldn't scroll
            className={'flame' + (fullHeight > MAX_HEIGHT ? ' capped' : '')}
            style={{ height: `${graphHeight + PADDING * 2}px` }}
            ref={containerRef}
        >
            {width != null && (
                <FlameGraph
                    // remount on new data so the library's zoom state resets
                    key={keyOf(data)}
                    data={data}
                    height={graphHeight}
                    width={width}
                    onChange={(node: FocusedNode) =>
                        setZoom(
                            node.source === data ? undefined : { data, node }
                        )
                    }
                />
            )}
        </div>
    );
}

// keep in sync with the library (rowHeight) and the .flame padding
const ROW_HEIGHT = 20;
const PADDING = 20;
const MAX_HEIGHT = 5000;

/** The library's chart node passed to onChange. */
interface FocusedNode {
    depth: number;
    source: FlameNode;
}

/**
 * Number of rows drawn for `node` and its descendants when `focusValue` spans
 * `width` pixels: the library skips frames narrower than 1px. The width is
 * computed exactly as the library does (fractions of the root value), so
 * rounding can't make the two disagree.
 */
function visibleDepth(
    node: FlameNode,
    focusValue: number,
    rootValue: number,
    width: number
): number {
    if (focusValue <= 0 || rootValue <= 0) return 0;
    const pixels = (node.value / rootValue / (focusValue / rootValue)) * width;
    if (pixels < 1) return 0;
    let deepest = 0;
    for (const child of node.children) {
        // children are sorted largest first, so stop at the first hidden one
        const d = visibleDepth(child, focusValue, rootValue, width);
        if (d === 0) break;
        deepest = Math.max(deepest, d);
    }
    return 1 + deepest;
}

// a stable key per data tree, used to remount the graph when the data changes
const dataKeys = new WeakMap<FlameNode, number>();
let nextDataKey = 0;
function keyOf(data: FlameNode) {
    let key = dataKeys.get(data);
    if (key === undefined) {
        key = nextDataKey++;
        dataKeys.set(data, key);
    }
    return key;
}

interface FlameNode {
    name: string;
    tooltip?: string;
    value: number;
    children: FlameNode[];
}

function toFlameNode(
    node: VirtualNode,
    mappings: MappingsResolver,
    getTimeFunction: TimeSelector['getTime'],
    isAlloc: boolean
): FlameNode {
    let name;
    let tooltip;

    const details = node.getDetails();

    if (details.type === 'thread') {
        name = details.name;
    } else if (details.type === 'stackTrace') {
        let resolved = mappings.resolve(details);

        if (resolved.type === 'native') {
            name = details.methodName + ' (native)';
        } else {
            let { className, methodName, packageName } = resolved;

            const nms = /^net\.minecraft\.server(?:\.v[0-9R_]+)?\.(.*)$/;
            packageName = simplifyPackageName(packageName, 'nms.', nms);

            const nm = /^net\.minecraft(?:\.v[0-9R_]+)?\.(.*)$/;
            packageName = simplifyPackageName(packageName, 'nm.', nm);

            const obc = /^org\.bukkit\.craftbukkit(?:\.v[0-9R_]+)?\.(.*)$/;
            packageName = simplifyPackageName(packageName, 'obc.', obc);

            name = `${packageName || ''}${className}.${methodName}()`;
            const formattedValue = isAlloc
                ? formatBytesShort(node.getTime())
                : `${formatTime(node.getTime())}ms`;

            tooltip = `${details.className}.${details.methodName}() - ${formattedValue}`;
        }
    } else {
        throw new Error('unknown type: ' + (details as any).type);
    }

    const value = getTimeFunction(node);
    const children = [];

    const sortedChildren = node
        .getChildren()
        .sort((a, b) => getTimeFunction(b) - getTimeFunction(a));

    for (const child of sortedChildren) {
        const childData = toFlameNode(
            child,
            mappings,
            getTimeFunction,
            isAlloc
        );
        children.push(childData);
    }

    return { name, tooltip, value, children };
}

function simplifyPackageName(
    packageName: string | undefined,
    prefix: string,
    regex: RegExp
) {
    if (!packageName) {
        return packageName;
    }

    let match = packageName.match(regex);
    if (match && match.length === 2) {
        packageName = prefix + match[1];
    }
    return packageName;
}
