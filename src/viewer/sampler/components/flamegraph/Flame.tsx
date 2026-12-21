import { MouseEvent, useCallback, useMemo } from 'react';
import { useContextMenu } from 'react-contexify';
import { formatBytesShort, formatTime } from '../../../common/util/format';
import {
    SamplerMetadata,
    SamplerMetadata_SamplerMode,
} from '../../../proto/spark_pb';
import { TimeSelector } from '../../hooks/useTimeSelector';
import { MappingsResolver } from '../../mappings/resolver';
import VirtualNode from '../../node/VirtualNode';
import FlameGraph, { FlameNode } from './FlameGraph';

export interface FlameProps {
    flameData: VirtualNode;
    mappings: MappingsResolver;
    metadata: SamplerMetadata;
    timeSelector: TimeSelector;
    showPackageNames: boolean;
}

export default function Flame({
    flameData,
    mappings,
    metadata,
    timeSelector,
    showPackageNames,
}: FlameProps) {
    const getTimeFunction = timeSelector.getTime;
    const isAlloc =
        metadata.samplerMode === SamplerMetadata_SamplerMode.ALLOCATION;

    const data = useMemo(
        () =>
            toFlameNode(
                flameData,
                'root:' + frameKey(flameData),
                mappings,
                getTimeFunction,
                isAlloc,
                showPackageNames
            ),
        [flameData, mappings, getTimeFunction, isAlloc, showPackageNames]
    );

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
            <FlameGraph data={data} onContextMenu={onContextMenu} />
        </div>
    );
}

function toFlameNode(
    node: VirtualNode,
    id: string,
    mappings: MappingsResolver,
    getTimeFunction: TimeSelector['getTime'],
    isAlloc: boolean,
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
            isAlloc,
            showPackageNames
        );
    });

    return {
        id,
        ...frameLabel(node, mappings, isAlloc, showPackageNames),
        value: getTimeFunction(node),
        children,
        node,
    };
}

function frameLabel(
    node: VirtualNode,
    mappings: MappingsResolver,
    isAlloc: boolean,
    showPackageNames: boolean
): { name: string; tooltip?: string } {
    const details = node.getDetails();

    if (details.type === 'thread') {
        return { name: details.name };
    }
    if (details.type !== 'stackTrace') {
        throw new Error('unknown type: ' + (details as any).type);
    }

    const resolved = mappings.resolve(details);
    if (resolved.type === 'native') {
        return { name: details.methodName + ' (native)' };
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

    const formattedValue = isAlloc
        ? formatBytesShort(node.getTime())
        : `${formatTime(node.getTime())}ms`;

    return {
        name: `${packageName || ''}${className}.${methodName}()`,
        tooltip: `${details.className}.${details.methodName}() - ${formattedValue}`,
    };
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
