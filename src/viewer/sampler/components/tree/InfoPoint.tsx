import { faInfoCircle } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { InfoPointsHook } from '../../hooks/useInfoPoints';
import { MappingsResolver } from '../../mappings/resolver';
import VirtualNode from '../../node/VirtualNode';

export interface InfoPointProps {
    node: VirtualNode;
    mappings: MappingsResolver;
    lookup: InfoPointsHook;
}

export default function InfoPoint({ node, mappings, lookup }: InfoPointProps) {
    const description = resolveInfoPoint(node, mappings, lookup);
    if (!description) {
        return null;
    }

    return (
        <span
            className="infopoint"
            data-tooltip-id="infopoint-tooltip"
            data-tooltip-html={description}
        >
            <FontAwesomeIcon icon={faInfoCircle} />
        </span>
    );
}

export function resolveInfoPoint(
    node: VirtualNode,
    mappings: MappingsResolver,
    lookup: InfoPointsHook
): string | undefined {
    if (!lookup.enabled || !lookup.methods || !lookup.threads) {
        return undefined;
    }

    const details = node.getDetails();
    if (details.type === 'stackTrace') {
        const resolved = mappings.resolve(details);
        if (resolved.type === 'native') {
            return undefined;
        }

        const { className, methodName, packageName } = resolved;
        return lookup.methods.lookup(
            `${packageName}${className}.${methodName}()`
        ).result;
    } else if (details.type === 'thread') {
        return lookup.threads.lookup(details.name).result;
    }
    return undefined;
}
