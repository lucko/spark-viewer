import { useEffect, useState } from 'react';
import SamplerData from '../SamplerData';
import { FlatViewData } from '../worker/FlatViewGenerator';
import RemoteSamplerWorker from '../worker/RemoteSamplerWorker';
import { SourcesViewData } from '../worker/SourceViewGenerator';

/** A view, along with the data it was generated from. */
export interface GeneratedView<T> {
    data: SamplerData;
    viewData: T;
}

export interface GeneratedViewsHook {
    flat?: GeneratedView<FlatViewData>;
    sources?: GeneratedView<SourcesViewData>;
}

/** Generates the flat & sources views in the background. */
export default function useGeneratedViews(
    data: SamplerData
): GeneratedViewsHook {
    // views reference nodes by id so keep them tied to their data
    // otherwise old ids gets resolved against the new node map
    const [flat, setFlat] = useState<GeneratedView<FlatViewData>>();
    const [sources, setSources] = useState<GeneratedView<SourcesViewData>>();

    useEffect(() => {
        let cancelled = false;
        (async () => {
            const worker = await RemoteSamplerWorker.create(data);

            try {
                const tasks: Promise<void>[] = [];

                if (data.sources.hasSources()) {
                    tasks.push(
                        worker.generateSourcesView().then(viewData => {
                            if (!cancelled) {
                                setSources({ data, viewData });
                            }
                        })
                    );
                }

                tasks.push(
                    worker.generateFlatView().then(viewData => {
                        if (!cancelled) {
                            setFlat({ data, viewData });
                        }
                    })
                );

                await Promise.all(tasks);
            } finally {
                worker.close();
            }
        })();
        return () => {
            cancelled = true;
        };
    }, [data]);

    return { flat, sources };
}
