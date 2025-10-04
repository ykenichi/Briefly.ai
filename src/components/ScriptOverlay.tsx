import { useEffect, useState } from 'react';
import { isDemoMode } from '../demo/config';
import { scriptedQA } from '../demo/data';
import { Card } from './ui/card';

export function ScriptOverlay() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'p') setVisible(v => !v);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  if (!isDemoMode || !visible) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 pointer-events-none">
      <div className="pointer-events-auto bg-black/80 text-white rounded-xl p-4 w-[420px] shadow-2xl">
        <div className="mb-2 text-sm opacity-80">Presenter notes (press “P” to toggle)</div>
        <ol className="space-y-2 text-sm">
          <li>1) Ask: “Give me a 24-hour summary.”</li>
          <li>2) Ask: “Where’s my package from Lunar Labs?”</li>
          <li>3) Ask: “Any meetings this afternoon?”</li>
          <li>4) Ask: “What’s my SF travel plan next week?”</li>
          <li>5) Ask: “Anything else before we wrap?”</li>
        </ol>
        <div className="mt-3 text-xs opacity-70">These map to scripted responses in <code>src/demo/data.ts</code>.</div>
      </div>
    </div>
  );
}
