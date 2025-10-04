import { useEffect, useMemo, useRef, useState } from 'react';
import { Send, Bot, User, Loader2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { isDemoMode } from '../demo/config';
import { scriptedQA } from '../demo/data';

type Msg = { role: 'user' | 'assistant', content: string };

function matchScript(q: string): string | null {
  const lower = q.trim();
  for (const item of scriptedQA) {
    if (item.expect.some(r => r.test(lower))) return item.answer;
  }
  return null;
}

export function ChatPanel() {
  const [messages, setMessages] = useState<Msg[]>([
    { role: 'assistant', content: 'Hi! Ask me about your inbox — e.g. “24-hour summary”, “Where’s my package?”, “Meetings today?”, “Travel next week?”' },
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setTyping] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages, isTyping]);

  const send = async () => {
    const q = input.trim();
    if (!q) return;
    setMessages(m => [...m, { role: 'user', content: q }]);
    setInput('');
    setTyping(true);

    // Demo mode: scripted response with a small delay + typing feel
    if (isDemoMode) {
      // Little stage magic: brief hiccup then recovery on first summary ask
      try {
        const isSummary = /24.*hour|24h|last.*day/i.test(q);
        if (isSummary) {
          const { toast } = await import('sonner');
          toast('Network hiccup…', { description: 'Retrying automatically', cancel: { label: 'Details' } });
          await new Promise(r => setTimeout(r, 700));
          toast.success('Recovered', { description: 'Back online' });
        }
      } catch {}

      const answer = matchScript(q) ?? "I didn’t script that one 😅 Try: “24-hour summary”, “Where’s my package?”, “Meetings today?”, “Travel next week?”";
      const tokens = answer.split(' ');
      let out = '';
      for (let i = 0; i < tokens.length; i++) {
        await new Promise(r => setTimeout(r, Math.min(40 + Math.random()*30, 120)));
        out += (i ? ' ' : '') + tokens[i];
        if (i % 20 === 0 || i === tokens.length - 1) {
          setMessages(m => {
            const head = m.slice(0, -0);
            if (m[m.length-1]?.role === 'assistant' && (m[m.length-1] as any)._typing) {
              const cp = head.slice(0, -1);
              return [...cp, { role: 'assistant', content: out, _typing: true } as any];
            }
            return [...m, { role: 'assistant', content: out, _typing: true } as any];
          });
        }
      }
      setMessages(m => {
        const cp = [...m];
        const last = cp[cp.length-1] as any;
        if (last?._typing) cp[cp.length-1] = { role: 'assistant', content: last.content };
        return cp;
      });
      setTyping(false);
      return;
    }

    // Non-demo: you could POST to your /api/rag/query here
    await new Promise(r => setTimeout(r, 400));
    setMessages(m => [...m, { role: 'assistant', content: 'Live mode reply would go here.' }]);
    setTyping(false);
  };

  return (
    <Card className="h-[520px] flex flex-col shadow-lg rounded-2xl">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2">
          <Bot className="w-5 h-5" /> Inbox Copilot
          {isDemoMode && <span className="ml-2 text-xs px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">Demo</span>}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex-1 flex flex-col space-y-3 overflow-hidden">
        <div className="flex-1 overflow-y-auto space-y-3 pr-1">
          {messages.map((m, i) => (
            <div key={i} className={`flex ${m.role==='assistant'?'justify-start':'justify-end'}`}>
              <div className={`max-w-[80%] px-3 py-2 rounded-xl text-sm leading-relaxed whitespace-pre-wrap ${m.role==='assistant'?'bg-gray-100':'bg-blue-600 text-white'}`}>
                <div className="flex items-center gap-2 mb-1 opacity-70 text-xs">
                  {m.role==='assistant'? <Bot className="w-3 h-3" /> : <User className="w-3 h-3" />}
                  {m.role==='assistant' ? 'Assistant' : 'You'}
                </div>
                {m.content}
              </div>
            </div>
          ))}
          {isTyping && (
            <div className="flex items-center gap-2 text-gray-500 text-sm">
              <Loader2 className="w-4 h-4 animate-spin" />
              thinking…
            </div>
          )}
          <div ref={endRef} />
        </div>
        <div className="flex gap-2 pt-1">
          <Input
            value={input}
            onChange={e => setInput(e.target.value)}
            placeholder='Try: "24-hour summary"'
            onKeyDown={e => e.key === 'Enter' ? send() : null}
          />
          <Button onClick={send}><Send className="w-4 h-4" /></Button>
        </div>
      </CardContent>
    </Card>
  );
}
