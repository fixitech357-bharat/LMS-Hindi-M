import React from 'react';

interface Note {
  title: string;
  category: string;
  difficulty: string;
  hindiText?: string;
  tamilMeaning?: string;
  englishMeaning?: string;
  pronunciationTamil?: string;
  explanation?: string;
  exampleSentence?: string;
  practiceQuestion?: string;
  quizQuestion?: string;
  quizOptions?: string[];
  quizAnswer?: string;
}

interface PrintableNoteProps {
  note: Note;
}

export const PrintableNote: React.FC<PrintableNoteProps> = ({ note }) => {
  const todayStr = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  return (
    <div className="print-only p-8 bg-white text-slate-900 border-2 border-slate-300 max-w-4xl mx-auto space-y-6 font-sans">
      <div className="flex justify-between items-center pb-4 border-b-2 border-slate-300">
        <div>
          <h2 className="text-xl font-black tracking-wide text-slate-900">QUICK HINDI LEARNING ACADEMY</h2>
          <p className="text-[10px] text-slate-500 uppercase tracking-widest mt-0.5">Syllabus Study & Vocabulary Sheet</p>
        </div>
        <div className="text-right">
          <p className="text-xs font-bold text-slate-700">Level: {note.difficulty}</p>
          <p className="text-[10px] text-slate-400">Date: {todayStr}</p>
        </div>
      </div>

      <div className="space-y-2">
        <span className="inline-block bg-slate-100 text-slate-800 text-[10px] font-black px-2.5 py-0.5 rounded border border-slate-200">
          {note.category.toUpperCase()}
        </span>
        <h1 className="text-2xl font-bold text-slate-955">{note.title}</h1>
      </div>

      {note.hindiText && (
        <div className="bg-slate-50 p-6 rounded-xl border border-slate-300 text-center space-y-2">
          <p className="text-3xl font-black text-slate-900 tracking-wide">{note.hindiText}</p>
          <p className="text-xs text-slate-500">Phonetic Tamil Pronunciation: <strong className="text-slate-800">{note.pronunciationTamil}</strong></p>
          <div className="grid grid-cols-2 gap-4 pt-4 border-t border-slate-200 text-sm">
            <div>
              <p className="text-[10px] text-slate-400 uppercase tracking-widest font-bold">Tamil Meaning</p>
              <p className="font-extrabold text-slate-800">{note.tamilMeaning}</p>
            </div>
            <div>
              <p className="text-[10px] text-slate-400 uppercase tracking-widest font-bold">English Meaning</p>
              <p className="font-extrabold text-slate-800">{note.englishMeaning}</p>
            </div>
          </div>
        </div>
      )}

      {note.explanation && (
        <div className="space-y-2 text-xs">
          <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Grammar Notes & Explanations</h4>
          <p className="text-slate-700 leading-relaxed font-serif whitespace-pre-line">{note.explanation}</p>
        </div>
      )}

      {note.exampleSentence && (
        <div className="space-y-2 text-xs">
          <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Example Usage Sentence</h4>
          <p className="p-3 bg-slate-50 rounded-lg border border-slate-200 italic text-slate-800">
            "{note.exampleSentence}"
          </p>
        </div>
      )}

      {note.practiceQuestion && (
        <div className="space-y-2 text-xs">
          <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Practice Exercise Tasks</h4>
          <p className="p-3 bg-blue-50/50 rounded-lg border border-blue-200 text-blue-900 font-medium">
            {note.practiceQuestion}
          </p>
        </div>
      )}

      {note.quizQuestion && (
        <div className="space-y-3 text-xs pt-4 border-t border-slate-200">
          <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Assessment MCQs</h4>
          <p className="font-bold text-slate-800">Q: {note.quizQuestion}</p>
          <div className="grid grid-cols-2 gap-2">
            {note.quizOptions?.map((opt, i) => (
              <div key={i} className="p-2 border border-slate-200 rounded text-slate-600 bg-white">
                [ ] {opt}
              </div>
            ))}
          </div>
          <div className="p-3 bg-emerald-50 rounded-lg border border-emerald-200 text-emerald-800 mt-2">
            <strong>Correct Answer:</strong> {note.quizAnswer}
          </div>
        </div>
      )}

      <div className="pt-6 border-t border-slate-200 flex justify-between items-center text-[10px] text-slate-400 font-sans">
        <p>Verified Credentials ID: CERT-HINDI-STUDY-A4</p>
        <p>© Quick Hindi Learning Academy</p>
      </div>
    </div>
  );
};
