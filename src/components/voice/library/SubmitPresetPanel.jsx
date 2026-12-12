import { useState } from 'react';
import { Upload, FileJson, CheckCircle2, Loader2, Share2 } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { validatePresetConfig } from '@/lib/audio/presetValidation';

export default function SubmitPresetPanel({ currentConfig, onSubmitted }) {
  const [name, setName] = useState('');
  const [source, setSource] = useState('current');
  const [uploaded, setUploaded] = useState(null);
  const [fileName, setFileName] = useState('');
  const [fileError, setFileError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [success, setSuccess] = useState('');

  const activeConfig = source === 'upload' ? uploaded : currentConfig;
  const validation = activeConfig
    ? validatePresetConfig(activeConfig)
    : { ok: false, errors: ['Choose a preset to submit.'], config: null };
  const preview = validation.config;
  const channelCount = preview?.channels?.length || 0;
  const effectCount = (preview?.channels || []).reduce(
    (total, channel) => total + (channel.effects?.length || 0),
    0,
  );
  const canSubmit = validation.ok && name.trim().length > 0 && name.trim().length <= 60 && !submitting;

  const handleFile = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setFileName(file.name);
    setFileError('');
    setSubmitError('');
    setSuccess('');
    try {
      const parsed = JSON.parse(await file.text());
      const result = validatePresetConfig(parsed);
      setUploaded(parsed);
      if (!result.ok) setFileError('This file is not a valid preset.');
    } catch (e) {
      setUploaded(null);
      setFileError('Could not read this JSON file.');
    }
  };

  const submit = async () => {
    if (!canSubmit) return;
    setSubmitting(true);
    setSubmitError('');
    setSuccess('');
    try {
      const res = await base44.functions.invoke('sharePreset', {
        name: name.trim(),
        preset: validation.config,
      });
      if (res.data?.error) {
        setSubmitError(res.data.error);
        return;
      }
      setSuccess('Preset submitted to the library.');
      setName('');
      setUploaded(null);
      setFileName('');
      setFileError('');
      setSource('current');
      onSubmitted?.();
    } catch (e) {
      setSubmitError(e?.response?.data?.error || 'Could not submit this preset.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="rounded-lg border border-fuchsia-500/20 bg-white/5 p-3 space-y-3">
      <div className="flex items-center gap-2 text-xs font-semibold text-fuchsia-300">
        <Share2 size={13} /> Submit a preset
      </div>
      <p className="text-[11px] text-slate-500">
        Name your preset and submit your current channel configuration, or upload a preset JSON file.
      </p>

      <div className="grid grid-cols-2 gap-1.5">
        <button
          onClick={() => { setSource('current'); setSubmitError(''); setSuccess(''); }}
          className={`px-2 py-1.5 rounded-md text-xs border ${
            source === 'current'
              ? 'bg-fuchsia-500/20 border-fuchsia-500/30 text-fuchsia-300'
              : 'bg-white/5 border-white/10 text-slate-400 hover:bg-white/10'
          }`}
        >
          Current setup
        </button>
        <button
          onClick={() => { setSource('upload'); setSubmitError(''); setSuccess(''); }}
          className={`px-2 py-1.5 rounded-md text-xs border ${
            source === 'upload'
              ? 'bg-fuchsia-500/20 border-fuchsia-500/30 text-fuchsia-300'
              : 'bg-white/5 border-white/10 text-slate-400 hover:bg-white/10'
          }`}
        >
          Upload JSON
        </button>
      </div>

      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        maxLength={60}
        placeholder="Preset name"
        className="w-full text-xs bg-slate-900 border border-white/10 rounded px-2 py-1.5 text-slate-200 outline-none placeholder:text-slate-600"
      />

      {source === 'upload' && (
        <div className="space-y-2">
          <label className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-md border border-dashed border-white/20 text-xs text-slate-300 hover:bg-white/5 cursor-pointer">
            <Upload size={14} className="text-fuchsia-300" />
            {fileName || 'Choose a preset JSON file'}
            <input type="file" accept=".json,application/json" className="hidden" onChange={handleFile} />
          </label>
          {fileError && <p className="text-[11px] text-red-400">{fileError}</p>}
        </div>
      )}

      {preview && (
        <p className="text-[11px] text-slate-400 flex items-center gap-1.5">
          <FileJson size={12} className="text-slate-500" />
          {channelCount} channel{channelCount === 1 ? '' : 's'} · {effectCount} effect{effectCount === 1 ? '' : 's'}
        </p>
      )}

      {validation.errors.length > 0 && (
        <ul className="text-[11px] text-red-400 space-y-0.5">
          {validation.errors.slice(0, 5).map((error) => (
            <li key={error}>• {error}</li>
          ))}
          {validation.errors.length > 5 && <li>• +{validation.errors.length - 5} more</li>}
        </ul>
      )}

      {validation.ok && activeConfig && (
        <p className="text-[11px] text-emerald-300 flex items-center gap-1">
          <CheckCircle2 size={12} /> Structure looks complete.
        </p>
      )}

      {submitError && <p className="text-[11px] text-red-400">{submitError}</p>}
      {success && <p className="text-[11px] text-emerald-300">{success}</p>}

      <button
        onClick={submit}
        disabled={!canSubmit}
        className="w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-md text-xs bg-fuchsia-500/20 border border-fuchsia-500/30 text-fuchsia-300 hover:bg-fuchsia-500/30 disabled:opacity-40 disabled:cursor-not-allowed"
      >
        {submitting ? <Loader2 size={13} className="animate-spin" /> : <Share2 size={13} />}
        Submit to library
      </button>
    </div>
  );
}