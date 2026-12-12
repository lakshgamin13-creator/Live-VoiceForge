import { useEffect, useRef, useState } from 'react';

const ENTITY_IMAGES = [
  'https://media.base44.com/images/public/6a6b748d5031dd3cdd003811/9f2efee24_image.png',
  'https://media.base44.com/images/public/6a6b748d5031dd3cdd003811/b6c00fa0c_image.png',
  'https://media.base44.com/images/public/6a6b748d5031dd3cdd003811/6b90359b3_image.png',
  'https://media.base44.com/images/public/6a6b748d5031dd3cdd003811/ce31621ad_image.png',
  'https://media.base44.com/images/public/6a6b748d5031dd3cdd003811/6197ca7e4_image.png',
  'https://media.base44.com/images/public/6a6b748d5031dd3cdd003811/539989a17_image.png',
  'https://media.base44.com/images/public/6a6b748d5031dd3cdd003811/a65a31718_image.png',
  'https://media.base44.com/images/public/6a6b748d5031dd3cdd003811/b5751e629_image.png',
  'https://media.base44.com/images/public/6a6b748d5031dd3cdd003811/42b5793d3_image.png',
];

const CRT_VIDEO_URL = 'https://media.base44.com/videos/public/6a6b748d5031dd3cdd003811/5beff0376_4KOldVHSEffectTVScanlinesCRTFilterVintageTVEffectSnowmanDigital-SnowmanDigital1080p.mp4';
const FLICKER_SOUND_URL = 'https://media.base44.com/files/public/6a6b748d5031dd3cdd003811/c99e53ac6_lights-flickering.mp3';

const FADE_IN_MS = 2200;
const HOLD_MS = 2600;
const ENTITY_TARGET_OPACITY = 0.13;

export default function AnalogHorrorOverlay({ active }) {
  const [time, setTime] = useState(() => new Date());
  const [entityImg, setEntityImg] = useState(null);
  const [phase, setPhase] = useState('hidden'); // hidden | fadein | hold | flicker
  const [flickerMs, setFlickerMs] = useState(1200);
  const flickerAudioRef = useRef(null);
  const flickerDurationRef = useRef(1200);

  useEffect(() => {
    if (!active) return;
    const clock = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(clock);
  }, [active]);

  useEffect(() => {
    const audio = new Audio(FLICKER_SOUND_URL);
    audio.preload = 'auto';
    audio.addEventListener('loadedmetadata', () => {
      if (audio.duration && !isNaN(audio.duration)) flickerDurationRef.current = audio.duration * 1000;
    });
    audio.load();
    flickerAudioRef.current = audio;
  }, []);

  useEffect(() => {
    if (!active) {
      setEntityImg(null);
      setPhase('hidden');
      return;
    }
    const timers = [];
    const schedule = () => {
      const delay = 14000 + Math.random() * 22000;
      timers.push(setTimeout(() => {
        const img = ENTITY_IMAGES[Math.floor(Math.random() * ENTITY_IMAGES.length)];
        setEntityImg(img);
        setPhase('fadein');

        timers.push(setTimeout(() => setPhase('hold'), FADE_IN_MS));

        timers.push(setTimeout(() => {
          const ms = flickerDurationRef.current;
          setFlickerMs(ms);
          setPhase('flicker');
          const audio = flickerAudioRef.current;
          if (audio) {
            audio.currentTime = 0;
            audio.volume = 0.32;
            audio.play().catch(() => {});
          }

          timers.push(setTimeout(() => {
            setPhase('hidden');
            setEntityImg(null);
            schedule();
          }, ms));
        }, FADE_IN_MS + HOLD_MS));
      }, delay));
    };
    schedule();
    return () => timers.forEach(clearTimeout);
  }, [active]);

  // Loop ~1.5s before the true end instead of relying on native `loop` reaching the
  // last frame — for this large 4K file that final stretch isn't always buffered yet,
  // which was causing the video to stall/pause for several seconds before looping.
  const handleCrtTimeUpdate = (e) => {
    const v = e.currentTarget;
    if (!v.duration || isNaN(v.duration)) return;
    if (v.currentTime >= v.duration - 1.5) v.currentTime = 0;
  };

  let imgStyle = { opacity: 0, animation: 'entity-tremble 0.3s infinite', filter: 'grayscale(1) contrast(1.25) brightness(0.55)' };
  if (phase === 'fadein') {
    imgStyle.opacity = ENTITY_TARGET_OPACITY;
    imgStyle.transition = `opacity ${FADE_IN_MS}ms ease-in`;
  } else if (phase === 'hold') {
    imgStyle.opacity = ENTITY_TARGET_OPACITY;
  } else if (phase === 'flicker') {
    imgStyle.animation = `entity-tremble 0.3s infinite, entity-strobe ${flickerMs}ms steps(1,end) forwards`;
  }

  return (
    <>
      {/* Video stays mounted (hidden when inactive) so it preloads/caches ahead of time and appears instantly when this skin is picked. */}
      <video
        autoPlay
        loop
        muted
        playsInline
        preload="auto"
        fetchPriority="high"
        onTimeUpdate={handleCrtTimeUpdate}
        className="fixed inset-0 w-full h-full object-cover pointer-events-none z-40 mix-blend-screen"
        style={{ opacity: active ? 0.12 : 0 }}
        src={CRT_VIDEO_URL}
      />

      {active && (
        <>
          <svg width="0" height="0" className="absolute">
            <filter id="crt-warp">
              <feTurbulence type="fractalNoise" baseFrequency="0.0015 0.003" numOctaves="2" seed="7" result="turb" />
              <feDisplacementMap in="SourceGraphic" in2="turb" scale="22" xChannelSelector="R" yChannelSelector="G" />
            </filter>
          </svg>

          {entityImg && (
            <div className="fixed inset-0 pointer-events-none overflow-hidden" style={{ zIndex: -5 }}>
              <img src={entityImg} alt="" className="w-full h-full object-cover" style={imgStyle} />
            </div>
          )}

          <div className="fixed inset-0 pointer-events-none z-40 crt-vignette" />

          <div
            className="fixed top-3 right-4 z-40 pointer-events-none flex items-center gap-1.5 text-[#d4d4d4] text-xs tracking-wider"
            style={{ fontFamily: "'VCROSDMono', 'VT323', monospace" }}
          >
            <span className="w-2 h-2 rounded-full bg-red-600 vhs-rec-blink" />
            REC {time.toTimeString().slice(0, 8)}
          </div>
        </>
      )}
    </>
  );
}