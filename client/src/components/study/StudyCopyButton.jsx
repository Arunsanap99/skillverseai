import React from 'react';
import { Copy } from 'lucide-react';
import { toast } from 'sonner';

export function StudyCopyButton({ text, label = 'Copy reply' }) {
  return <button type="button" aria-label={label} title={label}
    className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium normal-case tracking-normal hover:bg-indigo-400/15"
    onClick={async () => {
      try {
        await navigator.clipboard.writeText(text);
        toast.success('Copied');
      } catch {
        toast.error('Clipboard unavailable. Select the text to copy it.');
      }
    }}>
    <Copy size={14} /> Copy
  </button>;
}
