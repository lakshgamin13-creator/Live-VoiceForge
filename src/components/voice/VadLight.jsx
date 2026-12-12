import { useEffect, useRef, useState } from 'react';

// A small dot that glows while the channel's analyser detects voice activity,
// so you can see which layered voice is actually carrying at a glance.
export default function VadLight({ getAnalyser, color = '#22c55e' }) {
  const [active, setActive] = useState(false);
  const arrRef = useRef(null);
  const holdRef = useRef(0);

  useEffect(() => {
    let raf;
    const tick = () => {
      const an = getAnalyser && getAnalyser();
      if (an) {
        if (!arrRef.current || arrRef.current.length !== an.fftSize) {
          arrRef.current = new Uint8Array(an.fftSize);
        }
        const arr = arrRef.current;
        an.getByteTimeDomainData(arr);
        let sum = 0;
        for (let i = 0; i < arr.length; i++) {
          const v = (arr[i] - 128) / 128;
          sum += v * v;
        }
        const rms = Math.sqrt(sum / arr.length);
        const now = performance.now();
        if (rms > 0.04) holdRef.current = now + 140;
        setActive(holdRef.current > now);
      }
      raf = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, [getAnalyser]);

  return (
    <span
      className="w-2.5 h-2.5 rounded-full shrink-0 transition-all duration-150"
      style={{
        background: active ? color : 'rgba(255,255,255,0.15)',
        boxShadow: active ? `0 0 8px ${color}` : 'none',
      }}
      title={active ? 'Voice active' : 'Silent'}
    />
  );
}