import { useEffect, useRef, useState } from 'react';

// Live RMS level meter from an AnalyserNode, with a decaying peak-hold marker and a
// clip indicator — so you can see which channel is peaking and adjust its levels.
export default function Meter({ getAnalyser, color = '#22d3ee', className = '' }) {
  const [level, setLevel] = useState(0);
  const [peak, setPeak] = useState(0);
  const [clip, setClip] = useState(false);
  const arrRef = useRef(null);
  const peakRef = useRef(0);
  const clipUntilRef = useRef(0);

  useEffect(() => {
    let raf;
    let last = performance.now();
    const tick = () => {
      const now = performance.now();
      const dt = (now - last) / 1000;
      last = now;

      let rms = 0;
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
        rms = Math.sqrt(sum / arr.length);
      }

      const lvl = Math.min(1, rms * 2.2);
      setLevel(lvl);
      // Peak hold: jump up instantly, fall back slowly so the recent max stays visible.
      if (lvl >= peakRef.current) peakRef.current = lvl;
      else peakRef.current = Math.max(0, peakRef.current - dt * 0.45);
      setPeak(peakRef.current);
      // Clip: near full-scale lights a red hold for ~600 ms.
      if (lvl > 0.95) clipUntilRef.current = now + 600;
      setClip(clipUntilRef.current > now);

      raf = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, [getAnalyser]);

  return (
    <div className={`relative w-full h-3 rounded-full bg-white/5 overflow-hidden ${className}`}>
      <div
        className="absolute inset-y-0 left-0 rounded-full"
        style={{ width: `${level * 100}%`, background: color, boxShadow: `0 0 10px ${color}`, opacity: clip ? 1 : 0.85 }}
      />
      <div
        className="absolute top-0 bottom-0 w-[2px] -translate-x-1/2 rounded-full"
        style={{
          left: `${peak * 100}%`,
          background: clip ? '#ef4444' : '#ffffff',
          boxShadow: `0 0 6px ${clip ? '#ef4444' : '#ffffff'}`,
          opacity: peak > 0.02 ? 0.9 : 0,
        }}
      />
      {clip && (
        <div className="absolute inset-0 rounded-full pointer-events-none" style={{ boxShadow: 'inset 0 0 0 1px rgba(239,68,68,0.75)' }} />
      )}
    </div>
  );
}