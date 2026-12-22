import { MouseEvent, useCallback, useEffect, useRef, useState } from 'react';

const DELAY = 300;
const SPACE_BELOW = 160; // needed under a frame, else the card goes above

export interface FlameHover {
    id: string; // of the frame
    position: { x: number; y: number };
    place: 'top-start' | 'bottom-start';
}

export default function useFlameHover() {
    const [hover, setHover] = useState<FlameHover>();
    const timer = useRef<number>();
    const pending = useRef<string>();

    const onLeave = useCallback(() => {
        window.clearTimeout(timer.current);
        pending.current = undefined;
        setHover(undefined);
    }, []);

    const onHover = useCallback((event: MouseEvent, id: string) => {
        // touch devices can't hover, and a tap zooms
        if (!window.matchMedia('(hover: hover)').matches) {
            return;
        }

        // already shown for this frame: leave it where it is
        if (pending.current === id && timer.current === undefined) {
            return;
        }

        const x = event.clientX;
        const { top, bottom } = event.currentTarget.getBoundingClientRect();
        pending.current = id;
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => {
            timer.current = undefined;
            const below = window.innerHeight - bottom > SPACE_BELOW;
            setHover({
                id,
                position: { x, y: below ? bottom : top },
                place: below ? 'bottom-start' : 'top-start',
            });
        }, DELAY);
    }, []);

    // the card doesn't move with the page, so hide it on scroll
    useEffect(() => {
        window.addEventListener('scroll', onLeave, true);
        return () => {
            window.removeEventListener('scroll', onLeave, true);
            window.clearTimeout(timer.current);
        };
    }, [onLeave]);

    return { hover, onHover, onLeave };
}
