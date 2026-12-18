import React, { useState, useEffect } from 'react';
import { Button } from './ui/button';
import { Plus, Trash2, Edit3, ShieldAlert, Sparkles, BookOpen } from 'lucide-react';

interface KnowledgeItem {
  _id: string;
  title: string;
  hindiText: string;
  tamilMeaning: string;
  englishMeaning: string;
  pronunciationTamil: string;
  category: string;
  explanation: string;
  examples: string[];
  tags: string[];
  status: 'active' | 'inactive';
}

export const AiTrainingPanel: React.FC = () => {
  const [items, setItems] = useState<KnowledgeItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [showFormModal, setShowFormModal] = useState(false);

  // Form states
  const [title, setTitle] = useState('');
  const [hindiText, setHindiText] = useState('');
  const [tamilMeaning, setTamilMeaning] = useState('');
  const [englishMeaning, setEnglishMeaning] = useState('');
  const [pronunciationTamil, setPronunciationTamil] = useState('');
  const [category, setCategory] = useState('Greetings');
  const [explanation, setExplanation] = useState('');
  const [examplesInput, setExamplesInput] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [status, setStatus] = useState<'active' | 'inactive'>('active');
  const [editingId, setEditingId] = useState<string | null>(null);

  const fetchItems = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${import.meta.env.VITE_API_URL ?? (import.meta.env.PROD ? '' : 'http://localhost:4000')}/api/v1/ai-knowledge`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) setItems(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchItems();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !hindiText || !tamilMeaning || !englishMeaning) return;

    const payload = {
      title,
      hindiText,
      tamilMeaning,
      englishMeaning,
      pronunciationTamil,
      category,
      explanation,
      examples: examplesInput.split(',').map(s => s.trim()).filter(Boolean),
      tags: tagsInput.split(',').map(s => s.trim()).filter(Boolean),
      status
    };

    const token = localStorage.getItem('token');
    const url = editingId 
      ? `${import.meta.env.VITE_API_URL ?? (import.meta.env.PROD ? '' : 'http://localhost:4000')}/api/v1/ai-knowledge/${editingId}`
      : `${import.meta.env.VITE_API_URL ?? (import.meta.env.PROD ? '' : 'http://localhost:4000')}/api/v1/ai-knowledge`;
    const method = editingId ? 'PUT' : 'POST';

    try {
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        setTitle('');
        setHindiText('');
        setTamilMeaning('');
        setEnglishMeaning('');
        setPronunciationTamil('');
        setExplanation('');
        setExamplesInput('');
        setTagsInput('');
        setStatus('active');
        setEditingId(null);
        setShowFormModal(false);
        fetchItems();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this AI knowledge node?')) return;
    const token = localStorage.getItem('token');
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL ?? (import.meta.env.PROD ? '' : 'http://localhost:4000')}/api/v1/ai-knowledge/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) fetchItems();
    } catch (err) {
      console.error(err);
    }
  };

  const handleEdit = (item: KnowledgeItem) => {
    setEditingId(item._id);
    setTitle(item.title);
    setHindiText(item.hindiText);
    setTamilMeaning(item.tamilMeaning);
    setEnglishMeaning(item.englishMeaning);
    setPronunciationTamil(item.pronunciationTamil);
    setCategory(item.category);
    setExplanation(item.explanation);
    setExamplesInput(item.examples.join(', '));
    setTagsInput(item.tags.join(', '));
    setStatus(item.status);
    setShowFormModal(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-xl font-bold text-slate-800">AI Assistant Knowledge Training</h2>
          <p className="text-xs text-slate-500 mt-0.5">Train the Gemini doubt-solver by feeding direct Hindi-Tamil-English patterns.</p>
        </div>
        <Button 
          onClick={() => {
            setEditingId(null);
            setTitle('');
            setHindiText('');
            setTamilMeaning('');
            setEnglishMeaning('');
            setPronunciationTamil('');
            setExplanation('');
            setExamplesInput('');
            setTagsInput('');
            setShowFormModal(true);
          }} 
          className="bg-blue-600 hover:bg-blue-700 text-xs py-2 px-3 h-auto gap-1.5"
        >
          <Plus className="h-4 w-4" /> Add Training Data
        </Button>
      </div>

      {loading ? (
        <p className="text-xs text-slate-400 text-center py-12">Querying AI database records...</p>
      ) : items.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-xs text-slate-400">
          <ShieldAlert className="h-8 w-8 text-slate-300 mx-auto mb-2" /> No trained AI knowledge records found. Add one above!
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {items.map(item => (
            <div key={item._id} className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow">
              <div className="space-y-2">
                <div className="flex justify-between items-start">
                  <span className="bg-slate-100 text-slate-600 text-[9px] font-bold px-2 py-0.5 rounded">
                    {item.category}
                  </span>
                  <span className={`text-[9px] font-bold px-2 py-0.5 rounded ${
                    item.status === 'active' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                  }`}>
                    {item.status}
                  </span>
                </div>
                <h4 className="font-bold text-xs text-slate-800">{item.title}</h4>
                <div className="text-[11px] text-slate-500 space-y-1 font-sans bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                  <p><strong>Hindi:</strong> {item.hindiText}</p>
                  <p><strong>Tamil:</strong> {item.tamilMeaning} ({item.pronunciationTamil})</p>
                  <p><strong>English:</strong> {item.englishMeaning}</p>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-50 mt-3 flex justify-end gap-2">
                <Button onClick={() => handleEdit(item)} variant="outline" className="text-[10px] h-7 px-2.5 gap-1 border-blue-200 text-blue-600 hover:bg-blue-50">
                  <Edit3 className="h-3.5 w-3.5" /> Edit
                </Button>
                <Button onClick={() => handleDelete(item._id)} variant="outline" className="text-[10px] h-7 px-2.5 gap-1 border-red-200 text-red-600 hover:bg-red-50">
                  <Trash2 className="h-3.5 w-3.5" /> Delete
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Editor Modal */}
      {showFormModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full border border-slate-200 p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center pb-2 border-b border-slate-100">
              <h3 className="font-bold text-sm text-slate-800">{editingId ? 'Edit AI Knowledge' : 'Add AI Knowledge'}</h3>
              <button onClick={() => setShowFormModal(false)} className="text-slate-400 hover:text-slate-600 text-sm font-semibold">✕</button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block text-[10px] font-semibold text-slate-400 uppercase mb-1">Knowledge Title</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={e => setTitle(e.target.value)}
                  placeholder="e.g. Greeting: Welcome Swagat"
                  className="w-full border border-slate-200 rounded px-2.5 py-1.5 outline-none focus:border-blue-500"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-semibold text-slate-400 uppercase mb-1">Hindi Word/Sentence</label>
                  <input
                    type="text"
                    required
                    value={hindiText}
                    onChange={e => setHindiText(e.target.value)}
                    placeholder="आपका स्वागत है"
                    className="w-full border border-slate-200 rounded px-2.5 py-1.5 outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-slate-400 uppercase mb-1">Tamil Pronunciation</label>
                  <input
                    type="text"
                    required
                    value={pronunciationTamil}
                    onChange={e => setPronunciationTamil(e.target.value)}
                    placeholder="ஆப்கா ஸ்வாகத் ஹை"
                    className="w-full border border-slate-200 rounded px-2.5 py-1.5 outline-none focus:border-blue-500"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-semibold text-slate-400 uppercase mb-1">Tamil Meaning</label>
                  <input
                    type="text"
                    required
                    value={tamilMeaning}
                    onChange={e => setTamilMeaning(e.target.value)}
                    placeholder="உங்களை வரவேற்கிறோம்"
                    className="w-full border border-slate-200 rounded px-2.5 py-1.5 outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-slate-400 uppercase mb-1">English Meaning</label>
                  <input
                    type="text"
                    required
                    value={englishMeaning}
                    onChange={e => setEnglishMeaning(e.target.value)}
                    placeholder="You are welcome"
                    className="w-full border border-slate-200 rounded px-2.5 py-1.5 outline-none focus:border-blue-500"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-semibold text-slate-400 uppercase mb-1">Category</label>
                  <select
                    value={category}
                    onChange={e => setCategory(e.target.value)}
                    className="w-full border border-slate-200 rounded px-2 py-1.5 bg-white outline-none focus:border-blue-500"
                  >
                    <option value="Greetings">Greetings</option>
                    <option value="Daily words">Daily words</option>
                    <option value="Grammar">Grammar</option>
                    <option value="Speaking tips">Speaking tips</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-slate-400 uppercase mb-1">Status</label>
                  <select
                    value={status}
                    onChange={e => setStatus(e.target.value as 'active' | 'inactive')}
                    className="w-full border border-slate-200 rounded px-2 py-1.5 bg-white outline-none focus:border-blue-500"
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-slate-400 uppercase mb-1">Grammar / Explanation</label>
                <textarea
                  required
                  rows={2}
                  value={explanation}
                  onChange={e => setExplanation(e.target.value)}
                  placeholder="Explain structural noun usage..."
                  className="w-full border border-slate-200 rounded px-2.5 py-1.5 outline-none focus:border-blue-500 font-sans"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-semibold text-slate-400 uppercase mb-1">Example Sentences (comma separated)</label>
                  <input
                    type="text"
                    value={examplesInput}
                    onChange={e => setExamplesInput(e.target.value)}
                    placeholder="Ex 1, Ex 2"
                    className="w-full border border-slate-200 rounded px-2.5 py-1.5 outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-slate-400 uppercase mb-1">Tags (comma separated)</label>
                  <input
                    type="text"
                    value={tagsInput}
                    onChange={e => setTagsInput(e.target.value)}
                    placeholder="welcome, greeting, swagat"
                    className="w-full border border-slate-200 rounded px-2.5 py-1.5 outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100 flex justify-end gap-2">
                <Button type="button" onClick={() => setShowFormModal(false)} variant="outline" className="text-xs h-8">Cancel</Button>
                <Button type="submit" className="bg-blue-600 hover:bg-blue-700 text-xs py-2 h-8">Save Knowledge</Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
