import { RefObject, useEffect, useState } from 'react';

/**
 * Observes the (border-box) height of an element using ResizeObserver.
 * Returns `undefined` on the first render (before measurement).
 */
export default function useElementHeight(
    ref: RefObject<HTMLElement | null>
): number | undefined {
    const [height, setHeight] = useState<number | undefined>(undefined);

    useEffect(() => {
        const el = ref.current;
        if (!el) return;

        const observer = new ResizeObserver(([entry]) => {
            const box = entry.borderBoxSize?.[0];
            setHeight(box ? box.blockSize : el.getBoundingClientRect().height);
        });

        observer.observe(el);
        return () => observer.disconnect();
    }, [ref]);

    return height;
}
