import { HeaderProps } from './types';

export default function FlatViewHeader({ children }: HeaderProps) {
    return (
        <div className="header view-header">
            <p className="view-description">
                This view shows a flattened representation of the profile, where
                the top 250 method calls are listed.
            </p>
            <div className="view-options">{children}</div>
        </div>
    );
}
