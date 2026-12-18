import React, { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, Save, X, RefreshCw } from 'lucide-react';
import { Button } from './ui/button';

interface Question {
  _id?: string;
  level: number;
  questionText: string;
  options: string[];
  correctAnswer: string;
  hindiChar?: string;
  tamilMeaning?: string;
  englishMeaning?: string;
  points?: number;
  isActive?: boolean;
}

export const GamesManager: React.FC = () => {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [currentQuestion, setCurrentQuestion] = useState<Partial<Question>>({});
  const [activeLevel, setActiveLevel] = useState<number | 'all'>('all');

  const fetchQuestions = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const url = activeLevel === 'all' 
        ? `${import.meta.env.VITE_API_URL ?? (import.meta.env.PROD ? '' : 'http://localhost:4000')}/api/v1/games/questions`
        : `${import.meta.env.VITE_API_URL ?? (import.meta.env.PROD ? '' : 'http://localhost:4000')}/api/v1/games/questions?level=${activeLevel}`;
        
      const res = await fetch(url, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setQuestions(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchQuestions();
  }, [activeLevel]);

  const handleSeedDefaults = async () => {
    if (!confirm('Seed default games for levels 1 and 2?')) return;
    const defaults = [
      { level: 1, questionText: 'अ = ?', options: ['a', 'aa', 'i', 'u'], correctAnswer: 'a', isActive: true, points: 10 },
      { level: 1, questionText: 'आ = ?', options: ['aa', 'a', 'ee', 'o'], correctAnswer: 'aa', isActive: true, points: 10 },
      { level: 1, questionText: 'इ = ?', options: ['i', 'ee', 'u', 'oo'], correctAnswer: 'i', isActive: true, points: 10 },
      { level: 2, questionText: 'क = ?', options: ['ka', 'kha', 'ga', 'gha'], correctAnswer: 'ka', isActive: true, points: 10 },
      { level: 2, questionText: 'ख = ?', options: ['kha', 'ka', 'ga', 'gha'], correctAnswer: 'kha', isActive: true, points: 10 },
    ];
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      for (const q of defaults) {
        await fetch(`${import.meta.env.VITE_API_URL ?? (import.meta.env.PROD ? '' : 'http://localhost:4000')}/api/v1/games/questions`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
          body: JSON.stringify(q)
        });
      }
      fetchQuestions();
    } catch (err) {
      console.error(err);
      setLoading(false);
    }
  };

  const handleSave = async () => {
    try {
      const token = localStorage.getItem('token');
      const isUpdate = !!currentQuestion._id;
      const url = `${import.meta.env.VITE_API_URL ?? (import.meta.env.PROD ? '' : 'http://localhost:4000')}/api/v1/games/questions${isUpdate ? `/${currentQuestion._id}` : ''}`;
      
      const res = await fetch(url, {
        method: isUpdate ? 'PUT' : 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}` 
        },
        body: JSON.stringify(currentQuestion)
      });

      if (res.ok) {
        setIsEditing(false);
        setCurrentQuestion({});
        fetchQuestions();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this question?')) return;
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${import.meta.env.VITE_API_URL ?? (import.meta.env.PROD ? '' : 'http://localhost:4000')}/api/v1/games/questions/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        fetchQuestions();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const openEditor = (q?: Question) => {
    if (q) {
      setCurrentQuestion(q);
    } else {
      setCurrentQuestion({
        level: activeLevel === 'all' ? 1 : activeLevel,
        questionText: '',
        options: ['', '', '', ''],
        correctAnswer: '',
        isActive: true,
        points: 10
      });
    }
    setIsEditing(true);
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
      <div className="flex justify-between items-center mb-6 border-b border-slate-100 pb-4">
        <h2 className="text-lg font-bold text-slate-800">Games & Quizzes Manager</h2>
        <div className="flex gap-2">
          <select 
            value={activeLevel} 
            onChange={(e) => setActiveLevel(e.target.value === 'all' ? 'all' : Number(e.target.value))}
            className="border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-700"
          >
            <option value="all">All Levels</option>
            {[1,2,3,4,5,6,7,8,9,10].map(l => <option key={l} value={l}>Level {l}</option>)}
          </select>
          <Button onClick={fetchQuestions} variant="outline" className="h-9">
            <RefreshCw className="h-4 w-4" />
          </Button>
          <Button onClick={handleSeedDefaults} variant="outline" className="h-9 border-indigo-200 text-indigo-700 hover:bg-indigo-50">
            Seed Defaults
          </Button>
          <Button onClick={() => openEditor()} className="bg-indigo-600 hover:bg-indigo-700 h-9">
            <Plus className="h-4 w-4 mr-2" /> Add Question
          </Button>
        </div>
      </div>

      {isEditing ? (
        <div className="bg-slate-50 p-6 rounded-xl border border-slate-200 mb-6">
          <h3 className="font-bold text-slate-800 mb-4">{currentQuestion._id ? 'Edit Question' : 'New Question'}</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Level</label>
              <input 
                type="number" 
                value={currentQuestion.level || 1} 
                onChange={e => setCurrentQuestion({...currentQuestion, level: Number(e.target.value)})}
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Points/Gifts Value</label>
              <input 
                type="number" 
                value={currentQuestion.points || 10} 
                onChange={e => setCurrentQuestion({...currentQuestion, points: Number(e.target.value)})}
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-600 mb-1">Question Text</label>
              <input 
                type="text" 
                value={currentQuestion.questionText || ''} 
                onChange={e => setCurrentQuestion({...currentQuestion, questionText: e.target.value})}
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                placeholder="e.g. Translate 'Apple' to Hindi"
              />
            </div>
            
            {/* Options */}
            <div className="md:col-span-2 mt-2">
              <label className="block text-xs font-semibold text-slate-600 mb-2">Options (4 max)</label>
              <div className="grid grid-cols-2 gap-3">
                {[0, 1, 2, 3].map(idx => (
                  <input 
                    key={idx}
                    type="text"
                    value={currentQuestion.options?.[idx] || ''}
                    onChange={e => {
                      const newOpts = [...(currentQuestion.options || ['', '', '', ''])];
                      newOpts[idx] = e.target.value;
                      setCurrentQuestion({...currentQuestion, options: newOpts});
                    }}
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                    placeholder={`Option ${idx + 1}`}
                  />
                ))}
              </div>
            </div>

            <div className="md:col-span-2 mt-2">
              <label className="block text-xs font-semibold text-slate-600 mb-1">Correct Answer (must match one of the options exactly)</label>
              <input 
                type="text" 
                value={currentQuestion.correctAnswer || ''} 
                onChange={e => setCurrentQuestion({...currentQuestion, correctAnswer: e.target.value})}
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                placeholder="The correct option text"
              />
            </div>
          </div>
          
          <div className="flex gap-2 justify-end mt-6">
            <Button onClick={() => setIsEditing(false)} variant="outline">
              Cancel
            </Button>
            <Button onClick={handleSave} className="bg-indigo-600 hover:bg-indigo-700">
              <Save className="h-4 w-4 mr-2" /> Save Question
            </Button>
          </div>
        </div>
      ) : null}

      {!isEditing && (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-600">
            <thead className="text-xs text-slate-500 uppercase bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Level</th>
                <th className="px-4 py-3">Question</th>
                <th className="px-4 py-3">Options</th>
                <th className="px-4 py-3">Points</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={5} className="text-center py-8">Loading...</td></tr>
              ) : questions.length === 0 ? (
                <tr><td colSpan={5} className="text-center py-8">No questions found for this level.</td></tr>
              ) : (
                questions.map((q) => (
                  <tr key={q._id} className="border-b border-slate-100 hover:bg-slate-50">
                    <td className="px-4 py-3 font-bold text-slate-800 text-center w-16">
                      <span className="bg-indigo-100 text-indigo-700 px-2 py-1 rounded-md text-xs">{q.level}</span>
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-800">{q.questionText}</td>
                    <td className="px-4 py-3 text-xs text-slate-500">
                      {q.options?.join(', ')}
                      <br/>
                      <span className="text-emerald-600 font-semibold">Ans: {q.correctAnswer}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-amber-500 font-bold">{q.points || 10}</span>
                    </td>
                    <td className="px-4 py-3 text-right space-x-2 w-24">
                      <button onClick={() => openEditor(q)} className="text-blue-500 hover:text-blue-700 p-1">
                        <Edit2 className="h-4 w-4" />
                      </button>
                      <button onClick={() => q._id && handleDelete(q._id)} className="text-red-500 hover:text-red-700 p-1">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
