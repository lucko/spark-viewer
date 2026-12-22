import { useMemo, useState } from 'react';
import { threadKey } from '../components/flamegraph/FlameControls';
import BasicVirtualNode from '../node/BasicVirtualNode';
import SourceFlameVirtualNode from '../node/SourceFlameVirtualNode';
import SourceThreadVirtualNode from '../node/SourceThreadVirtualNode';
import VirtualNode from '../node/VirtualNode';
import SamplerData from '../SamplerData';

export interface FlameGraphHook {
    /** What's being graphed. Undefined if there are no threads. */
    flameData?: VirtualNode;
    /** The thread that percentages are relative to. */
    thread?: VirtualNode;
    threads: VirtualNode[];
    selectedThread?: VirtualNode;
    selectThread: (key: string) => void;
    /** The root, if it's not just the selected thread. */
    customRoot?: VirtualNode;
    resetRoot: () => void;
    /** Graphs a frame of the call tree, from the given thread. */
    showNode: (node: VirtualNode, thread: VirtualNode) => void;
}

interface FlameRoot {
    node: VirtualNode;
    thread: VirtualNode;
}

export default function useFlameGraph(data: SamplerData): FlameGraphHook {
    // the frame the flame graph is rooted at, if opened via "View as Flame
    // Graph", and the thread it was opened from. This is a snapshot: it isn't
    // updated by live data.
    const [root, setRoot] = useState<FlameRoot>();
    const [selectedKey, setSelectedKey] = useState<string>();

    // in the same (alphabetical) order as the call tree
    const threads = useMemo(
        () => data.threads.map(thread => new BasicVirtualNode(data, thread)),
        [data]
    );
    const selectedThread =
        threads.find(t => threadKey(t) === selectedKey) ?? threads[0];
    const flameData = root?.node ?? selectedThread;

    function selectThread(key: string) {
        setSelectedKey(key);
        setRoot(undefined);
    }

    function showNode(node: VirtualNode, thread: VirtualNode) {
        // a whole thread from the "all" view: just select that thread
        if (
            node instanceof BasicVirtualNode &&
            node.getDetails().type === 'thread'
        ) {
            selectThread(threadKey(node));
            return;
        }

        // select the frame's thread too, so "whole thread" goes back to it
        setSelectedKey(threadKey(thread));
        setRoot({
            // a thread from the "sources" view only contains the source's
            // stacks, so scale the graph to them
            node:
                node instanceof SourceThreadVirtualNode
                    ? new SourceFlameVirtualNode(node)
                    : node,
            thread,
        });
    }

    return {
        flameData,
        thread: root?.thread ?? flameData,
        threads,
        selectedThread,
        selectThread,
        customRoot: root?.node,
        resetRoot: () => setRoot(undefined),
        showNode,
    };
}
