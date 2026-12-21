import React, { useState } from 'react';
import { Languages, ArrowRightLeft, Copy, Loader2, Volume2, Sparkles } from 'lucide-react';
import toast from 'react-hot-toast';
import { Button } from './ui/button';

const API = import.meta.env.VITE_API_URL ?? (import.meta.env.PROD ? '' : 'http://localhost:4000');

type Mode = {
  id: string;
  source: string;
  label: string;
  from: string;
  to: string;
  sample: string;
  icon: string;
};

const MODES: Mode[] = [
  { id: 'ta-hi', source: 'ta', label: 'Tamil → Hindi', from: 'தமிழ்', to: 'हिंदी', icon: 'த', sample: 'வணக்கம் நண்பா, எப்படி இருக்கிறாய்?' },
  { id: 'en-hi', source: 'en', label: 'English → Hindi', from: 'English', to: 'हिंदी', icon: 'A', sample: 'Hello friend, how are you? I want water.' },
  { id: 'mixed-hi', source: 'mixed', label: 'Tamil + English → Hindi', from: 'தமிழ் + English', to: 'हिंदी', icon: 'தA', sample: 'நான் school go to, book read செய்யிறேன்' },
  { id: 'hinglish-hi', source: 'hinglish', label: 'Hinglish → Hindi', from: 'Hinglish', to: 'हिंदी', icon: 'Hi', sample: 'mujhe paani chahiye, kya haal hai' },
  { id: 'hi-ta', source: 'hi', label: 'Hindi → Tamil', from: 'हिंदी', to: 'தமிழ்', icon: 'हि', sample: 'नमस्ते दोस्त, मुझे पानी चाहिए' },
];

export const TranslatorModule: React.FC = () => {
  const [mode, setMode] = useState<Mode>(MODES[0]);
  const [text, setText] = useState('');
  const [result, setResult] = useState('');
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(false);

  const translate = async () => {
    if (!text.trim()) {
      toast.error('Please type some text');
      return;
    }
    setLoading(true);
    setNote('');
    try {
      const res = await fetch(`${API}/api/v1/translate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('token')}` },
        body: JSON.stringify({ text, source: mode.source }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Translation failed');
      setResult(data.translated || '');
      if (data.note) setNote(data.note);
    } catch (err: any) {
      toast.error(err.message || 'Translation failed. Check server connection.');
    } finally {
      setLoading(false);
    }
  };

  const copyResult = () => {
    if (!result) return;
    navigator.clipboard.writeText(result).then(() => toast.success('Copied')).catch(() => toast.error('Copy failed'));
  };

  const speakResult = () => {
    if (!result || !('speechSynthesis' in window)) return;
    const u = new SpeechSynthesisUtterance(result);
    u.lang = mode.source === 'hi' ? 'ta-IN' : 'hi-IN';
    window.speechSynthesis.speak(u);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      <div className="bg-gradient-to-r from-orange-500 via-orange-400 to-emerald-500 rounded-2xl p-5 text-white">
        <h2 className="text-lg font-extrabold flex items-center gap-2"><Languages className="h-5 w-5" /> Translator</h2>
        <p className="text-xs text-white/90 mt-1">Translate Tamil, English, mixed Tamil + English, and Hinglish into Hindi. You can also translate Hindi into Tamil.</p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
        {MODES.map((m) => (
          <button
            key={m.id}
            onClick={() => { setMode(m); setResult(''); setNote(''); }}
            className={`text-left rounded-xl border-2 p-3 transition-all ${mode.id === m.id ? 'border-orange-400 bg-orange-50 shadow-sm' : 'border-slate-200 bg-white hover:border-orange-200'}`}
          >
            <div className="flex items-center gap-2">
              <span className="w-8 h-8 rounded-lg bg-slate-900 text-white text-xs font-black flex items-center justify-center">{m.icon}</span>
              <div>
                <p className="text-[11px] font-extrabold text-slate-800 leading-tight">{m.label}</p>
                <p className="text-[10px] text-slate-400">{m.from} to {m.to}</p>
              </div>
            </div>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase">{mode.from} input</span>
            <button onClick={() => { setText(mode.sample); setResult(''); }} className="text-[10px] font-bold text-orange-600 hover:underline flex items-center gap-1">
              <Sparkles className="h-3 w-3" /> Try example
            </button>
          </div>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={6}
            placeholder="Type or paste text here..."
            className="w-full text-sm border border-slate-200 rounded-xl p-3 outline-none focus:border-orange-400 resize-none"
          />
          <Button onClick={translate} disabled={loading} className="w-full bg-orange-500 hover:bg-orange-600 text-white text-xs h-10 gap-2">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRightLeft className="h-4 w-4" />}
            Translate to {mode.to}
          </Button>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase">{mode.to} output</span>
            <div className="flex gap-1">
              <button onClick={speakResult} disabled={!result} className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 disabled:opacity-40" title="Listen"><Volume2 className="h-3.5 w-3.5" /></button>
              <button onClick={copyResult} disabled={!result} className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 disabled:opacity-40" title="Copy"><Copy className="h-3.5 w-3.5" /></button>
            </div>
          </div>
          <div className="min-h-[168px] rounded-xl bg-emerald-50/60 border border-emerald-100 p-3 text-base leading-relaxed text-slate-800 whitespace-pre-wrap">
            {result || <span className="text-xs text-slate-400">Translation will show here.</span>}
          </div>
          {note && <p className="text-[10px] text-amber-700 bg-amber-50 border border-amber-200 rounded-lg p-2">{note}</p>}
        </div>
      </div>
    </div>
  );
};
