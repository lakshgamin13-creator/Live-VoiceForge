export default function ColorPickerRow({ label, value, onChange }) {
  // Accepts any CSS color (hex or rgba) in the text field; the swatch only works
  // for hex values (native color input requirement), but rgba can be typed freely.
  const isHex = typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value);
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-xs text-slate-400">{label}</span>
      <div className="flex items-center gap-2">
        <input
          type="color" value={isHex ? value : '#000000'}
          onChange={(e) => onChange(e.target.value)}
          className="w-8 h-8 rounded cursor-pointer border border-white/10 bg-transparent"
        />
        <input
          type="text" value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-24 text-xs bg-slate-900 border border-white/10 rounded px-2 py-1.5 text-slate-200 outline-none"
        />
      </div>
    </div>
  );
}