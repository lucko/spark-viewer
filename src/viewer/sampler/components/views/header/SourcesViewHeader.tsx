import { useContext } from 'react';
import { sourceNoun } from '../../../../common/util/metadata';
import { MetadataContext } from '../../tree/SamplerTreeContext';
import { HeaderProps } from './types';

export default function SourcesViewHeader({ children }: HeaderProps) {
    const metadata = useContext(MetadataContext)!;
    const noun = sourceNoun(metadata.platform?.name);

    return (
        <div className="header view-header">
            <p className="view-description">
                This view shows a filtered representation of the profile broken
                down by {noun.singular}.
            </p>
            <div className="view-options">{children}</div>
        </div>
    );
}
