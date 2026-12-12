import { useEffect, useRef } from 'react';

const BAR_COUNT = 40;

// Floating hologram-style spectrum readout of the live mic signal, rendered
// via canvas so it can glow without spawning 32 DOM nodes.
export default function HologramVisualizer({ getAnalyser }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    let raf;
    const canvas = canvasRef.current;
    const ctx2d = canvas.getContext('2d');

    const draw = () => {
      raf = requestAnimationFrame(draw);
      const analyser = getAnalyser?.();
      const w = canvas.width;
      const h = canvas.height;
      ctx2d.clearRect(0, 0, w, h);
      if (!analyser) return;
      const data = new Uint8Array(analyser.frequencyBinCount);
      analyser.getByteFrequencyData(data);
      const barW = w / BAR_COUNT;
      for (let i = 0; i < BAR_COUNT; i++) {
        const idx = Math.floor((i / BAR_COUNT) * data.length * 0.6);
        const v = data[idx] / 255;
        const barH = Math.max(2, v * h);
        const x = i * barW;
        const grad = ctx2d.createLinearGradient(0, h - barH, 0, h);
        grad.addColorStop(0, 'rgba(34,211,238,0.95)');
        grad.addColorStop(1, 'rgba(34,211,238,0.15)');
        ctx2d.fillStyle = grad;
        ctx2d.shadowColor = 'rgba(34,211,238,0.8)';
        ctx2d.shadowBlur = 8;
        ctx2d.fillRect(x + barW * 0.15, h - barH, barW * 0.7, barH);
      }
    };
    draw();
    return () => cancelAnimationFrame(raf);
  }, [getAnalyser]);

  return (
    <div
      className="fixed bottom-6 left-1/2 -translate-x-1/2 z-30 pointer-events-none px-6 py-4 rounded-2xl"
      style={{
        animation: 'skin-bounce 3s ease-in-out infinite',
        background: 'linear-gradient(180deg, rgba(34,211,238,0.08), rgba(34,211,238,0.02))',
        border: '1px solid rgba(34,211,238,0.35)',
        boxShadow: '0 0 24px rgba(34,211,238,0.35), inset 0 0 20px rgba(34,211,238,0.08)',
      }}
    >
      <canvas ref={canvasRef} width={480} height={110} className="opacity-95" />
    </div>
  );
}