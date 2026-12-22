import { RefObject } from 'react';
import ExportButton from '../../common/components/controls/ExportButton';
import ViewerToolbar from '../../common/components/ViewerToolbar';
import { ExportCallback } from '../../common/logic/export';
import { HeapMetadata } from '../../proto/spark_pb';
import HeapTitle from '../HeapTitle';

export interface ControlsProps {
    metadata: HeapMetadata;
    /** ref to the sticky top bar, used to offset the sticky section headers */
    barRef?: RefObject<HTMLDivElement>;
    exportCallback: ExportCallback;
}

export default function Controls({
    metadata,
    barRef,
    exportCallback,
}: ControlsProps) {
    return (
        <ViewerToolbar barRef={barRef}>
            <HeapTitle metadata={metadata} />
            <ExportButton exportCallback={exportCallback} />
        </ViewerToolbar>
    );
}
