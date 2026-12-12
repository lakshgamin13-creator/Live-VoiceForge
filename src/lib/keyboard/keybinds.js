// Keyboard-shortcut helpers for toggling voice channels and effects.

export const KEYBINDS_STORAGE_KEY = 'vf_keybinds';

// Default bindings: digits 1-9 toggle channels (mute), Alt+1-9 toggle effects
// on the currently selected channel.
export function defaultKeybinds() {
  const kb = {};
  for (let i = 0; i < 9; i++) kb[`ch:${i}`] = String(i + 1);
  for (let i = 0; i < 9; i++) kb[`fx:${i}`] = `Alt+${i + 1}`;
  return kb;
}

// Build a normalized, human-stable combo string from a KeyboardEvent.
// Order is always Ctrl + Alt + Shift + key.
export function normalizeEvent(e) {
  const parts = [];
  if (e.ctrlKey) parts.push('Ctrl');
  if (e.altKey) parts.push('Alt');
  if (e.shiftKey) parts.push('Shift');
  let key = e.key;
  if (key === ' ') key = 'Space';
  if (key === 'Escape') key = 'Esc';
  if (key.length === 1) key = key.toUpperCase();
  parts.push(key);
  return parts.join('+');
}

export function prettyLabel(combo) {
  if (!combo) return '—';
  return combo
    .replace('Ctrl', '⌃')
    .replace('Alt', '⌥')
    .replace('Shift', '⇧');
}

// Returns the display label for the key bound to a channel/effect index, or null.
export function bindingLabel(keybinds, type, index) {
  const combo = keybinds && keybinds[`${type}:${index}`];
  return combo ? prettyLabel(combo) : null;
}

// Returns true when focus is in a text-entry field that should swallow keypresses.
export function isTypingTarget(el) {
  if (!el) return false;
  if (el.isContentEditable) return true;
  const tag = el.tagName;
  if (tag === 'TEXTAREA') return true;
  if (tag === 'SELECT') return true;
  if (tag === 'INPUT') {
    const t = (el.type || '').toLowerCase();
    return ['text', 'number', 'search', 'password', 'email', 'url', 'tel', 'date', 'datetime-local', 'time'].includes(t);
  }
  return false;
}