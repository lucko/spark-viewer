import { RefObject, useLayoutEffect, useState } from 'react';

/**
 * Observes the width of a container element using ResizeObserver.
 * Returns `undefined` until the element has been measured.
 */
export default function useContainerWidth(
    ref: RefObject<HTMLElement | null>
): number | undefined {
    const [width, setWidth] = useState<number | undefined>(undefined);

    useLayoutEffect(() => {
        const el = ref.current;
        if (!el) return;

        // measure before the first paint, so the content isn't drawn at no
        // width first (which makes the page jump)
        setWidth(el.getBoundingClientRect().width);

        const observer = new ResizeObserver(([entry]) => {
            setWidth(entry.contentRect.width);
        });

        observer.observe(el);
        return () => observer.disconnect();
    }, [ref]);

    return width;
}
