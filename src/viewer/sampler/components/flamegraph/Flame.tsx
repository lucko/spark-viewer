import { MouseEvent, useCallback, useMemo } from 'react';
import { useContextMenu } from 'react-contexify';
import { SamplerMetadata } from '../../../proto/spark_pb';
import { InfoPointsHook } from '../../hooks/useInfoPoints';
import { TimeSelector } from '../../hooks/useTimeSelector';
import { MappingsResolver } from '../../mappings/resolver';
import VirtualNode from '../../node/VirtualNode';
import FlameGraph, { FlameNode } from './FlameGraph';
import FlameTooltip from './FlameTooltip';

export interface FlameProps {
    flameData: VirtualNode;
    thread: VirtualNode;
    mappings: MappingsResolver;
    metadata: SamplerMetadata;
    timeSelector: TimeSelector;
    showPackageNames: boolean;
    infoPoints: InfoPointsHook;
}

export default function Flame({
    flameData,
    thread,
    mappings,
    metadata,
    timeSelector,
    showPackageNames,
    infoPoints,
}: FlameProps) {
    const getTimeFunction = timeSelector.getTime;

    const data = useMemo(
        () =>
            toFlameNode(
                flameData,
                'root:' + frameKey(flameData),
                mappings,
                getTimeFunction,
                showPackageNames
            ),
        [flameData, mappings, getTimeFunction, showPackageNames]
    );

    const threadTime = getTimeFunction(thread);

    const { show } = useContextMenu({ id: 'flame-cm' });
    const onContextMenu = useCallback(
        (event: MouseEvent, node: VirtualNode) => {
            event.preventDefault();
            show({ event, props: { node } });
        },
        [show]
    );

    return (
        <div className="flame">
            <FlameGraph
                data={data}
                onContextMenu={onContextMenu}
                renderTooltip={(node, parent) => (
                    <FlameTooltip
                        node={node}
                        parent={parent ?? node.getParents()[0] ?? null}
                        threadTime={threadTime}
                        mappings={mappings}
                        infoPoints={infoPoints}
                        getTime={getTimeFunction}
                        samplerMode={metadata.samplerMode}
                    />
                )}
            />
        </div>
    );
}

function toFlameNode(
    node: VirtualNode,
    id: string,
    mappings: MappingsResolver,
    getTimeFunction: TimeSelector['getTime'],
    showPackageNames: boolean
): FlameNode {
    const sortedChildren = node
        .getChildren()
        .sort((a, b) => getTimeFunction(b) - getTimeFunction(a));

    // ids are the path of frame keys from the root, so a frame keeps its id
    // (and the graph its zoom) when live data comes in
    const usedIds = new Set<string>();
    const children = sortedChildren.map(child => {
        let childId = id + '\n' + frameKey(child);
        // identical siblings are rare, but ids must be unique
        for (let i = 2; usedIds.has(childId); i++) {
            childId = id + '\n' + frameKey(child) + '#' + i;
        }
        usedIds.add(childId);
        return toFlameNode(
            child,
            childId,
            mappings,
            getTimeFunction,
            showPackageNames
        );
    });

    return {
        id,
        name: frameName(node, mappings, showPackageNames),
        value: getTimeFunction(node),
        children,
        node,
    };
}

function frameName(
    node: VirtualNode,
    mappings: MappingsResolver,
    showPackageNames: boolean
): string {
    const details = node.getDetails();

    if (details.type === 'thread') {
        return details.name;
    }
    if (details.type !== 'stackTrace') {
        throw new Error('unknown type: ' + (details as any).type);
    }

    const resolved = mappings.resolve(details);
    if (resolved.type === 'native') {
        return details.methodName + ' (native)';
    }

    let { className, methodName, packageName } = resolved;

    if (!showPackageNames) {
        packageName = undefined;
    }

    const nms = /^net\.minecraft\.server(?:\.v[0-9R_]+)?\.(.*)$/;
    packageName = simplifyPackageName(packageName, 'nms.', nms);

    const nm = /^net\.minecraft(?:\.v[0-9R_]+)?\.(.*)$/;
    packageName = simplifyPackageName(packageName, 'nm.', nm);

    const obc = /^org\.bukkit\.craftbukkit(?:\.v[0-9R_]+)?\.(.*)$/;
    packageName = simplifyPackageName(packageName, 'obc.', obc);

    return `${packageName || ''}${className}.${methodName}()`;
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
