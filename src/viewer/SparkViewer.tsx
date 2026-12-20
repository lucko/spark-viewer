import dynamic from 'next/dynamic';
import { useRouter } from 'next/router';
import {
    Suspense,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useState,
} from 'react';
import SparkLayout from '../components/SparkLayout';
import { SelectedFileContext } from '../pages/_app';
import { ViewerToolbarMessage } from './common/components/ViewerToolbar';
import { ExportCallback } from './common/logic/export';
import {
    fetchFromBytebin,
    fetchFromFile,
    FetchResult,
} from './common/logic/fetch';
import { parse } from './common/logic/parse';
import {
    FAILED_DATA,
    LOADED_HEALTH_DATA,
    LOADED_HEAP_DATA,
    LOADED_PROFILE_DATA,
    LOADING_DATA,
    Status,
} from './common/logic/status';
import Health from './health/Health';
import HealthData from './health/HealthData';
import HeapData from './heap/HeapData';
import { SparkMetadata } from './proto/guards';
import {
    HealthMetadata,
    HeapMetadata,
    SamplerMetadata,
} from './proto/spark_pb';
import SamplerData from './sampler/SamplerData';

const Heap = dynamic(() => import('./heap/Heap'));
const Sampler = dynamic(() => import('./sampler/components/Sampler'));

export default function SparkViewer() {
    const router = useRouter();

    const code = useMemo(() => {
        return router.query['code'] as string;
    }, [router]);

    const { selectedFile } = useContext(SelectedFileContext);
    const [status, setStatus] = useState<Status>(LOADING_DATA);
    const [data, setData] = useState<SamplerData | HeapData | HealthData>();
    const [metadata, setMetadata] = useState<SparkMetadata>();
    const [exportCallback, setExportCallback] = useState<ExportCallback>();

    const fetchUpdatedData = useCallback(
        async (payloadId: string) => {
            const { type, buf, exportCallback } = await fetchFromBytebin(
                payloadId,
                null,
                false
            );
            setExportCallback(() => exportCallback);
            const [data] = parse(type, buf);
            setData(data);
            setMetadata(data.metadata);
        },
        [setExportCallback, setData]
    );

    // On page load, if status is set to LOADING_DATA, make
    // a request to bytebin to load the payload
    useEffect(() => {
        if (!code || status !== LOADING_DATA) {
            return;
        }

        (async () => {
            try {
                let result: FetchResult;
                if (code !== '_') {
                    result = await fetchFromBytebin(code, router, false);
                } else {
                    result = await fetchFromFile(selectedFile);
                }

                if (result.exportCallback) {
                    setExportCallback(() => result.exportCallback);
                }

                const [data, status] = parse(result.type, result.buf);
                setData(data);
                setMetadata(data.metadata);
                setStatus(status);
            } catch (e) {
                console.log(e);
                setStatus(FAILED_DATA);
            }
        })();
    }, [status, setStatus, code, selectedFile, router]);

    // the viewer toolbar (logo, title & theme toggle) replaces the site header
    return <SparkLayout header={null}>{renderStatus()}</SparkLayout>;

    function renderStatus() {
        const loadingToolbar = (
            <ViewerToolbarMessage>Loading...</ViewerToolbarMessage>
        );

        switch (status) {
            case LOADING_DATA:
                return (
                    <ViewerToolbarMessage>
                        {code === '_' ? 'Loading file...' : 'Downloading...'}
                    </ViewerToolbarMessage>
                );
            case FAILED_DATA:
                return (
                    <ViewerToolbarMessage className="loading-error">
                        Unable to load the data. Perhaps it expired? Are you
                        using a recent version?
                    </ViewerToolbarMessage>
                );
            case LOADED_PROFILE_DATA:
                return (
                    <Suspense fallback={loadingToolbar}>
                        <Sampler
                            data={data as SamplerData}
                            fetchUpdatedData={fetchUpdatedData}
                            metadata={metadata as SamplerMetadata}
                            setMetadata={setMetadata}
                            exportCallback={exportCallback!}
                        />
                    </Suspense>
                );
            case LOADED_HEAP_DATA:
                return (
                    <Suspense fallback={loadingToolbar}>
                        <Heap
                            data={data as HeapData}
                            metadata={metadata as HeapMetadata}
                            exportCallback={exportCallback!}
                        />
                    </Suspense>
                );
            case LOADED_HEALTH_DATA:
                return (
                    <Suspense fallback={loadingToolbar}>
                        <Health
                            data={data as HealthData}
                            metadata={metadata as HealthMetadata}
                            setMetadata={setMetadata}
                            exportCallback={exportCallback!}
                        />
                    </Suspense>
                );
            default:
                return (
                    <ViewerToolbarMessage>
                        Unknown state - this is a bug.
                    </ViewerToolbarMessage>
                );
        }
    }
}
