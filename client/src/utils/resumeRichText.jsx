import React from 'react';

export const BULLET_STYLE_OPTIONS = [
  { id: 'disc', label: 'Round (•)', symbol: '•' },
  { id: 'circle', label: 'Circle (◦)', symbol: '◦' },
  { id: 'square', label: 'Square (▪)', symbol: '▪' },
  { id: 'arrow', label: 'Arrow (▸)', symbol: '▸' },
  { id: 'dash', label: 'Dash (–)', symbol: '–' },
  { id: 'none', label: 'None', symbol: '' },
];

export const getBulletSymbol = (styleId = 'disc') => {
  const found = BULLET_STYLE_OPTIONS.find((b) => b.id === styleId);
  return found ? found.symbol : '•';
};

/**
 * Safely renders **bold**, __underline__, and *italic* markers as React elements.
 * Avoids dangerouslySetInnerHTML completely.
 */
export const renderFormattedText = (input = '') => {
  const text = String(input || '');
  if (!text) return null;

  const tokenRegex = /(\*\*[^*]+\*\*|__[^_]+__|\*[^*]+\*)/g;
  const parts = text.split(tokenRegex);

  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return <strong key={idx} className="font-bold">{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith('__') && part.endsWith('__') && part.length > 4) {
      return <u key={idx}>{part.slice(2, -2)}</u>;
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return <em key={idx} className="italic">{part.slice(1, -1)}</em>;
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
};

/**
 * Wrap the currently selected range inside a textarea with a markdown marker (**, *, __).
 */
export const wrapTextareaSelection = (textareaEl, currentValue = '', marker = '**', onUpdate) => {
  if (!textareaEl) {
    onUpdate(`${currentValue}${marker}text${marker}`);
    return;
  }
  const start = textareaEl.selectionStart ?? currentValue.length;
  const end = textareaEl.selectionEnd ?? currentValue.length;
  const selected = currentValue.slice(start, end) || 'text';
  const before = currentValue.slice(0, start);
  const after = currentValue.slice(end);

  const nextValue = `${before}${marker}${selected}${marker}${after}`;
  onUpdate(nextValue);

  requestAnimationFrame(() => {
    try {
      textareaEl.focus();
      textareaEl.setSelectionRange(start + marker.length, start + marker.length + selected.length);
    } catch (_) {
      // Ignore selection restore issues
    }
  });
};

