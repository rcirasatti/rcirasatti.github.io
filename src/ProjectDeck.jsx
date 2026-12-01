import { useEffect, useRef } from 'react';
import { useLanguage } from './language';

// Two cards peek out on each side; a third is kept ready, hidden, so it can slide in.
const REACH = 3;
const THROW_DISTANCE = 80;
const CLICK_SLOP = 6;
const TILT = 7;

const DRAG_PROPS = ['--dx', '--dy', '--spin'];
const TILT_PROPS = ['--rx', '--ry'];

const clear = (element, names) => names.forEach((name) => element.style.removeProperty(name));

function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

// A fan of project cards, dealt out when it scrolls into view.
// The front card tilts under the mouse and can be thrown to either side.
export default function ProjectDeck({ projects, top, onTop, renderCard }) {
  const { t } = useLanguage();
  const pile = useRef(null);
  const drag = useRef(null);
  const dragged = useRef(false);
  const count = projects.length;

  // The fan starts gathered only if it is still below the screen, so it never hides what is in view.
  useEffect(() => {
    const element = pile.current;
    if (prefersReducedMotion() || element.getBoundingClientRect().top < window.innerHeight) {
      return undefined;
    }
    element.classList.add('gathered');
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        element.classList.remove('gathered');
        observer.disconnect();
      },
      { threshold: 0.35 },
    );
    observer.observe(element);
    return () => {
      observer.disconnect();
      element.classList.remove('gathered');
    };
  }, []);

  const go = (step) => onTop(projects[(top + step + count) % count]);

  const onPointerDown = (event) => {
    dragged.current = false;
    if (event.button !== 0 || count < 2) return;
    drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, dx: 0, dy: 0 };
  };

  const tilt = (event) => {
    if (event.pointerType !== 'mouse' || prefersReducedMotion()) return;
    const card = event.currentTarget;
    const box = card.getBoundingClientRect();
    const x = (event.clientX - box.left) / box.width - 0.5;
    const y = (event.clientY - box.top) / box.height - 0.5;
    card.style.setProperty('--ry', `${x * TILT * 2}deg`);
    card.style.setProperty('--rx', `${-y * TILT}deg`);
  };

  const onPointerMove = (event) => {
    const state = drag.current;
    const card = event.currentTarget;
    if (!state || state.id !== event.pointerId) {
      tilt(event);
      return;
    }
    state.dx = event.clientX - state.x;
    state.dy = event.clientY - state.y;
    if (!dragged.current) {
      if (Math.hypot(state.dx, state.dy) < CLICK_SLOP) return;
      // the mouse button was released outside the card before the drag began
      if (event.pointerType === 'mouse' && event.buttons === 0) {
        drag.current = null;
        return;
      }
      dragged.current = true;
      card.setPointerCapture(event.pointerId);
      card.classList.add('dragging');
      clear(card, TILT_PROPS);
    }
    card.style.setProperty('--dx', `${state.dx}px`);
    card.style.setProperty('--dy', `${state.dy}px`);
    card.style.setProperty('--spin', `${Math.max(-14, Math.min(14, state.dx / 24))}deg`);
  };

  const onPointerEnd = (event) => {
    const state = drag.current;
    if (!state || state.id !== event.pointerId) return;
    drag.current = null;
    if (!dragged.current) return;
    const card = event.currentTarget;
    card.classList.remove('dragging');
    clear(card, DRAG_PROPS);
    if (event.type === 'pointerup' && Math.abs(state.dx) > THROW_DISTANCE) {
      go(state.dx < 0 ? 1 : -1);
    }
  };

  const onPointerLeave = (event) => clear(event.currentTarget, TILT_PROPS);

  // a drag that ends over a link or title must not also count as a click
  const onClickCapture = (event) => {
    if (!dragged.current) return;
    dragged.current = false;
    event.preventDefault();
    event.stopPropagation();
  };

  // the side cards are inert, so a click on one lands on the pile behind it
  const onPileClick = (event) => {
    if (event.target !== event.currentTarget || count < 2) return;
    const box = event.currentTarget.getBoundingClientRect();
    go(event.clientX > box.left + box.width / 2 ? 1 : -1);
  };

  return (
    <div className="deck">
      <div className="deck-pile" ref={pile} onClick={onPileClick}>
        {projects.map((project, index) => {
          const ahead = (index - top + count) % count;
          const offset = ahead > count / 2 ? ahead - count : ahead;
          const distance = Math.abs(offset);
          if (distance > REACH) return null;
          const handlers =
            offset === 0
              ? {
                  onPointerDown,
                  onPointerMove,
                  onPointerLeave,
                  onPointerUp: onPointerEnd,
                  onPointerCancel: onPointerEnd,
                  onClickCapture,
                }
              : {};
          return (
            <article
              key={project.title}
              className="card"
              data-depth={distance}
              style={{ '--offset': offset, '--distance': distance, zIndex: REACH + 1 - distance }}
              inert={offset !== 0}
              onDragStart={(event) => event.preventDefault()}
              {...handlers}
            >
              {renderCard(project, index)}
            </article>
          );
        })}
      </div>
      {count > 1 && (
        <div className="deck-bar">
          <button type="button" className="chip" onClick={() => go(-1)}>
            {t('Previous')}
          </button>
          <span className="deck-hint" aria-live="polite">
            {t('{a} of {b}', { a: top + 1, b: count })}
            <span aria-hidden="true">{t(', drag the card')}</span>
          </span>
          <button type="button" className="chip" onClick={() => go(1)}>
            {t('Next')}
          </button>
        </div>
      )}
    </div>
  );
}
