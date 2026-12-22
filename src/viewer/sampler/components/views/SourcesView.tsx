import { Dispatch, SetStateAction, useContext, useState } from 'react';
import TextBox from '../../../../components/TextBox';
import { sourceNoun } from '../../../common/util/metadata';
import SourceThreadVirtualNode from '../../node/SourceThreadVirtualNode';
import SamplerData from '../../SamplerData';
import {
    SourcesViewData,
    SourceViewData,
} from '../../worker/SourceViewGenerator';
import BaseNode from '../tree/BaseNode';
import { LabelModeContext, MetadataContext } from '../tree/SamplerTreeContext';
import LabelModeButton from './button/LabelModeButton';
import MergeModeButton from './button/MergeModeButton';
import SourcesViewHeader from './header/SourcesViewHeader';

export interface SourcesViewProps {
    data: SamplerData;
    viewData?: SourcesViewData;
    setLabelMode: Dispatch<SetStateAction<boolean>>;
}

// The sampler view in which there is a stack displayed for each known source.
export default function SourcesView({
    data,
    viewData,
    setLabelMode,
}: SourcesViewProps) {
    const labelMode = useContext(LabelModeContext);
    const [merged, setMerged] = useState(true);
    const view = merged ? viewData?.sourcesMerged : viewData?.sourcesSeparate;

    return (
        <div className="sourceview">
            <SourcesViewHeader>
                <LabelModeButton
                    labelMode={labelMode}
                    setLabelMode={setLabelMode}
                />
                <MergeModeButton merged={merged} setMerged={setMerged} />
            </SourcesViewHeader>
            <hr />
            {!view ? (
                <TextBox>Loading...</TextBox>
            ) : (
                <>
                    {view.map(viewData => (
                        <SourceSection
                            data={data}
                            viewData={viewData}
                            key={viewData.source}
                        />
                    ))}
                    <OtherSourcesSection
                        alreadyShown={view.map(s => s.source)}
                    />
                </>
            )}
        </div>
    );
}

const formatVersion = (version: string) => {
    return version.startsWith('v') ? version : 'v' + version;
};

interface SourceSectionProps {
    data: SamplerData;
    viewData: SourceViewData;
}

const SourceSection = ({ data, viewData }: SourceSectionProps) => {
    const { source, threads } = viewData;

    const metadata = useContext(MetadataContext)!;
    const sourceInfo = metadata.sources[source.toLowerCase()];

    return (
        <div className="stack">
            <h2>
                {source}{' '}
                {sourceInfo && (
                    <span className="version">
                        ({formatVersion(sourceInfo.version)})
                    </span>
                )}
            </h2>
            {threads.map(thread => (
                <BaseNode
                    parents={[]}
                    node={new SourceThreadVirtualNode(data, thread, source)}
                    key={thread.name}
                />
            ))}
        </div>
    );
};

const OtherSourcesSection = ({ alreadyShown }: { alreadyShown: string[] }) => {
    const metadata = useContext(MetadataContext)!;
    if (!metadata.sources) {
        return null;
    }

    const otherSources = Object.values(metadata.sources)
        .filter(source => !alreadyShown.includes(source.name))
        .filter(p => !p.builtIn);

    if (!otherSources.length) {
        return null;
    }

    const sourceNounPlural = sourceNoun(metadata?.platform?.name).plural;

    return (
        <div className="other-sources">
            <h2>Other</h2>
            <p>
                The following other {sourceNounPlural} are installed, but
                didn&apos;t show up in this profile. Yay!
            </p>
            <ul>
                {otherSources.map(({ name, version }) => (
                    <li key={name}>
                        {name} <span>({formatVersion(version)})</span>
                    </li>
                ))}
            </ul>
        </div>
    );
};
