import { get as lsGet } from 'local-storage';
import { useCallback, useEffect, useState } from 'react';
import { ViewerTabId } from '../components/ViewerTabs';
import useToggle from './useToggle';

export interface ViewerSections {
    isOpen: (id: ViewerTabId) => boolean;
    /** collapses/expands a section in place */
    toggle: (id: ViewerTabId) => void;
    /** closes an open section, or opens a closed one and scrolls to it */
    select: (id: ViewerTabId) => void;
}

export function sectionElementId(id: string) {
    return 'section-' + id;
}

/**
 * State for the sections of a viewer page (stats, metadata, metrics, main),
 * which are all shown on one page and can each be collapsed.
 */
export default function useViewerSections(hasMain: boolean): ViewerSections {
    // seeded from the old show/hide toggles. With no main section (health
    // viewer), show everything by default.
    const [showStats, setShowStats] = useToggle('prefShowWidgets', true);
    const [showMetadata, setShowMetadata] = useToggle(
        'prefSectionMetadata',
        lsGet<boolean>('prefShowInfo') ?? !hasMain
    );
    const [showMetrics, setShowMetrics] = useToggle(
        'prefSectionMetrics',
        lsGet<boolean>('prefShowMetrics') ?? !hasMain
    );
    const [showMain, setShowMain] = useToggle('prefSectionMain', true);

    const setters = {
        stats: setShowStats,
        metadata: setShowMetadata,
        metrics: setShowMetrics,
        main: setShowMain,
    };

    const isOpen = useCallback(
        (id: ViewerTabId) =>
            id === 'stats'
                ? showStats
                : id === 'metadata'
                  ? showMetadata
                  : id === 'metrics'
                    ? showMetrics
                    : showMain,
        [showStats, showMetadata, showMetrics, showMain]
    );

    const toggle = (id: ViewerTabId) => setters[id](open => !open);

    // scroll once the section has been opened & rendered
    const [scrollTarget, setScrollTarget] = useState<ViewerTabId>();
    useEffect(() => {
        if (!scrollTarget) return;
        document
            .getElementById(sectionElementId(scrollTarget))
            ?.scrollIntoView();
        setScrollTarget(undefined);
    }, [scrollTarget]);

    const select = (id: ViewerTabId) => {
        if (isOpen(id)) {
            setters[id](false);
        } else {
            setters[id](true);
            setScrollTarget(id);
        }
    };

    return { isOpen, toggle, select };
}
