import { useState } from 'react';
import { Upload, Loader2 } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { MUSIC_BEDS } from '@/lib/audio/musicBeds';
import SliderBox from '../SliderBox';

export default function MusicBedPanel({ params, onChange }) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const set = (patch) => onChange({ ...params, ...patch });

  const selected = params.sourceType === 'upload' && params.fileUrl
    ? 'uploaded'
    : (params.builtinId || MUSIC_BEDS[0].id);

  const onUpload = async (file) => {
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const res = await base44.integrations.Core.UploadPublicFile({ file });
      set({ sourceType: 'upload', fileUrl: res.file_url, fileName: file.name });
    } catch (e) {
      setError('Upload failed — try a smaller MP3 or WAV.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-1.5">
        <span className="text-[10px] uppercase tracking-wide text-slate-500">Track</span>
        <select
          value={selected}
          onChange={(e) => {
            const v = e.target.value;
            if (v === 'uploaded') set({ sourceType: 'upload' });
            else set({ sourceType: 'builtin', builtinId: v });
          }}
          className="w-full text-xs bg-slate-900 border border-white/10 rounded px-2 py-1.5 text-slate-200 outline-none"
        >
          {MUSIC_BEDS.map((bed) => (
            <option key={bed.id} value={bed.id}>{bed.label}</option>
          ))}
          {params.fileUrl && (
            <option value="uploaded">Uploaded: {params.fileName || 'audio file'}</option>
          )}
        </select>
        <label className={`flex items-center justify-center gap-1.5 px-3 py-2 rounded-md text-xs border cursor-pointer bg-white/5 border-white/10 text-slate-200 hover:bg-white/10 ${uploading ? 'opacity-50 pointer-events-none' : ''}`}>
          {uploading ? <Loader2 size={13} className="animate-spin" /> : <Upload size={13} />}
          {uploading ? 'Uploading…' : params.sourceType === 'upload' ? 'Replace audio file' : 'Upload MP3 / WAV'}
          <input
            type="file"
            accept="audio/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files[0];
              e.target.value = '';
              if (f) onUpload(f);
            }}
          />
        </label>
        {params.sourceType === 'upload' && params.fileName && (
          <p className="text-[10px] text-slate-500 truncate">{params.fileName}</p>
        )}
        {error && <p className="text-[10px] text-red-400">{error}</p>}
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        <span className="text-[10px] uppercase tracking-wide text-slate-500">Mode</span>
        <button
          onClick={() => set({ mode: 'constant' })}
          className={`text-[10px] px-2 py-1 rounded ${params.mode === 'constant' ? 'bg-fuchsia-500/30 text-fuchsia-200' : 'bg-white/5 text-slate-500'}`}
        >
          Constant
        </button>
        <button
          onClick={() => set({ mode: 'activated' })}
          className={`text-[10px] px-2 py-1 rounded ${params.mode === 'activated' ? 'bg-fuchsia-500/30 text-fuchsia-200' : 'bg-white/5 text-slate-500'}`}
        >
          Voice-Activated
        </button>
      </div>

      {params.mode === 'activated' && (
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-[10px] uppercase tracking-wide text-slate-500">On silence</span>
          <button
            onClick={() => set({ resumeMode: 'resume' })}
            className={`text-[10px] px-2 py-1 rounded ${params.resumeMode === 'resume' ? 'bg-fuchsia-500/30 text-fuchsia-200' : 'bg-white/5 text-slate-500'}`}
          >
            Resume
          </button>
          <button
            onClick={() => set({ resumeMode: 'restart' })}
            className={`text-[10px] px-2 py-1 rounded ${params.resumeMode === 'restart' ? 'bg-fuchsia-500/30 text-fuchsia-200' : 'bg-white/5 text-slate-500'}`}
          >
            Restart
          </button>
        </div>
      )}

      {params.mode === 'constant' && (
        <button
          onClick={() => set({ loop: !params.loop })}
          className={`w-full flex items-center justify-between px-3 py-2 rounded-md text-xs border ${params.loop ? 'bg-fuchsia-500/20 border-fuchsia-500/30 text-fuchsia-200' : 'bg-white/5 border-white/10 text-slate-300'}`}
        >
          <span>Loop audio</span>
          <span>{params.loop ? 'On' : 'Off'}</span>
        </button>
      )}

      <SliderBox label="Music Level (dB)" value={params.levelDb} min={-48} max={0} step={1} dbInf onChange={(v) => set({ levelDb: v })} />
      <SliderBox label="Speed (×)" value={params.speed} min={0.5} max={2} step={0.05} decimals={2} onChange={(v) => set({ speed: v })} />
      <SliderBox label="Pitch (semitones)" value={params.pitch} min={-12} max={12} step={1} onChange={(v) => set({ pitch: v })} />
      {params.mode === 'activated' && (
        <SliderBox label="Voice Sensitivity" value={params.sensitivity} min={0} max={100} step={1} onChange={(v) => set({ sensitivity: v })} />
      )}

      <p className="text-[10px] text-slate-500">
        {params.mode === 'activated'
          ? 'Plays only while your voice is active. Raise Sensitivity if background noise triggers it; lower it if quiet speech does not.'
          : 'Plays continuously under your voice. Loop keeps it repeating; turn Loop off to play it once.'}
        {' '}The bed is mixed in after your effects, so other effects don't touch it.
      </p>
    </div>
  );
}