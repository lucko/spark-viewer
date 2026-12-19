import { faUndo } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { TimeSelector } from '../../hooks/useTimeSelector';
import { MappingsResolver } from '../../mappings/resolver';
import VirtualNode from '../../node/VirtualNode';

export interface FlameControlsProps {
    threads: VirtualNode[];
    selectedThread?: VirtualNode;
    setSelectedThread: (id: string) => void;
    customRoot?: VirtualNode;
    resetRoot: () => void;
    mappings: MappingsResolver;
    timeSelector: TimeSelector;
}

/**
 * Toolbar contents shown in flame graph mode: a thread picker and, when the
 * flame graph was opened from a specific frame, what it is rooted at.
 */
export default function FlameControls({
    threads,
    selectedThread,
    setSelectedThread,
    customRoot,
    resetRoot,
    mappings,
    timeSelector,
}: FlameControlsProps) {
    const total = threads.reduce((acc, t) => acc + timeSelector.getTime(t), 0);

    return (
        <div className="textbox flame-controls">
            {customRoot ? (
                <>
                    <span className="flame-controls-label">Showing</span>
                    <span className="flame-controls-root">
                        {describeNode(customRoot, mappings)}
                    </span>
                    <button
                        className="flame-controls-reset"
                        onClick={resetRoot}
                    >
                        <FontAwesomeIcon icon={faUndo} /> whole thread
                    </button>
                </>
            ) : threads.length > 1 ? (
                <>
                    <span className="flame-controls-label">Thread</span>
                    <select
                        value={selectedThread ? threadKey(selectedThread) : ''}
                        onChange={e => setSelectedThread(e.target.value)}
                    >
                        {threads.map((thread, i) => {
                            const id = threadKey(thread);
                            const pct = total
                                ? (timeSelector.getTime(thread) / total) * 100
                                : 0;
                            return (
                                <option key={i} value={id}>
                                    {threadName(thread)} ({pct.toFixed(1)}%)
                                </option>
                            );
                        })}
                    </select>
                </>
            ) : (
                <>
                    <span className="flame-controls-label">Thread</span>
                    <span className="flame-controls-root">
                        {selectedThread ? threadName(selectedThread) : ''}
                    </span>
                </>
            )}
        </div>
    );
}

/**
 * Identifies a thread across live data updates. Node ids are reassigned for
 * every payload, so (like the call tree) threads are identified by name.
 */
export function threadKey(node: VirtualNode): string {
    return threadName(node);
}

export function threadName(node: VirtualNode): string {
    const details = node.getDetails();
    return details.type === 'thread' ? details.name : '';
}

function describeNode(node: VirtualNode, mappings: MappingsResolver): string {
    const details = node.getDetails();
    if (details.type === 'thread') {
        return details.name;
    }
    const resolved = mappings.resolve(details);
    if (resolved.type === 'native') {
        return details.methodName + ' (native)';
    }
    return `${resolved.className}.${resolved.methodName}()`;
}
