import { NodeDetails } from '../../proto/nodes';
import SourceThreadVirtualNode from './SourceThreadVirtualNode';
import VirtualNode from './VirtualNode';

/**
 * Root of a flame graph showing a single source's stacks within a thread. Its
 * time is that of the source rather than the whole thread, so that the stacks
 * fill the width of the graph.
 */
export default class SourceFlameVirtualNode implements VirtualNode {
    constructor(private readonly thread: SourceThreadVirtualNode) {}

    getId(): number | number[] {
        return this.thread.getId();
    }

    getDetails(): NodeDetails {
        return {
            type: 'thread',
            name: `${this.thread.node.name} (${this.thread.source})`,
        };
    }

    getTime(): number {
        return this.thread.getSourceTime();
    }

    getTimes(): number[] {
        const times = new Array<number>(this.thread.getTimes().length).fill(0);
        for (const child of this.getChildren()) {
            child.getTimes().forEach((time, i) => (times[i] += time));
        }
        return times;
    }

    getChildren(): VirtualNode[] {
        return this.thread.getChildren();
    }

    getParents(): VirtualNode[] {
        return [];
    }

    getSource(): string | undefined {
        return undefined; // already part of the name
    }
}
