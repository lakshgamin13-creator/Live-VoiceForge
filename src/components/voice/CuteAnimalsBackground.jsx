import { useMemo } from 'react';
import { Image } from '@/components/ui/image';

// Scattered kawaii animal stickers that live behind the UI and wander gently
// within a small circular range, at randomized speeds/directions/delays.
// Spread across the whole viewport (including the middle) so it never looks empty.
const SPOTS = [
  { top: '6%', left: '4%', size: 88 },
  { top: '9%', left: '85%', size: 70 },
  { top: '5%', left: '46%', size: 40 },
  { top: '24%', left: '30%', size: 56 },
  { top: '20%', left: '62%', size: 68 },
  { top: '16%', left: '16%', size: 34 },
  { top: '40%', left: '46%', size: 96 },
  { top: '46%', left: '78%', size: 62 },
  { top: '44%', left: '10%', size: 72 },
  { top: '32%', left: '90%', size: 38 },
  { top: '64%', left: '35%', size: 54 },
  { top: '58%', left: '4%', size: 42 },
  { top: '78%', left: '14%', size: 90 },
  { top: '74%', left: '86%', size: 78 },
  { top: '60%', left: '58%', size: 60 },
  { top: '88%', left: '46%', size: 44 },
  { top: '84%', left: '65%', size: 36 },
];

export default function CuteAnimalsBackground({ animals }) {
  const items = useMemo(() => SPOTS.map((spot, i) => ({
    ...spot,
    img: animals[i % animals.length],
    range: 8 + Math.round(Math.random() * 8),
    duration: (7 + Math.random() * 6).toFixed(1),
    delay: (-Math.random() * 10).toFixed(1),
  })), [animals]);

  return (
    <div className="absolute inset-0 overflow-hidden">
      {items.map((it, i) => (
        <div
          key={i}
          className="absolute rounded-full bg-white/85 opacity-80 shadow-md overflow-hidden"
          style={{
            top: it.top,
            left: it.left,
            width: it.size,
            height: it.size,
            '--r': `${it.range}px`,
            animation: `cutie-drift ${it.duration}s ease-in-out infinite`,
            animationDelay: `${it.delay}s`,
          }}
        >
          <Image src={it.img} alt="" fittingType="fit" className="w-full h-full p-1" />
        </div>
      ))}
    </div>
  );
}