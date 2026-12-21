import React, { useMemo, useState } from 'react';
import { CheckCircle2, ChevronLeft, Lightbulb, Search, Sparkles } from 'lucide-react';
import type { BookSection } from '../data/book';

interface Props {
  section: BookSection;
  completed: boolean;
  onBack: () => void;
  onComplete: () => void;
}

export const BookLesson: React.FC<Props> = ({ section, completed, onBack, onComplete }) => {
  const [query, setQuery] = useState('');
  const [cat, setCat] = useState('All');
  const [openCard, setOpenCard] = useState<number | null>(null);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [submitted, setSubmitted] = useState(false);

  const cards = section.cards || [];
  const cats = useMemo(() => ['All', ...Array.from(new Set(cards.map((c) => c.cat || 'Words')))], [cards]);
  const filtered = cards.filter((c) => {
    if (cat !== 'All' && (c.cat || 'Words') !== cat) return false;
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return [c.hindi, c.tamil, c.roman, c.english].some((v) => (v || '').toLowerCase().includes(q) || (v || '').includes(query));
  });

  const correct = section.quiz.filter((q, i) => answers[i] === q.answer).length;
  const quizDone = submitted && correct === section.quiz.length;

  const markComplete = () => {
    if (!quizDone) return;
    onComplete();
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12">
      <div className="flex items-center gap-3">
        <button onClick={onBack} className="flex items-center gap-1.5 px-3 py-1.5 hover:bg-slate-100 rounded-lg text-slate-700 font-semibold text-xs border border-slate-200 bg-white shadow-sm">
          <ChevronLeft className="h-4 w-4" /> Back
        </button>
        <span className="text-[11px] font-bold text-orange-600 bg-orange-50 border border-orange-100 px-2.5 py-1 rounded-full">Hindi Through Tamil • Book Section</span>
      </div>

      <div className="rounded-2xl bg-gradient-to-br from-orange-500 via-amber-500 to-emerald-500 p-6 sm:p-8 text-white shadow-lg">
        <div className="flex items-start gap-4">
          <span className="text-4xl sm:text-5xl leading-none">{section.icon}</span>
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold leading-snug">{section.title}</h2>
            <p className="text-[11px] sm:text-xs font-semibold text-white/85 mt-1">{section.subtitle}</p>
            <p className="text-xs sm:text-sm text-white/95 mt-3 leading-relaxed max-w-3xl">{section.intro}</p>
          </div>
        </div>
      </div>

      {section.layout === 'letters' && (section.groups || []).map((group, gi) => (
        <div key={gi} className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
          <div>
            <h3 className="text-sm font-extrabold text-slate-800">{group.title}</h3>
            {group.note && <p className="text-[11px] text-slate-500 mt-0.5">{group.note}</p>}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
            {group.items.map((item, i) => (
              <button
                key={i}
                onClick={() => setOpenCard(openCard === gi * 100 + i ? null : gi * 100 + i)}
                className="text-left rounded-xl border border-slate-200 bg-gradient-to-b from-orange-50/70 to-white p-3 hover:border-orange-300 hover:shadow-md transition-all"
              >
                <div className="flex items-baseline justify-between">
                  <span className="text-3xl font-extrabold text-orange-600 leading-none" style={{ fontFamily: "'Noto Sans Devanagari', 'Mangal', sans-serif" }}>{item.hindi}</span>
                  <span className="text-sm font-bold text-emerald-700">{item.tamil}</span>
                </div>
                {item.roman && <p className="text-[10px] font-semibold text-slate-400 mt-1">{item.roman}</p>}
                {openCard === gi * 100 + i ? (
                  <div className="mt-2 pt-2 border-t border-slate-100">
                    <p className="text-[11px] font-bold text-slate-700">{item.example}</p>
                    <p className="text-[10px] text-slate-500">{item.exampleTamil}</p>
                  </div>
                ) : (
                  <p className="text-[10px] text-slate-400 mt-2">Tap for example</p>
                )}
              </button>
            ))}
          </div>
        </div>
      ))}

      {(section.layout === 'words' || section.layout === 'sentences') && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 flex flex-col sm:flex-row gap-3 sm:items-center">
            <div className="relative flex-1">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search Hindi, Tamil or English..."
                className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-200 outline-none focus:border-orange-400"
              />
            </div>
            <div className="flex flex-wrap gap-1.5">
              {cats.map((c) => (
                <button
                  key={c}
                  onClick={() => setCat(c)}
                  className={`text-[10px] font-bold px-2.5 py-1.5 rounded-full border transition-colors ${cat === c ? 'bg-orange-500 text-white border-orange-500' : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-orange-50'}`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {filtered.map((c, i) => (
              <div key={i} className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 hover:border-emerald-300 transition-colors">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-lg font-extrabold text-orange-600 leading-snug" style={{ fontFamily: "'Noto Sans Devanagari', 'Mangal', sans-serif" }}>{c.hindi}</p>
                  {c.cat && <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 shrink-0">{c.cat}</span>}
                </div>
                <p className="text-sm font-bold text-emerald-700 mt-1">{c.tamil}</p>
                {c.roman && <p className="text-[11px] text-slate-500 mt-0.5">{c.roman}</p>}
                {c.english && <p className="text-[11px] text-slate-400 mt-0.5">{c.english}</p>}
              </div>
            ))}
            {filtered.length === 0 && <p className="text-xs text-slate-400 col-span-full">No match. Try another word.</p>}
          </div>
        </div>
      )}

      {section.layout === 'grammar' && (section.tables || []).map((t, ti) => (
        <div key={ti} className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <h3 className="text-sm font-extrabold text-slate-800 px-5 pt-4 pb-2">{t.title}</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500">
                <tr>{t.headers.map((h, hi) => <th key={hi} className="px-4 py-2 font-bold whitespace-nowrap">{h}</th>)}</tr>
              </thead>
              <tbody>
                {t.rows.map((row, ri) => (
                  <tr key={ri} className="border-t border-slate-100 hover:bg-orange-50/40">
                    {row.map((cell, ci) => (
                      <td key={ci} className={`px-4 py-2 text-slate-700 ${ci === 0 ? 'font-bold text-orange-600 whitespace-nowrap' : ''}`}>{cell}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ))}

      {(section.tips || []).length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex gap-3">
          <Lightbulb className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="text-xs font-extrabold text-amber-800">Study tips</p>
            {section.tips!.map((tip, i) => <p key={i} className="text-[11px] text-amber-900/80 leading-relaxed">• {tip}</p>)}
          </div>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
        <h3 className="text-sm font-extrabold text-slate-800 flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-orange-500" /> Quick quiz ({section.quiz.length} questions)
        </h3>
        {section.quiz.map((q, qi) => (
          <div key={qi} className="rounded-xl border border-slate-100 bg-slate-50/60 p-4 space-y-2">
            <p className="text-xs font-bold text-slate-800">{qi + 1}. {q.q}</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {q.options.map((opt, oi) => {
                const picked = answers[qi] === oi;
                const isRight = submitted && oi === q.answer;
                const isWrong = submitted && picked && oi !== q.answer;
                return (
                  <button
                    key={oi}
                    disabled={submitted}
                    onClick={() => setAnswers((a) => ({ ...a, [qi]: oi }))}
                    className={`text-left text-xs px-3 py-2 rounded-lg border transition-colors ${
                      isRight ? 'bg-emerald-50 border-emerald-400 text-emerald-800 font-bold'
                        : isWrong ? 'bg-red-50 border-red-300 text-red-700'
                          : picked ? 'bg-orange-50 border-orange-400 text-orange-800 font-semibold'
                            : 'bg-white border-slate-200 text-slate-600 hover:border-orange-300'
                    }`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
        {!submitted ? (
          <button
            onClick={() => setSubmitted(true)}
            disabled={Object.keys(answers).length < section.quiz.length}
            className="w-full py-2.5 rounded-lg text-xs font-bold bg-slate-900 text-white hover:bg-slate-800 disabled:bg-slate-200 disabled:text-slate-400"
          >
            Check answers
          </button>
        ) : (
          <div className={`p-3 rounded-xl text-center text-xs font-bold border ${quizDone ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-amber-50 border-amber-200 text-amber-800'}`}>
            Score: {correct} / {section.quiz.length} {quizDone ? '– Great job!' : '– Try again to complete this section.'}
            {!quizDone && (
              <button
                onClick={() => { setAnswers({}); setSubmitted(false); }}
                className="block mx-auto mt-1 text-[11px] text-orange-600 underline"
              >
                Retry quiz
              </button>
            )}
          </div>
        )}
        <button
          onClick={markComplete}
          disabled={completed || !quizDone}
          className={`w-full py-2.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 ${
            completed ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
              : quizDone ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                : 'bg-slate-100 text-slate-400 border border-slate-200'
          }`}
        >
          <CheckCircle2 className="h-4 w-4" /> {completed ? 'Section completed' : 'Mark section as complete'}
        </button>
      </div>
    </div>
  );
};
