import { useState } from 'react';
import useToggle from '../../../common/hooks/useToggle';
import PackageNamesButton from '../views/button/PackageNamesButton';
import Flame, { FlameProps } from './Flame';

export type FlameViewProps = Omit<FlameProps, 'showPackageNames'> & {
    hidden: boolean;
};

export default function FlameView({ hidden, ...flameProps }: FlameViewProps) {
    const [showPackageNames, setShowPackageNames] = useToggle(
        'prefFlamePackageNames',
        false
    );

    // like the call tree, stay mounted (but hidden) once opened, so the zoom
    // survives switching views
    const [opened, setOpened] = useState(false);
    if (!hidden && !opened) {
        setOpened(true);
    }
    if (!opened) {
        return null;
    }

    return (
        <div
            className="flameview"
            style={{ display: hidden ? 'none' : undefined }}
        >
            <div className="header view-header">
                <p className="view-description">
                    This view shows a graphical representation of the profile
                    where the width of each frame corresponds to its time. Click
                    a frame to zoom in, and a parent frame to zoom back out.
                </p>
                <div className="view-options">
                    <PackageNamesButton
                        showPackageNames={showPackageNames}
                        setShowPackageNames={setShowPackageNames}
                    />
                </div>
            </div>
            <Flame {...flameProps} showPackageNames={showPackageNames} />
        </div>
    );
}
