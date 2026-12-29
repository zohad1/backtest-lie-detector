import { useEffect, useRef } from 'react';
import styles from './Strip.module.css';

interface Props {
  /** Thin lines in the background. */
  others: number[][];
  own: number[];
  label: string;
  /** Changes when the line should be drawn anew. */
  run?: string | number;
  isRed?: boolean;
}

const INK = '#13241d';
const RED = '#c8201a';

/** Paper that runs through the machine, with one pen for the record that is tested. */
export default function Strip({ others, own, label, run = 0, isRed = false }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const pen = useRef<HTMLDivElement>(null);
  const progress = useRef(0);
  // A new run starts at the left again.
  useEffect(() => {
    progress.current = matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 0;
  }, [run]);

  useEffect(() => {
    const element = canvas.current;
    const context = element?.getContext('2d');
    if (!element || !context) return;
    const all = [own, ...others];
    const low = Math.min(...all.map((path) => Math.min(...path)));
    const high = Math.max(...all.map((path) => Math.max(...path)));
    let frame = 0;

    const draw = () => {
      const { clientWidth: width, clientHeight: height } = element;
      const scale = devicePixelRatio;
      if (element.width !== width * scale || element.height !== height * scale)
        Object.assign(element, { width: width * scale, height: height * scale });
      context.setTransform(scale, 0, 0, scale, 0, 0);
      context.clearRect(0, 0, width, height);
      // The pen needs room on the right.
      const end = width - 70;
      const y = (value: number) => 14 + ((high - value) / (high - low || 1)) * (height - 28);
      const trace = (path: number[], until: number) => {
        context.beginPath();
        const last = Math.max(1, Math.round((path.length - 1) * until));
        for (let i = 0; i <= last; i++)
          context.lineTo((i / (path.length - 1)) * end, y(path[i] as number));
        context.stroke();
        return last;
      };
      context.lineJoin = 'round';
      context.lineWidth = 1;
      context.strokeStyle = INK;
      context.globalAlpha = Math.max(0.05, Math.min(0.28, 14 / others.length));
      for (const path of others) trace(path, progress.current);
      context.globalAlpha = 1;
      context.setLineDash([2, 6]);
      context.beginPath();
      context.moveTo(0, y(0));
      context.lineTo(end, y(0));
      context.stroke();
      context.setLineDash([]);
      context.lineWidth = 3;
      context.strokeStyle = isRed ? RED : INK;
      const last = trace(own, progress.current);
      if (pen.current)
        pen.current.style.translate = `${(last / (own.length - 1)) * end}px ${y(own[last] as number)}px`;
    };

    const step = () => {
      progress.current = Math.min(1, progress.current + 0.014);
      draw();
      if (progress.current < 1) frame = requestAnimationFrame(step);
    };
    step();
    const sizes = new ResizeObserver(draw);
    sizes.observe(element);
    return () => {
      cancelAnimationFrame(frame);
      sizes.disconnect();
    };
  }, [others, own, isRed]);

  return (
    <div className={styles.strip} role="img" aria-label={label}>
      <canvas ref={canvas} />
      <div ref={pen} className={styles.pen} data-red={isRed}>
        <svg viewBox="0 0 260 24" aria-hidden="true">
          <path d="m0 12 16-6h244v12H16z" />
          <circle cx="3" cy="12" r="3" />
        </svg>
      </div>
    </div>
  );
}
