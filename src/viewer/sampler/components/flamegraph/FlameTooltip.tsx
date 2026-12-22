import { humanFriendlyPercentage } from '../../../common/util/format';
import { SamplerMetadata_SamplerMode } from '../../../proto/spark_pb';
import { InfoPointsHook } from '../../hooks/useInfoPoints';
import { TimeSelector } from '../../hooks/useTimeSelector';
import { MappingsResolver } from '../../mappings/resolver';
import VirtualNode from '../../node/VirtualNode';
import { resolveInfoPoint } from '../tree/InfoPoint';
import LineNumber from '../tree/LineNumber';
import Name from '../tree/Name';
import NodeTimeAndSource from '../tree/NodeTimeAndSource';

export interface FlameTooltipProps {
    node: VirtualNode;
    parent: VirtualNode | null;
    threadTime: number;
    mappings: MappingsResolver;
    infoPoints: InfoPointsHook;
    getTime: TimeSelector['getTime'];
    samplerMode: SamplerMetadata_SamplerMode;
}

export default function FlameTooltip({
    node,
    parent,
    threadTime,
    mappings,
    infoPoints,
    getTime,
    samplerMode,
}: FlameTooltipProps) {
    const time = getTime(node);
    const selfTime =
        time - node.getChildren().reduce((acc, n) => acc + getTime(n), 0);
    const infoPoint = resolveInfoPoint(node, mappings, infoPoints);

    return (
        <>
            <div>
                <Name details={node.getDetails()} mappings={mappings} />
                <LineNumber node={node} parent={parent} />
            </div>
            <div>
                <span className="percent">
                    {humanFriendlyPercentage(time / threadTime)}
                </span>
                <NodeTimeAndSource
                    time={time}
                    selfTime={selfTime}
                    threadTime={threadTime}
                    source={node.getSource()}
                    samplerMode={samplerMode}
                />
            </div>
            {infoPoint && (
                <div
                    className="flame-tooltip-info"
                    dangerouslySetInnerHTML={{ __html: infoPoint }}
                />
            )}
        </>
    );
}
