import classNames from 'classnames';
import { Dispatch, ReactNode, SetStateAction } from 'react';
import styles from '../../../../style/controls.module.scss';
import { SamplerMetadata } from '../../../proto/spark_pb';
import { SearchQuery } from '../../hooks/useSearchQuery';
import { View } from '../views/types';
import DisplayModeToggle, { DisplayMode } from './DisplayModeToggle';
import SearchBar from './SearchBar';
import SettingsButton from './SettingsButton';
import ToggleViewButton from './ToggleViewButton';

export interface ProfilerToolbarProps {
    metadata: SamplerMetadata;
    displayMode: DisplayMode;
    setDisplayMode: (mode: DisplayMode) => void;
    view: View;
    setView: Dispatch<SetStateAction<View>>;
    sourcesViewSupported: boolean;
    searchQuery: SearchQuery;
    flameControls: ReactNode;
    showSettings: boolean;
    setShowSettings: Dispatch<SetStateAction<boolean>>;
}

/**
 * Toolbar shown directly above the call tree / flame graph. Sticks below the
 * top bar while scrolling.
 */
export default function ProfilerToolbar({
    metadata,
    displayMode,
    setDisplayMode,
    view,
    setView,
    sourcesViewSupported,
    searchQuery,
    flameControls,
    showSettings,
    setShowSettings,
}: ProfilerToolbarProps) {
    return (
        <div className={classNames(styles.controls, styles.profilerToolbar)}>
            <div className="controls-row">
                <DisplayModeToggle
                    displayMode={displayMode}
                    setDisplayMode={setDisplayMode}
                />
                {displayMode === 'tree' ? (
                    <>
                        <ToggleViewButton
                            metadata={metadata}
                            view={view}
                            setView={setView}
                            sourcesViewSupported={sourcesViewSupported}
                        />
                        <SearchBar searchQuery={searchQuery} />
                    </>
                ) : (
                    flameControls
                )}
                <SettingsButton
                    showSettings={showSettings}
                    setShowSettings={setShowSettings}
                />
            </div>
        </div>
    );
}
