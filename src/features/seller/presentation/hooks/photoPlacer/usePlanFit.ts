import { useLayoutEffect, useRef, useState } from 'react';
import { fitPlan, type Size } from '@/src/features/seller/domain/photoPlacer';

/**
 * Sizes the plan to fit whatever space its stage has, so the whole editor
 * always fits the screen with nothing to scroll. Call `setPlanNatural` with the
 * plan image's natural size once it loads.
 */
export function usePlanFit() {
    const stageRef = useRef<HTMLDivElement>(null);
    const [stageSize, setStageSize] = useState<Size>({ width: 0, height: 0 });
    const [planNatural, setPlanNatural] = useState<Size>({ width: 0, height: 0 });

    useLayoutEffect(() => {
        const stage = stageRef.current;
        if (!stage) return;
        const measure = () => setStageSize({ width: stage.clientWidth, height: stage.clientHeight });
        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(stage);
        return () => observer.disconnect();
    }, []);

    return { stageRef, setPlanNatural, planBox: fitPlan(stageSize, planNatural) };
}
