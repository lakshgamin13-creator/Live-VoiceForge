// Tiny pill showing the keyboard shortcut bound to a channel/effect index.
export default function KbdBadge({ label, title }) {
  if (!label) return null;
  return (
    <span
      title={title}
      className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-white/10 border border-white/15 text-slate-300 leading-none whitespace-nowrap shrink-0"
    >
      {label}
    </span>
  );
}