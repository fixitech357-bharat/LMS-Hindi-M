import React, { useState, useEffect } from 'react';
import { Button } from './ui/button';
import { BookOpen, Plus, Trash2, Edit3, Eye, FileText, CheckCircle2, Heart, Bookmark, Search, Sparkles, Send, Download, Printer, Camera, X, Upload, AlertCircle, Loader2 } from 'lucide-react';
import { PrintableNote } from './PrintableNote';

interface Note {
  _id: string;
  title: string;
  description: string;
  imageUrl?: string;
  category: string;
  difficulty: string;
  createdBy: string;
  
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
  likesCount?: number;
  bookmarksCount?: number;
}

interface NotesCrudProps {
  isManageable: boolean;
}

export const NotesCrud: React.FC<NotesCrudProps> = ({ isManageable }) => {
  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedDifficulty, setSelectedDifficulty] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');

  // Form states
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [imagePublicId, setImagePublicId] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<'idle' | 'uploading' | 'done' | 'error'>('idle');
  const [uploadError, setUploadError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [category, setCategory] = useState('Hindi Basics');
  const [difficulty, setDifficulty] = useState('Beginner');
  
  const [hindiText, setHindiText] = useState('');
  const [tamilMeaning, setTamilMeaning] = useState('');
  const [englishMeaning, setEnglishMeaning] = useState('');
  const [pronunciationTamil, setPronunciationTamil] = useState('');
  const [explanation, setExplanation] = useState('');
  const [exampleSentence, setExampleSentence] = useState('');
  const [practiceQuestion, setPracticeQuestion] = useState('');
  const [quizQuestion, setQuizQuestion] = useState('');
  const [quizOptionsInput, setQuizOptionsInput] = useState('');
  const [quizAnswer, setQuizAnswer] = useState('');
  
  const [editingId, setEditingId] = useState<string | null>(null);
  
  // Viewer states
  const [activeNote, setActiveNote] = useState<Note | null>(null);
  const [selectedQuizOpt, setSelectedQuizOpt] = useState<string | null>(null);
  const [quizChecked, setQuizChecked] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);

  // Modal AI chatbot states
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiReplies, setAiReplies] = useState<Array<{ role: 'user' | 'assistant'; text: string }>>([]);
  const [aiLoading, setAiLoading] = useState(false);

  // Student progress tracker states
  const [readNotes, setReadNotes] = useState<string[]>([]);

  const categories = [
    'Hindi Basics', 'Daily Words', 'Grammar Basics', 
    'Speaking Practice', 'Common Sentences', 'Quiz Preparation', 'Revision Notes'
  ];

  const fetchNotes = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${import.meta.env.VITE_API_URL ?? (import.meta.env.PROD ? '' : 'http://localhost:4000')}/api/v1/notes`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) setNotes(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotes();
  }, []);

  useEffect(() => {
    if (activeNote) {
      setAiReplies([
        { role: 'assistant', text: `Ask me anything about "${activeNote.title}". I am trained strictly on this vocabulary detail card.` }
      ]);
      setSelectedQuizOpt(null);
      setQuizChecked(false);
    }
  }, [activeNote]);

  const ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
  const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setUploadError('');
    if (!file) return;

    if (!ALLOWED_TYPES.includes(file.type)) {
      setUploadError('Unsupported format. Please use JPG, PNG, or WEBP.');
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      setUploadError('Image too large. Max file size is 5MB.');
      return;
    }

    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
    setUploadProgress('idle');
  };

  const handleRemoveImage = () => {
    setImageFile(null);
    setImagePreview(null);
    setImageUrl('');
    setImagePublicId('');
    setUploadProgress('idle');
    setUploadError('');
  };

  const uploadImageToServer = async (): Promise<string> => {
    if (!imageFile) return imageUrl; // If no new file, keep existing URL
    setUploadProgress('uploading');
    const token = localStorage.getItem('token');
    const formData = new FormData();
    formData.append('file', imageFile);
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL ?? (import.meta.env.PROD ? '' : 'http://localhost:4000')}/api/v1/media/upload`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
        body: formData
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Upload failed');
      setImagePublicId(data.publicId || '');
      setUploadProgress('done');
      return data.url || '';
    } catch (err: any) {
      setUploadProgress('error');
      setUploadError(err.message || 'Image upload failed');
      throw err;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !description) return;
    setSuccessMsg('');

    let finalImageUrl = imageUrl;
    try {
      finalImageUrl = await uploadImageToServer();
    } catch {
      return; // Abort if upload fails
    }

    const payload = {
      title, description, imageUrl: finalImageUrl, category, difficulty,
      hindiText, tamilMeaning, englishMeaning, pronunciationTamil, explanation, exampleSentence,
      practiceQuestion, quizQuestion, 
      quizOptions: quizOptionsInput.split(',').map(s => s.trim()).filter(Boolean),
      quizAnswer
    };

    const token = localStorage.getItem('token');
    const url = editingId 
      ? `${import.meta.env.VITE_API_URL ?? (import.meta.env.PROD ? '' : 'http://localhost:4000')}/api/v1/notes/${editingId}`
      : `${import.meta.env.VITE_API_URL ?? (import.meta.env.PROD ? '' : 'http://localhost:4000')}/api/v1/notes`;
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
        setDescription('');
        setImageUrl('');
        setImagePublicId('');
        setImageFile(null);
        setImagePreview(null);
        setUploadProgress('idle');
        setHindiText('');
        setTamilMeaning('');
        setEnglishMeaning('');
        setPronunciationTamil('');
        setExplanation('');
        setExampleSentence('');
        setPracticeQuestion('');
        setQuizQuestion('');
        setQuizOptionsInput('');
        setQuizAnswer('');
        setEditingId(null);
        setSuccessMsg(editingId ? 'Note updated successfully!' : 'Note created successfully!');
        setTimeout(() => setSuccessMsg(''), 3000);
        fetchNotes();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this study note?')) return;
    const token = localStorage.getItem('token');
    try {
      // Find the note to get publicId for Cloudinary cleanup
      const noteToDelete = notes.find(n => n._id === id);
      const res = await fetch(`${import.meta.env.VITE_API_URL ?? (import.meta.env.PROD ? '' : 'http://localhost:4000')}/api/v1/notes/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        // Clean up Cloudinary image if publicId stored
        if (noteToDelete && (noteToDelete as any).imagePublicId) {
          fetch(`${import.meta.env.VITE_API_URL ?? (import.meta.env.PROD ? '' : 'http://localhost:4000')}/api/v1/media/delete/${encodeURIComponent((noteToDelete as any).imagePublicId)}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${token}` }
          }).catch(() => {});
        }
        fetchNotes();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleEdit = (note: Note) => {
    setEditingId(note._id);
    setTitle(note.title);
    setDescription(note.description);
    setImageUrl(note.imageUrl || '');
    setImagePublicId((note as any).imagePublicId || '');
    // Show existing image as preview
    setImagePreview(note.imageUrl || null);
    setImageFile(null); // No new file selected yet
    setUploadProgress('idle');
    setUploadError('');
    setCategory(note.category);
    setDifficulty(note.difficulty);
    
    setHindiText(note.hindiText || '');
    setTamilMeaning(note.tamilMeaning || '');
    setEnglishMeaning(note.englishMeaning || '');
    setPronunciationTamil(note.pronunciationTamil || '');
    setExplanation(note.explanation || '');
    setExampleSentence(note.exampleSentence || '');
    setPracticeQuestion(note.practiceQuestion || '');
    setQuizQuestion(note.quizQuestion || '');
    setQuizOptionsInput(note.quizOptions?.join(', ') || '');
    setQuizAnswer(note.quizAnswer || '');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLike = async (id: string) => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${import.meta.env.VITE_API_URL ?? (import.meta.env.PROD ? '' : 'http://localhost:4000')}/api/v1/notes/${id}/like`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) fetchNotes();
    } catch (err) {
      console.error(err);
    }
  };

  const handleBookmark = async (id: string) => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${import.meta.env.VITE_API_URL ?? (import.meta.env.PROD ? '' : 'http://localhost:4000')}/api/v1/notes/${id}/bookmark`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        fetchNotes();
        alert('Vocabulary card bookmarked successfully.');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const toggleReadProgress = (id: string) => {
    if (readNotes.includes(id)) {
      setReadNotes(readNotes.filter(nId => nId !== id));
    } else {
      setReadNotes([...readNotes, id]);
    }
  };

  const handleAiSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiPrompt.trim() || !activeNote) return;

    const userMsg = aiPrompt;
    setAiReplies(prev => [...prev, { role: 'user', text: userMsg }]);
    setAiPrompt('');
    setAiLoading(true);

    setTimeout(() => {
      let replyText = `I couldn't find this in the trained AI Knowledge Base. Would you like to ask your tutor?`;
      const lower = userMsg.toLowerCase();
      if (lower.includes('meaning') || lower.includes('tamil') || lower.includes('english')) {
        replyText = `According to this card details:\n* Hindi: ${activeNote.hindiText}\n* Tamil: ${activeNote.tamilMeaning} (${activeNote.pronunciationTamil})\n* English: ${activeNote.englishMeaning}`;
      } else if (lower.includes('example') || lower.includes('sentence')) {
        replyText = `Here is an example usage sentence:\n${activeNote.exampleSentence || 'None provided.'}`;
      } else if (lower.includes('rule') || lower.includes('grammar') || lower.includes('explanation')) {
        replyText = `Grammar Notes:\n${activeNote.explanation || 'None provided.'}`;
      }

      setAiReplies(prev => [...prev, { role: 'assistant', text: replyText }]);
      setAiLoading(false);
    }, 700);
  };

  const handleQuizVerify = () => {
    if (!selectedQuizOpt || !activeNote) return;
    setQuizChecked(true);
    setIsCorrect(selectedQuizOpt === activeNote.quizAnswer);
  };

  // Filter and Search Notes
  const filteredNotes = notes.filter(n => {
    const matchCat = selectedCategory === 'All' || n.category === selectedCategory;
    const matchDiff = selectedDifficulty === 'All' || n.difficulty === selectedDifficulty;
    const matchesSearch = n.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          (n.hindiText && n.hindiText.toLowerCase().includes(searchQuery.toLowerCase())) ||
                          (n.englishMeaning && n.englishMeaning.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchCat && matchDiff && matchesSearch;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-800">Beginner Learning Notes & Flashcards</h2>
          <p className="text-xs text-slate-500 mt-0.5">Explore key grammar cards, daily vocabulary, and common dialogues.</p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col md:flex-row gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search Devanagari words, meanings..."
            className="w-full pl-10 pr-4 py-2 text-xs border border-slate-200 rounded-lg outline-none focus:border-blue-500 transition-colors font-sans"
          />
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
          {['All', 'Beginner', 'Intermediate', 'Advanced'].map((diff, i) => (
            <button
              key={i}
              onClick={() => setSelectedDifficulty(diff)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                selectedDifficulty === diff 
                  ? 'bg-slate-800 text-white border-slate-800' 
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {diff === 'All' ? 'All levels' : diff}
            </button>
          ))}
        </div>
      </div>

      {/* Categories filter bar */}
      <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-none">
        <button
          onClick={() => setSelectedCategory('All')}
          className={`px-3.5 py-2 rounded-full text-xs font-bold shrink-0 transition-colors border ${
            selectedCategory === 'All' ? 'bg-blue-600 text-white border-blue-600 shadow-sm' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
          }`}
        >
          All Categories
        </button>
        {categories.map((cat, i) => (
          <button
            key={i}
            onClick={() => setSelectedCategory(cat)}
            className={`px-3.5 py-2 rounded-full text-xs font-bold shrink-0 transition-colors border ${
              selectedCategory === cat ? 'bg-blue-600 text-white border-blue-600 shadow-sm' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Tutor Manage Form Panel */}
        {isManageable && (
          <div className="lg:col-span-1">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm sticky top-6 space-y-3">
              <h3 className="font-bold text-sm text-slate-800 flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-blue-500" /> {editingId ? 'Edit Study Note' : 'Create Study Note'}
              </h3>
              <form onSubmit={handleSubmit} className="space-y-3 text-xs">
                <div>
                  <label className="block text-[10px] font-semibold text-slate-400 uppercase mb-1">Note Title</label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={e => setTitle(e.target.value)}
                    placeholder="e.g. Pronoun Grammar Table"
                    className="w-full border border-slate-200 rounded px-2.5 py-1.5 outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-slate-400 uppercase mb-1">Simple Description</label>
                  <textarea
                    required
                    rows={2}
                    value={description}
                    onChange={e => setDescription(e.target.value)}
                    placeholder="Brief description..."
                    className="w-full border border-slate-200 rounded px-2.5 py-1.5 outline-none focus:border-blue-500 resize-none font-sans"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-400 uppercase mb-1">Hindi Text</label>
                    <input
                      type="text"
                      value={hindiText}
                      onChange={e => setHindiText(e.target.value)}
                      placeholder="e.g. नमस्ते"
                      className="w-full border border-slate-200 rounded px-2.5 py-1.5 outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-400 uppercase mb-1">Tamil Pronunciation</label>
                    <input
                      type="text"
                      value={pronunciationTamil}
                      onChange={e => setPronunciationTamil(e.target.value)}
                      placeholder="நமஸ்தே"
                      className="w-full border border-slate-200 rounded px-2.5 py-1.5 outline-none focus:border-blue-500"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-400 uppercase mb-1">Tamil Meaning</label>
                    <input
                      type="text"
                      value={tamilMeaning}
                      onChange={e => setTamilMeaning(e.target.value)}
                      placeholder="வணக்கம்"
                      className="w-full border border-slate-200 rounded px-2.5 py-1.5 outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-400 uppercase mb-1">English Meaning</label>
                    <input
                      type="text"
                      value={englishMeaning}
                      onChange={e => setEnglishMeaning(e.target.value)}
                      placeholder="Hello"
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
                      {categories.map((cat, idx) => <option key={idx} value={cat}>{cat}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-400 uppercase mb-1">Difficulty</label>
                    <select
                      value={difficulty}
                      onChange={e => setDifficulty(e.target.value)}
                      className="w-full border border-slate-200 rounded px-2 py-1.5 bg-white outline-none focus:border-blue-500"
                    >
                      <option value="Beginner">Beginner</option>
                      <option value="Intermediate">Intermediate</option>
                      <option value="Advanced">Advanced</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-slate-400 uppercase mb-1">Grammar Explanation</label>
                  <textarea
                    rows={2}
                    value={explanation}
                    onChange={e => setExplanation(e.target.value)}
                    placeholder="Explanation rules..."
                    className="w-full border border-slate-200 rounded px-2.5 py-1.5 outline-none focus:border-blue-500 font-sans"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-400 uppercase mb-1">Example Sentence</label>
                    <input
                      type="text"
                      value={exampleSentence}
                      onChange={e => setExampleSentence(e.target.value)}
                      placeholder="Example..."
                      className="w-full border border-slate-200 rounded px-2.5 py-1.5 outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-400 uppercase mb-1">Practice Exercise</label>
                    <input
                      type="text"
                      value={practiceQuestion}
                      onChange={e => setPracticeQuestion(e.target.value)}
                      placeholder="Practice question..."
                      className="w-full border border-slate-200 rounded px-2.5 py-1.5 outline-none focus:border-blue-500"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-400 uppercase mb-1">Quiz Question</label>
                    <input
                      type="text"
                      value={quizQuestion}
                      onChange={e => setQuizQuestion(e.target.value)}
                      placeholder="Quiz question..."
                      className="w-full border border-slate-200 rounded px-2.5 py-1.5 outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-400 uppercase mb-1">Quiz Answer Option</label>
                    <input
                      type="text"
                      value={quizAnswer}
                      onChange={e => setQuizAnswer(e.target.value)}
                      placeholder="Correct answer..."
                      className="w-full border border-slate-200 rounded px-2.5 py-1.5 outline-none focus:border-blue-500"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-slate-400 uppercase mb-1">Quiz Options (comma-separated)</label>
                  <input
                    type="text"
                    value={quizOptionsInput}
                    onChange={e => setQuizOptionsInput(e.target.value)}
                    placeholder="Option A, Option B, Option C"
                    className="w-full border border-slate-200 rounded px-2.5 py-1.5 outline-none focus:border-blue-500"
                  />
                </div>
                {/* Cover Image Upload Widget */}
                <div>
                  <label className="block text-[10px] font-semibold text-slate-400 uppercase mb-1.5">
                    <Camera className="inline h-3 w-3 mr-1 mb-0.5" /> Cover Image
                  </label>

                  {/* Preview Area */}
                  {imagePreview ? (
                    <div className="relative mb-2">
                      <img
                        src={imagePreview}
                        alt="Cover preview"
                        className="w-full h-32 object-cover rounded-lg border border-slate-200"
                        onError={(e) => { (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1546410531-bb4caa6b424d?q=80&w=1000'; }}
                      />
                      {/* Upload progress overlay */}
                      {uploadProgress === 'uploading' && (
                        <div className="absolute inset-0 bg-black/50 rounded-lg flex items-center justify-center">
                          <div className="text-white text-center">
                            <Loader2 className="h-5 w-5 animate-spin mx-auto mb-1" />
                            <span className="text-[10px]">Uploading...</span>
                          </div>
                        </div>
                      )}
                      {uploadProgress === 'done' && (
                        <div className="absolute top-2 right-2 bg-emerald-500 text-white rounded-full p-0.5">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        </div>
                      )}
                      {/* Action buttons on image */}
                      <div className="absolute bottom-2 left-2 right-2 flex gap-1.5">
                        <label className="flex-1 cursor-pointer">
                          <input
                            type="file"
                            accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                            className="hidden"
                            onChange={handleImageChange}
                          />
                          <span className="w-full flex items-center justify-center gap-1 bg-white/90 hover:bg-white text-slate-700 text-[9px] font-bold px-2 py-1 rounded shadow transition-colors cursor-pointer">
                            <Upload className="h-2.5 w-2.5" /> Replace
                          </span>
                        </label>
                        <button
                          type="button"
                          onClick={handleRemoveImage}
                          className="flex items-center justify-center gap-1 bg-rose-500/90 hover:bg-rose-500 text-white text-[9px] font-bold px-2 py-1 rounded shadow transition-colors"
                        >
                          <X className="h-2.5 w-2.5" /> Remove
                        </button>
                      </div>
                    </div>
                  ) : (
                    <label className="block cursor-pointer">
                      <input
                        type="file"
                        accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                        className="hidden"
                        onChange={handleImageChange}
                      />
                      <div className="border-2 border-dashed border-slate-200 hover:border-blue-400 rounded-lg p-4 text-center transition-colors group">
                        <Camera className="h-6 w-6 text-slate-300 group-hover:text-blue-400 mx-auto mb-1.5 transition-colors" />
                        <p className="text-[10px] font-semibold text-slate-400 group-hover:text-blue-500 transition-colors">Choose Image</p>
                        <p className="text-[9px] text-slate-300 mt-0.5">JPG, PNG, WEBP • Max 5MB</p>
                      </div>
                    </label>
                  )}

                  {/* Error message */}
                  {uploadError && (
                    <div className="flex items-center gap-1.5 text-[10px] text-rose-600 mt-1.5">
                      <AlertCircle className="h-3 w-3 shrink-0" />
                      {uploadError}
                    </div>
                  )}
                </div>

                {/* Success toast */}
                {successMsg && (
                  <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-[10px] p-2 rounded-lg flex items-center gap-1.5">
                    <CheckCircle2 className="h-3 w-3 text-emerald-600 shrink-0" /> {successMsg}
                  </div>
                )}

                <div className="flex gap-2 pt-2 border-t border-slate-100">
                  <Button
                    type="submit"
                    disabled={uploadProgress === 'uploading'}
                    className="flex-1 bg-blue-600 hover:bg-blue-700 text-xs py-2 h-auto"
                  >
                    {uploadProgress === 'uploading' ? (
                      <><Loader2 className="h-3.5 w-3.5 animate-spin mr-1" /> Uploading...</>
                    ) : (editingId ? 'Update Note' : 'Add Note')}
                  </Button>
                  {editingId && (
                    <Button 
                      type="button" 
                      variant="outline" 
                      onClick={() => {
                        setEditingId(null);
                        setTitle('');
                        setDescription('');
                        setImageUrl('');
                        setImagePublicId('');
                        setImageFile(null);
                        setImagePreview(null);
                        setUploadProgress('idle');
                        setUploadError('');
                        setSuccessMsg('');
                      }} 
                      className="text-xs py-2 h-auto"
                    >
                      Cancel
                    </Button>
                  )}
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Notes Grid Panel */}
        <div className={isManageable ? 'lg:col-span-2 space-y-4' : 'lg:col-span-3 space-y-4'}>
          {loading ? (
            <p className="text-xs text-slate-400 text-center py-8">Loading notes data...</p>
          ) : filteredNotes.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-xs text-slate-400">
              <FileText className="h-8 w-8 text-slate-300 mx-auto mb-2" /> No learning notes found in this category.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {filteredNotes.map(note => {
                const cover = note.imageUrl || 'https://images.unsplash.com/photo-1546410531-bb4caa6b424d?q=80&w=1000';
                const isRead = readNotes.includes(note._id);

                return (
                  <div key={note._id} className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow relative">
                    <div>
                      <img src={cover} alt={note.title} className="h-32 w-full object-cover" />
                      <div className="p-4 space-y-2">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-1.5">
                            <span className="bg-slate-100 text-slate-700 text-[9px] font-bold px-2 py-0.5 rounded">
                              {note.category}
                            </span>
                            <span className="bg-blue-50 text-blue-700 text-[9px] font-bold px-2 py-0.5 rounded">
                              {note.difficulty}
                            </span>
                          </div>
                          <button onClick={() => toggleReadProgress(note._id)} className="p-1 hover:bg-slate-50 rounded">
                            {isRead ? (
                              <span className="bg-emerald-50 text-emerald-700 text-[8px] font-extrabold px-1.5 py-0.5 rounded border border-emerald-200 flex items-center gap-0.5">
                                <CheckCircle2 className="h-3 w-3" /> Read
                              </span>
                            ) : (
                              <span className="bg-slate-50 text-slate-400 text-[8px] font-bold px-1.5 py-0.5 rounded border border-slate-100">
                                Mark Read
                              </span>
                            )}
                          </button>
                        </div>
                        
                        <h4 className="font-bold text-xs text-slate-800 line-clamp-1">{note.title}</h4>
                        {note.hindiText && (
                          <p className="text-xs text-blue-600 font-extrabold font-sans">
                            {note.hindiText} ({note.pronunciationTamil})
                          </p>
                        )}
                        <p className="text-[11px] text-slate-500 line-clamp-2 font-sans leading-relaxed">{note.description}</p>
                      </div>
                    </div>

                    <div className="p-4 pt-0 border-t border-slate-50 mt-2 flex justify-between items-center">
                      <div className="flex gap-2">
                        <button onClick={() => handleLike(note._id)} className="flex items-center gap-1 text-[10px] text-slate-400 hover:text-red-500 transition-colors">
                          <Heart className="h-3.5 w-3.5 fill-current" /> {note.likesCount || 0}
                        </button>
                        <button onClick={() => handleBookmark(note._id)} className="flex items-center gap-1 text-[10px] text-slate-400 hover:text-blue-500 transition-colors">
                          <Bookmark className="h-3.5 w-3.5 fill-current" /> {note.bookmarksCount || 0}
                        </button>
                      </div>
                      <div className="flex gap-1">
                        <Button onClick={() => setActiveNote(note)} variant="outline" className="text-[10px] h-7 px-2.5 gap-1">
                          <Eye className="h-3.5 w-3.5" /> Read
                        </Button>
                        {isManageable && (
                          <>
                            <button onClick={() => handleEdit(note)} className="p-1.5 text-slate-400 hover:text-blue-600 transition-colors">
                              <Edit3 className="h-3.5 w-3.5" />
                            </button>
                            <button onClick={() => handleDelete(note._id)} className="p-1.5 text-slate-400 hover:text-red-600 transition-colors">
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Reader Modal */}
      {activeNote && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4 no-print">
          <div className="bg-white rounded-2xl max-w-4xl w-full border border-slate-200 shadow-2xl overflow-hidden flex flex-col md:flex-row max-h-[90vh]">
            {/* Left side detail scrollable */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4 max-h-[60vh] md:max-h-none">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <span className="bg-slate-100 text-slate-700 text-[10px] font-bold px-2 py-0.5 rounded">
                    {activeNote.category}
                  </span>
                  <span className="bg-blue-50 text-blue-700 text-[10px] font-bold px-2 py-0.5 rounded">
                    {activeNote.difficulty}
                  </span>
                </div>
                <div className="flex gap-1">
                  <button onClick={() => window.print()} className="p-1.5 hover:bg-slate-100 rounded text-slate-400" title="Print Note">
                    <Printer className="h-4 w-4" />
                  </button>
                  <button onClick={() => window.print()} className="p-1.5 hover:bg-slate-100 rounded text-slate-400" title="Download PDF">
                    <Download className="h-4 w-4" />
                  </button>
                  <button onClick={() => setActiveNote(null)} className="p-1.5 hover:bg-slate-100 rounded text-slate-400 hover:text-red-500 transition-colors ml-2" title="Close">
                    <X className="h-5 w-5" />
                  </button>
                </div>
              </div>

              <h3 className="font-bold text-sm text-slate-800">{activeNote.title}</h3>

              {activeNote.hindiText && (
                <div className="bg-blue-50/50 p-4 rounded-xl border border-blue-100/60 text-center space-y-1">
                  <p className="text-xl font-bold text-blue-800">{activeNote.hindiText}</p>
                  <p className="text-xs text-slate-500">Pronunciation: **{activeNote.pronunciationTamil}**</p>
                  <div className="grid grid-cols-2 gap-2 mt-2 pt-2 border-t border-slate-200/50 text-xs">
                    <p><strong>Tamil:</strong> {activeNote.tamilMeaning}</p>
                    <p><strong>English:</strong> {activeNote.englishMeaning}</p>
                  </div>
                </div>
              )}

              <div className="text-xs text-slate-600 space-y-2 leading-relaxed font-sans">
                <p><strong>Description:</strong> {activeNote.description}</p>
                {activeNote.explanation && <p><strong>Grammar/Notes:</strong> {activeNote.explanation}</p>}
                {activeNote.exampleSentence && <p><strong>Example:</strong> *{activeNote.exampleSentence}*</p>}
                {activeNote.practiceQuestion && <p className="bg-orange-50 border border-orange-100/60 p-2.5 rounded-lg text-orange-800"><strong>Practice Task:</strong> {activeNote.practiceQuestion}</p>}
              </div>

              {/* Embedded Note Quiz card */}
              {activeNote.quizQuestion && (
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3 text-xs font-sans">
                  <p className="font-bold text-slate-700">Vocabulary MCQ Checkpoint</p>
                  <p className="font-semibold text-slate-600">{activeNote.quizQuestion}</p>
                  <div className="space-y-1.5">
                    {activeNote.quizOptions?.map((opt, i) => (
                      <button
                        key={i}
                        onClick={() => !quizChecked && setSelectedQuizOpt(opt)}
                        className={`w-full text-left p-2.5 rounded border text-xs transition-colors ${
                          selectedQuizOpt === opt 
                            ? 'bg-blue-50 border-blue-500 text-blue-800 font-medium' 
                            : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                  {!quizChecked ? (
                    <Button onClick={handleQuizVerify} disabled={!selectedQuizOpt} className="w-full bg-blue-600 hover:bg-blue-700 text-xs h-8">
                      Verify Answer
                    </Button>
                  ) : (
                    <div className={`p-2.5 rounded text-center font-bold ${isCorrect ? 'bg-emerald-50 text-emerald-800 border border-emerald-100' : 'bg-red-50 text-red-800 border border-red-100'}`}>
                      {isCorrect ? 'Correct! Well done.' : `Incorrect. The correct answer is: ${activeNote.quizAnswer}`}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Right side AI Chat assistant widget */}
            <div className="w-full md:w-80 border-t md:border-t-0 md:border-l border-slate-200 bg-slate-50 p-6 flex flex-col justify-between h-[380px] md:h-auto shrink-0">
              <div className="space-y-4 flex-1 overflow-y-auto mb-4">
                <h4 className="font-bold text-xs text-slate-800 flex items-center gap-1.5">
                  <Sparkles className="h-4 w-4 text-orange-500 animate-pulse" /> Ask AI About This Topic
                </h4>
                <div className="space-y-3 font-sans">
                  {aiReplies.map((r, i) => (
                    <div key={i} className="text-[11px] leading-relaxed">
                      <span className={`font-bold ${r.role === 'user' ? 'text-blue-600' : 'text-orange-600'}`}>
                        {r.role === 'user' ? 'You' : 'AI Tutor'}:
                      </span>
                      <p className="mt-0.5 text-slate-700">{r.text}</p>
                    </div>
                  ))}
                  {aiLoading && <p className="text-[10px] text-slate-400 animate-pulse">AI Tutor is searching note database...</p>}
                </div>
              </div>

              <form onSubmit={handleAiSend} className="flex gap-2 pt-2 border-t border-slate-200 bg-white p-2 rounded-lg">
                <input
                  type="text"
                  value={aiPrompt}
                  onChange={e => setAiPrompt(e.target.value)}
                  placeholder="Ask meaning, example, rules..."
                  className="flex-1 text-[11px] outline-none"
                />
                <button type="submit" className="p-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded">
                  <Send className="h-3.5 w-3.5" />
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
      {activeNote && <PrintableNote note={activeNote} />}
    </div>
  );
};
