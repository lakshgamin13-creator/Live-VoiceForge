import { useEffect, useRef, useState } from 'react';
import { Mic, Upload, Play, Pause, Download, Wand2, Loader2 } from 'lucide-react';
import { audioBufferToWav } from '@/lib/audio/wavEncoder';

// Record or upload audio, then render the current voice channels/effects onto it
// offline and save the result. Used inline on mobile and inside the desktop modal.
export default function AudioToEffectPanel({ channels, masterVolume, getEngine }) {
  const [tab, setTab] = useState('record');
  const [recording, setRecording] = useState(false);
  const [recordSecs, setRecordSecs] = useState(0);
  const [inputBuffer, setInputBuffer] = useState(null);
  const [inputName, setInputName] = useState('');
  const [processing, setProcessing] = useState(false);
  const [rendered, setRendered] = useState(null);
  const [playing, setPlaying] = useState('');
  const mediaRef = useRef(null);
  const recorderRef = useRef(null);
  const chunksRef = useRef([]);
  const playCtxRef = useRef(null);
  const tickRef = useRef(null);

  useEffect(() => () => cleanup(), []);

  const cleanup = () => {
    stopPlayback();
    if (recorderRef.current && recorderRef.current.state !== 'inactive') { try { recorderRef.current.stop(); } catch (e) { /* ignore */ } }
    if (mediaRef.current) mediaRef.current.getTracks().forEach((t) => t.stop());
    if (tickRef.current) clearInterval(tickRef.current);
  };

  const stopPlayback = () => {
    if (playCtxRef.current) { try { playCtxRef.current.close(); } catch (e) { /* ignore */ } playCtxRef.current = null; }
    setPlaying('');
  };

  const startRecording = async () => {
    cleanup();
    setRendered(null); setInputBuffer(null); setInputName('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
      });
      mediaRef.current = stream;
      const mr = new MediaRecorder(stream);
      chunksRef.current = [];
      mr.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data); };
      mr.onstop = async () => {
        const blob = new Blob(chunksRef.current, { type: mr.mimeType || 'audio/webm' });
        const arrayBuffer = await blob.arrayBuffer();
        try {
          const eng = getEngine();
          const ctx = eng.ctx || new (window.AudioContext || window.webkitAudioContext)();
          const buf = await ctx.decodeAudioData(arrayBuffer.slice(0));
          if (!eng.ctx) { try { ctx.close(); } catch (e) { /* ignore */ } }
          setInputBuffer(buf);
          setInputName(`Recording (${recordSecs}s)`);
        } catch (e) { /* ignore decode failure */ }
        if (mediaRef.current) mediaRef.current.getTracks().forEach((t) => t.stop());
      };
      recorderRef.current = mr;
      mr.start();
      setRecording(true);
      setRecordSecs(0);
      tickRef.current = setInterval(() => setRecordSecs((s) => s + 1), 1000);
    } catch (e) {
      alert('Microphone access denied.');
    }
  };

  const stopRecording = () => {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') recorderRef.current.stop();
    if (tickRef.current) clearInterval(tickRef.current);
    setRecording(false);
  };

  const onFileSelect = async (file) => {
    cleanup();
    setRendered(null);
    try {
      const arrayBuffer = await file.arrayBuffer();
      const eng = getEngine();
      const ctx = eng.ctx || new (window.AudioContext || window.webkitAudioContext)();
      const buf = await ctx.decodeAudioData(arrayBuffer.slice(0));
      if (!eng.ctx) { try { ctx.close(); } catch (e) { /* ignore */ } }
      setInputBuffer(buf);
      setInputName(file.name);
    } catch (e) {
      alert('Could not load that audio file.');
    }
  };

  const processAudio = async () => {
    if (!inputBuffer) return;
    setProcessing(true);
    stopPlayback();
    try {
      const eng = getEngine();
      const out = await eng.renderProcessedAudio(inputBuffer, channels, masterVolume);
      setRendered(out);
    } catch (e) {
      alert('Processing failed: ' + (e?.message || e));
    } finally {
      setProcessing(false);
    }
  };

  const playBuffer = (buffer, which) => {
    stopPlayback();
    if (!buffer) return;
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    playCtxRef.current = ctx;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.connect(ctx.destination);
    src.onended = () => stopPlayback();
    src.start();
    setPlaying(which);
  };

  const download = (buffer, name) => {
    const blob = audioBufferToWav(buffer);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const fmt = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  const inputSecs = inputBuffer ? Math.round(inputBuffer.duration) : 0;
  const renderedSecs = rendered ? Math.round(rendered.duration) : 0;

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <button onClick={() => setTab('record')} className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-md text-sm ${tab === 'record' ? 'bg-fuchsia-500/20 text-fuchsia-300 border border-fuchsia-500/30' : 'bg-white/5 text-slate-300 border border-white/10'}`}><Mic size={14} /> Record</button>
        <button onClick={() => setTab('upload')} className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-md text-sm ${tab === 'upload' ? 'bg-fuchsia-500/20 text-fuchsia-300 border border-fuchsia-500/30' : 'bg-white/5 text-slate-300 border border-white/10'}`}><Upload size={14} /> Upload</button>
      </div>

      {tab === 'record' && (
        <div className="space-y-3">
          {!recording ? (
            <button onClick={startRecording} className="cutie-ear-cat w-full flex items-center justify-center gap-2 px-4 py-3 rounded-md text-sm bg-fuchsia-500/10 border border-fuchsia-500/30 text-fuchsia-300 hover:bg-fuchsia-500/20"><Mic size={16} /> Start Recording</button>
          ) : (
            <div className="flex items-center justify-between gap-3 p-3 rounded-md bg-red-500/10 border border-red-500/30">
              <span className="text-red-300 text-sm flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-red-400 animate-pulse" /> Recording {fmt(recordSecs)}</span>
              <button onClick={stopRecording} className="px-3 py-1.5 rounded-md text-xs bg-red-500/20 text-red-300 hover:bg-red-500/30">Stop</button>
            </div>
          )}
        </div>
      )}

      {tab === 'upload' && (
        <label className="block">
          <div className="cutie-ear-dog w-full flex items-center justify-center gap-2 px-4 py-3 rounded-md text-sm bg-fuchsia-500/10 border border-fuchsia-500/30 text-fuchsia-300 hover:bg-fuchsia-500/20 cursor-pointer">
            <Upload size={16} /> Choose Audio File
          </div>
          <input type="file" accept="audio/*" className="hidden" onChange={(e) => e.target.files[0] && onFileSelect(e.target.files[0])} />
        </label>
      )}

      {inputBuffer && (
        <div className="rounded-md border border-white/10 bg-white/5 p-3 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-400 truncate max-w-[60%]">{inputName}</span>
            <span className="text-xs text-slate-500">{fmt(inputSecs)}</span>
          </div>
          <div className="flex gap-2">
            <button onClick={() => playBuffer(inputBuffer, 'original')} className="cutie-ear-fox flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-md text-xs bg-white/5 border border-white/10 text-slate-200 hover:bg-white/10">
              {playing === 'original' ? <Pause size={13} /> : <Play size={13} />} {playing === 'original' ? 'Stop' : 'Play Original'}
            </button>
            <button onClick={() => download(inputBuffer, 'original.wav')} className="cutie-ear-bear flex items-center justify-center gap-1.5 px-3 py-2 rounded-md text-xs bg-white/5 border border-white/10 text-slate-200 hover:bg-white/10"><Download size={13} /></button>
          </div>
          <button onClick={processAudio} disabled={processing} className="cutie-ear-cat w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-md text-sm bg-fuchsia-500/20 border border-fuchsia-500/30 text-fuchsia-200 hover:bg-fuchsia-500/30 disabled:opacity-50">
            {processing ? <><Loader2 size={15} className="animate-spin" /> Processing...</> : <><Wand2 size={15} /> Apply Current Effects ({channels.length} channel{channels.length !== 1 ? 's' : ''})</>}
          </button>
        </div>
      )}

      {rendered && (
        <div className="rounded-md border border-emerald-500/30 bg-emerald-500/10 p-3 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs text-emerald-300">Processed Output</span>
            <span className="text-xs text-emerald-400/70">{fmt(renderedSecs)}</span>
          </div>
          <div className="flex gap-2">
            <button onClick={() => playBuffer(rendered, 'processed')} className="cutie-ear-fox flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-md text-xs bg-white/5 border border-white/10 text-slate-200 hover:bg-white/10">
              {playing === 'processed' ? <Pause size={13} /> : <Play size={13} />} {playing === 'processed' ? 'Stop' : 'Play Processed'}
            </button>
            <button onClick={() => download(rendered, 'processed.wav')} className="cutie-ear-bear flex items-center justify-center gap-1.5 px-3 py-2 rounded-md text-xs bg-emerald-500/20 border border-emerald-500/30 text-emerald-200 hover:bg-emerald-500/30">
              <Download size={13} /> Save
            </button>
          </div>
        </div>
      )}

      <p className="text-[10px] text-slate-500 leading-relaxed">
        Applies all current voice channels and effects to your audio. Multi-channel layers are mixed together, then saved as a WAV.
      </p>
    </div>
  );
}