import classNames from 'classnames';
import { ReactNode, RefObject } from 'react';
import ThemeToggle from '../../../components/ThemeToggle';
import styles from '../../../style/controls.module.scss';
import ViewerLogo from './ViewerLogo';

export interface ViewerToolbarProps {
    children: ReactNode;
    /** ref to the sticky top bar, used to offset the sticky section headers */
    barRef?: RefObject<HTMLDivElement>;
}

/**
 * The sticky top bar shown on viewer pages (in place of the site header):
 * logo, then the given content, then the theme toggle.
 */
export default function ViewerToolbar({
    children,
    barRef,
}: ViewerToolbarProps) {
    return (
        <div className={styles.controls} ref={barRef}>
            <div className="controls-row">
                <ViewerLogo />
                {children}
                <ThemeToggle className="button textbox" />
            </div>
        </div>
    );
}

/**
 * The toolbar with a status message in place of the title, shown while the
 * data is loading (or failed to load), so the page doesn't jump once loaded.
 */
export function ViewerToolbarMessage({
    children,
    className,
}: {
    children: ReactNode;
    className?: string;
}) {
    return (
        <ViewerToolbar>
            <div className={classNames('textbox title', className)}>
                {children}
            </div>
        </ViewerToolbar>
    );
}
