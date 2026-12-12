import { useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';

// Lo-Fi background + ambience, sourced from a single YouTube livestream
// (lofi music + rain baked into one stream). The stream fills the screen behind
// the UI; a bottom control bar provides mute and volume. The player is created
// muted so it can autoplay under browser policy, then unmuted on the first user
// gesture. Destroying the player on unmount guarantees audio stops when the
// skin changes (including the Recolor presets, which clear the skin).
const VIDEO_ID = 'JavK3uFay0I';

export default function CozyVideoPlayer() {
  const playerElRef = useRef(null);
  const ytRef = useRef(null);
  const volRef = useRef(60);
  const [muted, setMuted] = useState(true);
  const [volume, setVolume] = useState(() => {
    const v = localStorage.getItem('vf_cozy_video_vol');
    const n = v !== null ? Number(v) : 60;
    volRef.current = n;
    return n;
  });

  useEffect(() => {
    let destroyed = false;

    const create = () => {
      if (destroyed || !window.YT || !window.YT.Player || ytRef.current || !playerElRef.current) return;
      ytRef.current = new window.YT.Player(playerElRef.current, {
        videoId: VIDEO_ID,
        playerVars: {
          autoplay: 1, controls: 0, disablekb: 1, loop: 1,
          mute: 1, playsinline: 1, modestbranding: 1, rel: 0,
          iv_load_policy: 3, fs: 0, cc_load_policy: 0,
        },
        events: {
          onReady: (e) => {
            const iframe = e.target.getIframe && e.target.getIframe();
            if (iframe) {
              iframe.style.position = 'absolute';
              iframe.style.top = '50%';
              iframe.style.left = '50%';
              iframe.style.transform = 'translate(-50%, -50%)';
              iframe.style.width = '100vw';
              iframe.style.height = '56.25vw';
              iframe.style.minHeight = '100vh';
              iframe.style.minWidth = '177.78vh';
              iframe.style.pointerEvents = 'none';
            }
            e.target.setVolume(volRef.current);
            e.target.playVideo();
          },
          onStateChange: (e) => {
            if (window.YT && e.data === window.YT.PlayerState.ENDED) e.target.playVideo();
          },
        },
      });
    };

    if (window.YT && window.YT.Player) {
      create();
    } else {
      if (!document.getElementById('yt-iframe-api')) {
        const tag = document.createElement('script');
        tag.id = 'yt-iframe-api';
        tag.src = 'https://www.youtube.com/iframe_api';
        document.body.appendChild(tag);
      }
      const prev = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => { if (prev) prev(); create(); };
    }

    return () => {
      destroyed = true;
      if (ytRef.current) { try { ytRef.current.destroy(); } catch (e) { /* ignore */ } ytRef.current = null; }
    };
  }, []);

  // Unmute on the first user gesture (browser autoplay policy).
  useEffect(() => {
    const kick = () => {
      const p = ytRef.current;
      if (p && typeof p.unMute === 'function') {
        p.unMute();
        p.setVolume(volRef.current);
        setMuted(false);
      }
      window.removeEventListener('pointerdown', kick);
    };
    window.addEventListener('pointerdown', kick);
    return () => window.removeEventListener('pointerdown', kick);
  }, []);

  const toggleMute = () => {
    const p = ytRef.current;
    if (!p || typeof p.isMuted !== 'function') return;
    if (p.isMuted()) { p.unMute(); p.setVolume(volRef.current); setMuted(false); }
    else { p.mute(); setMuted(true); }
  };

  const onVolume = (v) => {
    setVolume(v);
    volRef.current = v;
    localStorage.setItem('vf_cozy_video_vol', String(v));
    const p = ytRef.current;
    if (p && typeof p.setVolume === 'function') {
      p.setVolume(v);
      if (v > 0 && typeof p.isMuted === 'function' && p.isMuted()) { p.unMute(); setMuted(false); }
      else if (v === 0) { p.mute(); setMuted(true); }
    }
  };

  return (
    <>
      <div className="fixed inset-0 -z-10 overflow-hidden">
        <div ref={playerElRef} />
      </div>

      <div
        className="fixed bottom-3 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 sm:gap-3 px-3 sm:px-4 py-2.5 bg-[#0e131a]/90 border-2 border-[#e3b69b]"
        style={{ boxShadow: '3px 3px 0 rgba(0,0,0,0.6), 0 0 12px rgba(255,107,138,0.25)' }}
      >
        <button
          onClick={toggleMute}
          aria-label={muted ? 'Unmute ambience' : 'Mute ambience'}
          className="shrink-0 w-8 h-8 flex items-center justify-center p-0"
        >
          {muted ? <VolumeX size={14} /> : <Volume2 size={14} />}
        </button>
        <span className="text-[11px] text-[#f0ead6] hidden md:inline tracking-wide">Lofi Radio</span>
        <input
          type="range" min={0} max={100} step={1} value={volume}
          onChange={(e) => onVolume(Number(e.target.value))}
          className="w-24 sm:w-36 shrink-0"
        />
      </div>
    </>
  );
}