import { faFire, faStream } from '@fortawesome/free-solid-svg-icons';
import SegmentedToggle, { SegmentedOption } from './SegmentedToggle';

export type DisplayMode = 'tree' | 'flame';

export interface DisplayModeToggleProps {
    displayMode: DisplayMode;
    setDisplayMode: (mode: DisplayMode) => void;
}

const MODES: SegmentedOption<DisplayMode>[] = [
    { value: 'tree', label: 'Call Tree', icon: faStream },
    { value: 'flame', label: 'Flame Graph', icon: faFire },
];

export default function DisplayModeToggle({
    displayMode,
    setDisplayMode,
}: DisplayModeToggleProps) {
    return (
        <SegmentedToggle
            options={MODES}
            value={displayMode}
            onChange={setDisplayMode}
            ariaLabel="Display mode"
        />
    );
}
