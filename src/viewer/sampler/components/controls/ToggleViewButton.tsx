import { Dispatch, SetStateAction } from 'react';
import { sourceNoun } from '../../../common/util/metadata';
import { SamplerMetadata } from '../../../proto/spark_pb';
import { View, VIEW_ALL, VIEW_FLAT, VIEW_SOURCES } from '../views/types';
import SegmentedToggle, { SegmentedOption } from './SegmentedToggle';

export interface ToggleViewButtonProps {
    metadata: SamplerMetadata;
    view: View;
    setView: Dispatch<SetStateAction<View>>;
    sourcesViewSupported: boolean;
}

export default function ToggleViewButton({
    metadata,
    view,
    setView,
    sourcesViewSupported,
}: ToggleViewButtonProps) {
    const options: SegmentedOption<View>[] = [
        { value: VIEW_ALL, label: 'All' },
        { value: VIEW_FLAT, label: 'Flat' },
    ];
    if (sourcesViewSupported) {
        const plural = sourceNoun(metadata?.platform?.name).plural;
        options.push({
            value: VIEW_SOURCES,
            label: plural[0].toUpperCase() + plural.substring(1),
        });
    }

    return (
        <SegmentedToggle
            options={options}
            value={view}
            onChange={setView}
            ariaLabel="View"
        />
    );
}
