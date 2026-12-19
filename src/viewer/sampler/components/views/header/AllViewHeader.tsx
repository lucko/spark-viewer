import { HeaderProps } from './types';

export default function AllViewHeader({ children }: HeaderProps) {
    return (
        <div className="header view-header">
            <p className="view-description">
                This is the default profiler view. It shows the entire profile
                as an expandable tree.
            </p>
            <div className="view-options">{children}</div>
        </div>
    );
}
