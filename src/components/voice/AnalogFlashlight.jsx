import { useEffect, useRef } from 'react';

// Cursor-following "flashlight" for the Analog Horror skin: a near-black radial
// overlay with a transparent disc at the cursor, so only the area around the
// mouse is lit and the rest of the UI is plunged into darkness. Updates via CSS
// variables on mousemove (no React re-renders) and ignores pointer events so
// the UI beneath stays fully interactive.
export default function AnalogFlashlight() {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const update = (x, y) => {
      el.style.setProperty('--fx-x', `${x}px`);
      el.style.setProperty('--fx-y', `${y}px`);
    };
    const onMouse = (e) => update(e.clientX, e.clientY);
    const onTouch = (e) => {
      const t = e.touches[0];
      if (t) update(t.clientX, t.clientY);
    };
    window.addEventListener('mousemove', onMouse);
    window.addEventListener('touchmove', onTouch);
    return () => {
      window.removeEventListener('mousemove', onMouse);
      window.removeEventListener('touchmove', onTouch);
    };
  }, []);

  return (
    <div
      ref={ref}
      className="fixed inset-0 pointer-events-none z-30"
      style={{
        background:
          'radial-gradient(circle 380px at var(--fx-x, 50%) var(--fx-y, 50%), transparent 0%, transparent 45%, rgba(0,0,0,0.95) 100%)',
      }}
    />
  );
}