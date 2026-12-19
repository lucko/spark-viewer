// @ts-ignore
import { FlameGraph } from '@lucko/react-flame-graph';
import { useLayoutEffect, useMemo, useRef, useState } from 'react';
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

    const [data, index] = useMemo(() => {
        const data = toFlameNode(
            flameData,
            mappings,
            getTimeFunction,
            isAlloc,
            'root:' + frameKey(flameData)
        );
        return [data, indexNodes(data)];
    }, [flameData, mappings, getTimeFunction, isAlloc]);

    // The frame the user has zoomed into (by id). Like the call tree's
    // expanded state, this is kept when new (live) data comes in: the graph
    // is never remounted, and is re-focused on the same frame in the new
    // data, or the nearest ancestor that still exists.
    const [focusId, setFocusId] = useState<string>();
    const focus = focusId !== undefined ? findFocus(index, focusId) : undefined;

    const graphRef = useRef<FlameGraphHandle>(null);
    const focusRef = useRef(focus);
    focusRef.current = focus;
    useLayoutEffect(() => {
        graphRef.current?.focusNode(focusRef.current?.node.id ?? data.id);
    }, [data]);

    // only count rows the library actually draws (it skips frames narrower
    // than 1px, and only shows the focused subtree when zoomed)
    const rows = useMemo(() => {
        if (!width) return 0;
        const root = focus?.node ?? data;
        return (
            (focus?.depth ?? 0) +
            visibleDepth(root, root.value, data.value, width)
        );
    }, [data, focus, width]);
    const fullHeight = Math.max(rows, 1) * ROW_HEIGHT;
    const graphHeight = Math.min(fullHeight, MAX_HEIGHT);

    return (
        <div
            // the library's list counts every row, even undrawn ones, so only
            // allow it to scroll when the height is capped
            className={'flame' + (fullHeight > MAX_HEIGHT ? ' capped' : '')}
            style={{ height: `${graphHeight + PADDING * 2}px` }}
            ref={containerRef}
        >
            {width != null && (
                <FlameGraph
                    ref={graphRef}
                    data={data}
                    height={graphHeight}
                    width={width}
                    onChange={(_: unknown, uid: string) =>
                        setFocusId(uid === data.id ? undefined : uid)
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

interface FlameGraphHandle {
    focusNode(uid: string): void;
}

interface FlameNode {
    id: string; // stable path id, used by the library as the node's uid
    name: string;
    tooltip?: string;
    value: number;
    children: FlameNode[];
}

type FlameIndex = Map<string, { node: FlameNode; depth: number }>;

function indexNodes(root: FlameNode): FlameIndex {
    const index: FlameIndex = new Map();
    const visit = (node: FlameNode, depth: number) => {
        index.set(node.id, { node, depth });
        node.children.forEach(child => visit(child, depth + 1));
    };
    visit(root, 0);
    return index;
}

const ID_SEPARATOR = '\n';

/** Finds the focused frame, or its nearest ancestor if it no longer exists. */
function findFocus(index: FlameIndex, id: string) {
    while (true) {
        const found = index.get(id);
        if (found) return found.depth === 0 ? undefined : found;
        const end = id.lastIndexOf(ID_SEPARATOR);
        if (end <= 0) return undefined;
        id = id.substring(0, end);
    }
}

/**
 * Number of rows drawn for `node` and its descendants when `focusValue` spans
 * `width` pixels (the library skips frames narrower than 1px).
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

function toFlameNode(
    node: VirtualNode,
    mappings: MappingsResolver,
    getTimeFunction: TimeSelector['getTime'],
    isAlloc: boolean,
    id: string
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

    const usedIds = new Set<string>();
    for (const child of sortedChildren) {
        let childId = id + ID_SEPARATOR + frameKey(child);
        // identical siblings are rare, but ids must be unique
        for (let i = 2; usedIds.has(childId); i++) {
            childId = id + ID_SEPARATOR + frameKey(child) + '#' + i;
        }
        usedIds.add(childId);

        children.push(
            toFlameNode(child, mappings, getTimeFunction, isAlloc, childId)
        );
    }

    return { id, name, tooltip, value, children };
}

/** Identifies a frame among its siblings, independent of the mappings. */
function frameKey(node: VirtualNode): string {
    const details = node.getDetails();
    if (details.type === 'thread') {
        return details.name;
    }
    const { className, methodName, methodDesc, lineNumber, parentLineNumber } =
        details;
    return `${className}.${methodName}${methodDesc ?? ''}:${lineNumber}:${parentLineNumber}`;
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
