import { useState } from 'react';

/** Shows a plain-text message with a button that copies it to the clipboard. */
export function CopyMessage({ label, text }: { label: string; text: string }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      alert('Copy failed. Select the text and copy it manually.');
    }
  };

  return (
    <div className="message">
      <pre>{text}</pre>
      <button type="button" onClick={copy}>{copied ? 'Copied ✓' : `Copy ${label} message`}</button>
    </div>
  );
}
