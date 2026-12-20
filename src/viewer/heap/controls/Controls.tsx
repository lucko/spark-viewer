import { RefObject, useRef } from 'react';
import styles from '../../../style/controls.module.scss';
import StickyLogo from '../../common/components/StickyLogo';
import ViewerTabs, { ViewerTab } from '../../common/components/ViewerTabs';
import ExportButton from '../../common/components/controls/ExportButton';
import useIsStuck from '../../common/hooks/useIsStuck';
import { ViewerSections } from '../../common/hooks/useViewerSections';
import { ExportCallback } from '../../common/logic/export';
import { HeapMetadata } from '../../proto/spark_pb';
import HeapTitle from '../HeapTitle';

export interface ControlsProps {
    metadata: HeapMetadata;
    tabs: ViewerTab[];
    sections: ViewerSections;
    /** ref to the sticky top bar, used to offset the sticky section headers */
    barRef?: RefObject<HTMLDivElement>;
    exportCallback: ExportCallback;
}

export default function Controls({
    metadata,
    tabs,
    sections,
    barRef,
    exportCallback,
}: ControlsProps) {
    const localRef = useRef<HTMLDivElement>(null);
    const ref = barRef ?? localRef;
    const stuck = useIsStuck(ref);

    return (
        <div className={styles.controls} ref={ref}>
            <div className="controls-row">
                <StickyLogo visible={stuck} />
                <HeapTitle metadata={metadata} />
                <ViewerTabs tabs={tabs} sections={sections} />
                <ExportButton exportCallback={exportCallback} />
            </div>
        </div>
    );
}
