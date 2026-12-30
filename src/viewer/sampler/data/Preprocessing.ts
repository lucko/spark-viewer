import { Node, StackTraceNodeWithId } from '../../proto/nodes';
import {
    SamplerDataDictionary,
    StackTraceNode,
    StackTraceNodeV2,
    ThreadNode,
} from '../../proto/spark_pb';

export default class Preprocessing {
    static resolveStackTraceNodes(
        dict: SamplerDataDictionary,
        arr: StackTraceNodeV2[]
    ): StackTraceNode[] {
        for (const node of arr) {
            const resolved = node as any as StackTraceNode;
            resolved.className = dict.classNames[node.classNameId];
            resolved.methodName = dict.methodNames[node.methodNameId];
            if (node.hasMethodDescription) {
                resolved.methodDesc =
                    dict.methodDescriptions[node.methodDescriptionId];
            }
        }
        return arr as any;
    }

    static unflatten(threadNodes: ThreadNode[]) {
        const visit = (nodes: Node[], flatArray: StackTraceNode[]) => {
            for (const node of nodes) {
                const arr: StackTraceNode[] = [];
                for (let id of node.childrenIds) {
                    arr.push(flatArray[id]);
                }
                node.children = arr;

                visit(node.children, flatArray);
            }
        };

        for (const threadNode of threadNodes) {
            if (threadNode.childrenIds.length) {
                visit([threadNode], threadNode.children);
            }
        }
    }

    static calculateTotalTimes(nodes: Node[]) {
        for (const n of nodes) {
            if (!n.times.length) {
                return;
            }
            n.time = n.times.reduce((a, b) => a + b, 0);
        }
    }
}
