import { Item, ItemParams, Menu } from 'react-contexify';
import { Highlight } from '../hooks/useHighlight';
import BasicVirtualNode from '../node/BasicVirtualNode';
import VirtualNode from '../node/VirtualNode';
import 'react-contexify/dist/ReactContexify.css';

export interface SamplerContextMenusProps {
    highlighted: Highlight;
    viewAsFlame: (node: VirtualNode, thread: VirtualNode) => void;
    viewInTree: (path: number[]) => void;
}

export default function SamplerContextMenus({
    highlighted,
    viewAsFlame,
    viewInTree,
}: SamplerContextMenusProps) {
    function handleFlame({
        props,
    }: ItemParams<{ node: VirtualNode; thread: VirtualNode }>) {
        if (props) viewAsFlame(props.node, props.thread);
    }

    function handleHighlight({ props }: ItemParams<{ node: VirtualNode }>) {
        if (props) highlighted.toggle(props.node);
    }

    function handleViewInTree({ props }: ItemParams<{ node: VirtualNode }>) {
        const path = props && callTreePath(props.node);
        if (path) viewInTree(path);
    }

    return (
        <>
            <Menu id={'sampler-cm'} theme="dark">
                <Item onClick={handleFlame}>View as Flame Graph</Item>
                <Item onClick={handleHighlight}>Toggle bookmark</Item>
                <Item onClick={() => highlighted.clear()}>
                    Clear all bookmarks
                </Item>
            </Menu>
            <Menu id={'flame-cm'} theme="dark">
                <Item
                    onClick={handleViewInTree}
                    disabled={({ props }) => !callTreePath(props.node)}
                >
                    View in Call Tree
                </Item>
            </Menu>
        </>
    );
}

/**
 * The ids from the thread down to `node` in the "all" call tree, or undefined
 * if the node isn't from it (e.g. graphed from the flat or sources view).
 */
function callTreePath(node: VirtualNode): number[] | undefined {
    const path: number[] = [];
    let n = node;
    while (true) {
        if (!(n instanceof BasicVirtualNode)) {
            return undefined;
        }
        path.unshift(n.getId() as number);
        const parent = n.getParents()[0];
        if (!parent) {
            break;
        }
        n = parent;
    }
    return n.getDetails().type === 'thread' ? path : undefined;
}
