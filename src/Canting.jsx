import { useEffect, useId, useRef } from 'react';
import Batik from './Batik';

const MAX_POINTS = 420;
const MIN_STEP = 10;

// A dyed cloth the visitor draws on: moving across it lays down wax and the motif appears.
// The path is written straight to the DOM, so drawing never re-renders the page.
// `stroke` is the wax already on the cloth, in a 1000 × 600 box anchored to the right.
export default function Canting({ motif, stroke }) {
  const id = useId();
  const root = useRef(null);
  const path = useRef(null);

  useEffect(() => {
    const cloth = root.current;
    const section = cloth.parentElement;
    let points = [];
    let frame = 0;

    const draw = () => {
      frame = 0;
      path.current?.setAttribute(
        'd',
        points.map(([x, y, start]) => `${start ? 'M' : 'L'}${x} ${y}`).join(''),
      );
    };

    const add = (event, start) => {
      const box = cloth.getBoundingClientRect();
      const x = Math.round(event.clientX - box.left);
      const y = Math.round(event.clientY - box.top);
      const last = points[points.length - 1];
      if (!start && last && Math.hypot(x - last[0], y - last[1]) < MIN_STEP) return;
      points.push([x, y, start || !last]);
      if (points.length > MAX_POINTS) {
        points = points.slice(-MAX_POINTS);
        points[0][2] = true;
      }
      if (!frame) frame = requestAnimationFrame(draw);
    };

    const onStart = (event) => add(event, true);
    const onMove = (event) => add(event, false);

    section.addEventListener('pointerenter', onStart);
    section.addEventListener('pointerdown', onStart);
    section.addEventListener('pointermove', onMove);
    return () => {
      cancelAnimationFrame(frame);
      section.removeEventListener('pointerenter', onStart);
      section.removeEventListener('pointerdown', onStart);
      section.removeEventListener('pointermove', onMove);
    };
  }, []);

  return (
    <div className="canting" ref={root} aria-hidden="true">
      <svg className="canting-mask">
        <defs>
          <mask id={id} maskUnits="userSpaceOnUse" x="0" y="0" width="6000" height="6000">
            <svg
              width="100%"
              height="100%"
              viewBox="0 0 1000 600"
              preserveAspectRatio="xMaxYMid slice"
            >
              <path className="canting-intro" d={stroke} pathLength="1" />
            </svg>
          </mask>
          <mask id={`${id}-drawn`} maskUnits="userSpaceOnUse" x="0" y="0" width="6000" height="6000">
            <path className="canting-wax" ref={path} />
          </mask>
        </defs>
      </svg>
      <Batik motif={motif} maskId={id} />
      <Batik motif={motif} maskId={`${id}-drawn`} className="drawn" />
    </div>
  );
}
