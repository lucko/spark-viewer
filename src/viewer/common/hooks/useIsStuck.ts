import { RefObject, useEffect, useState } from 'react';

/**
 * Whether a `position: sticky; top: 0` element is currently stuck to the top
 * of the viewport, i.e. the page has scrolled past where it normally sits.
 *
 * Uses a passive scroll listener (throttled to one check per frame) rather
 * than an IntersectionObserver `rootMargin`, which browsers ignore inside
 * cross-origin iframes.
 */
export default function useIsStuck(
    ref: RefObject<HTMLElement | null>
): boolean {
    const [stuck, setStuck] = useState(false);

    useEffect(() => {
        const el = ref.current;
        if (!el) return;

        let frame = 0;
        const check = () => {
            frame = 0;
            const top = el.getBoundingClientRect().top;
            const parentTop = el.parentElement?.getBoundingClientRect().top;
            // stuck once the element sits at the top while its container has
            // scrolled above it
            setStuck(top <= 0 && (parentTop === undefined || parentTop < 0));
        };
        const onScroll = () => {
            if (!frame) frame = requestAnimationFrame(check);
        };

        check();
        window.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('resize', onScroll, { passive: true });
        return () => {
            window.removeEventListener('scroll', onScroll);
            window.removeEventListener('resize', onScroll);
            if (frame) cancelAnimationFrame(frame);
        };
    }, [ref]);

    return stuck;
}
