import React, { useState, useEffect } from 'react';
import { Button } from './ui/button';
import { Play, FileText, CheckCircle2, ChevronLeft, Send, Sparkles, MessageSquare, AlertCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { useParams, useNavigate } from 'react-router-dom';
import { HindiGames } from './HindiGames';
import { SecureVideoPlayer } from './security/SecureVideoPlayer';
import { BookLesson } from './BookLesson';
import { BOOK_BY_KEY } from '../data/book';

interface LessonPlayerProps {
  courseId?: string;
  lessonId?: string;
  onBack?: () => void;
  onLessonCompleted?: () => void;
}

interface LessonContent {
  id: string;
  title: string;
  desc: string;
  youtubeId: string;
  notes: string;
  pdfUrl: string;
  vocabulary: Array<{ word: string; pron: string; eng: string; tam: string }>;
  quiz: { q: string; opts: string[]; ans: number };
  bookKey?: string;
}

const EMPTY_LESSON: LessonContent = {
  id: '', title: 'Loading lesson...', desc: '', youtubeId: '', notes: '', pdfUrl: '',
  vocabulary: [], quiz: { q: '', opts: [], ans: 0 }
};

export const LessonPlayer: React.FC<LessonPlayerProps> = ({ courseId, lessonId, onBack, onLessonCompleted }) => {
  const params = useParams<{ courseId: string; lessonId: string }>();
  const navigate = useNavigate();

  const activeCourseId = courseId || params.courseId || '';
  const activeLessonId = lessonId || params.lessonId || '';

  const API_URL = import.meta.env.VITE_API_URL ?? (import.meta.env.PROD ? '' : 'http://localhost:4000');
  const [dbLesson, setDbLesson] = useState<LessonContent | null>(null);

  // Seeded lessons live in the database. Load them when the id is not a built-in lesson.
  useEffect(() => {
    if (!activeLessonId) return;
    const token = localStorage.getItem('token');
    fetch(`${API_URL}/api/v1/lessons/${activeLessonId}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!data) return;
        const ytMatch = String(data.youtubeUrl || '').match(/(?:v=|youtu\.be\/|embed\/)([\w-]{11})/);
        setDbLesson({
          id: data._id,
          title: data.title,
          desc: data.description || '',
          youtubeId: ytMatch ? ytMatch[1] : 'dQw4w9WgXcQ',
          notes: data.description || '',
          pdfUrl: '#download-pdf',
          vocabulary: [],
          quiz: { q: '', opts: [], ans: 0 },
          bookKey: data.bookContent?.key,
        });
      })
      .catch(() => {});
  }, [activeLessonId]);

  const lesson = dbLesson || EMPTY_LESSON;
  
  // Progress states
  const [watchPercent, setWatchPercent] = useState(0);
  const [lastWatchTime, setLastWatchTime] = useState(0);
  const [pdfOpened, setPdfOpened] = useState(false);
  const [selectedAns, setSelectedAns] = useState<number | null>(null);
  const [quizScore, setQuizScore] = useState<number | null>(null);
  const [completed, setCompleted] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  
  // Quiz and player state
  const [player, setPlayer] = useState<any>(null);
  const [quizQuestions, setQuizQuestions] = useState<any[]>([]);
  const [quizFetched, setQuizFetched] = useState(false);

  // AI assistant states
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiReplies, setAiReplies] = useState<Array<{ role: 'user' | 'assistant'; text: string }>>([
    { role: 'assistant', text: 'Ask me anything about this lesson. I will answer using the course curriculum details.' }
  ]);
  const [aiLoading, setAiLoading] = useState(false);

  // Lesson discussion (stored in the chat API per lesson room)
  const [comments, setComments] = useState<Array<{ _id: string; senderName: string; message: string; createdAt: string }>>([]);
  const [commentInput, setCommentInput] = useState('');
  const [showNotes, setShowNotes] = useState(false);
  const [studyNotes, setStudyNotes] = useState<any[]>([]);

  // Load existing progress from backend
  const fetchProgress = async () => {
    if (!activeCourseId || !activeLessonId) return;
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${import.meta.env.VITE_API_URL ?? (import.meta.env.PROD ? '' : 'http://localhost:4000')}/api/v1/lesson-progress/course/${activeCourseId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        const record = data.find((r: any) => r.lessonId === activeLessonId);
        if (record) {
          setWatchPercent(record.watchPercentage || 0);
          setLastWatchTime(record.lastWatchTime || 0);
          setPdfOpened(record.pdfOpened || false);
          if (record.quizScore !== undefined && record.quizScore !== null) setQuizScore(record.quizScore);
          setCompleted(record.completed || false);
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (!activeCourseId || !activeLessonId) return;
    // Start lesson log in DB
    const startLesson = async () => {
      try {
        const token = localStorage.getItem('token');
        await fetch(`${import.meta.env.VITE_API_URL ?? (import.meta.env.PROD ? '' : 'http://localhost:4000')}/api/v1/lesson-progress/start`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({ courseId: activeCourseId, lessonId: activeLessonId })
        });
      } catch (err) {
        console.error(err);
      }
    };
    startLesson().then(fetchProgress);
  }, [activeCourseId, activeLessonId]);

  const handleUpdateProgress = async (fields: { watchPercentage?: number; lastWatchTime?: number; pdfOpened?: boolean; quizScore?: number }) => {
    if (!activeCourseId || !activeLessonId) return;
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${import.meta.env.VITE_API_URL ?? (import.meta.env.PROD ? '' : 'http://localhost:4000')}/api/v1/lesson-progress/sync`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          courseId: activeCourseId,
          lessonId: activeLessonId,
          ...fields
        })
      });
      if (res.ok) {
        if (fields.watchPercentage !== undefined) setWatchPercent(fields.watchPercentage);
        if (fields.pdfOpened !== undefined) setPdfOpened(fields.pdfOpened);
        if (fields.quizScore !== undefined) setQuizScore(fields.quizScore);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleSimulateWatch = () => {
    handleUpdateProgress({ watchPercentage: 100, lastWatchTime: player ? player.getDuration() : 0 });
  };

  const handleDownloadPdf = async () => {
    handleUpdateProgress({ pdfOpened: true });
    setShowNotes(true);
    try {
      const res = await fetch(`${API_URL}/api/v1/notes`, { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } });
      const data = await res.json();
      setStudyNotes(Array.isArray(data) ? data : []);
    } catch {
      setStudyNotes([]);
    }
  };

  const handleQuizSubmit = () => {
    if (selectedAns === null) return;
    const currentQ = quizQuestions.length > 0 ? quizQuestions[0] : null;
    const ans = currentQ ? (selectedAns === currentQ.options.findIndex((opt: string) => opt === currentQ.correctAnswer) ? 100 : 0) : (selectedAns === lesson.quiz.ans ? 100 : 0);
    setQuizScore(ans);
    handleUpdateProgress({ quizScore: ans });
  };

  const handleCompleteLesson = async () => {
    if (!activeCourseId || !activeLessonId) return;
    setErrorMsg('');
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${import.meta.env.VITE_API_URL ?? (import.meta.env.PROD ? '' : 'http://localhost:4000')}/api/v1/lesson-progress/complete`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ courseId: activeCourseId, lessonId: activeLessonId })
      });
      const data = await res.json();
      if (res.ok) {
        setCompleted(true);
        if (onLessonCompleted) {
          onLessonCompleted();
        } else {
          toast.success('Congratulations! Lesson completed and next module unlocked.');
          navigate('/dashboard');
        }
      } else {
        setErrorMsg(data.message || 'Complete lesson criteria not met.');
      }
    } catch (err) {
      console.error(err);
      setErrorMsg('Failed to sync completion with backend.');
    }
  };

  // AI assistant queries matching lesson contents or trainer
  const handleAiSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiPrompt.trim()) return;

    const userMsg = aiPrompt;
    setAiReplies(prev => [...prev, { role: 'user', text: userMsg }]);
    setAiPrompt('');
    setAiLoading(true);

    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${import.meta.env.VITE_API_URL ?? (import.meta.env.PROD ? '' : 'http://localhost:4000')}/api/v1/ai/ask`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ prompt: `[Lesson: ${lesson.title}] ${userMsg}` }),
      });
      const data = await res.json();
      setAiReplies(prev => [...prev, { role: 'assistant', text: data.response || 'Sorry, could not generate a response.' }]);
      setAiLoading(false);
    } catch (err) {
      // AI searches current lesson contents or replies structured fallback
      setTimeout(() => {
        let aiText = `I couldn't find this in the course details of "${lesson.title}". Would you like to ask your tutor?`;
        const lower = userMsg.toLowerCase();

        if (lower.includes('meaning') || lower.includes('vocabulary') || lower.includes('vocab')) {
          aiText = `According to the vocabulary list of "${lesson.title}":\n` + 
                   lesson.vocabulary.map(v => `* **${v.word}** (${v.pron}) means "${v.eng}" in English and "${v.tam}" in Tamil.`).join('\n');
        } else if (lower.includes('notes') || lower.includes('grammar') || lower.includes('explain')) {
          aiText = `Here is the grammar summary for this lesson:\n${lesson.notes}`;
        } else if (lower.includes('hello') || lower.includes('namaste')) {
          aiText = `Namaste (नमस्ते) is the universal greeting covered in Lesson 2. It is spoken to show respect.`;
        }

        setAiReplies(prev => [...prev, { role: 'assistant', text: aiText }]);
        setAiLoading(false);
      }, 800);
    }
  };

  const commentRoom = `lesson-${activeLessonId}`;

  const fetchComments = async () => {
    if (!activeLessonId) return;
    try {
      const res = await fetch(`${API_URL}/api/v1/chats/${commentRoom}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      });
      const data = await res.json();
      if (res.ok && Array.isArray(data)) setComments(data);
    } catch {
      // Keep the current list if the network is down.
    }
  };

  useEffect(() => {
    fetchComments();
  }, [commentRoom]);

  const handlePostComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentInput.trim()) return;
    const user = (() => { try { return JSON.parse(localStorage.getItem('user') || '{}'); } catch { return {}; } })();
    try {
      const res = await fetch(`${API_URL}/api/v1/chats`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('token')}` },
        body: JSON.stringify({ senderName: user.name || 'Learner', message: commentInput, roomId: commentRoom }),
      });
      if (res.ok) {
        setCommentInput('');
        fetchComments();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const criteriaMet = watchPercent >= 90 && pdfOpened && quizScore !== null && quizScore > 0;

  // Track YouTube player time
  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    if (player) {
      interval = setInterval(async () => {
        try {
          const currentTime = player.getCurrentTime();
          const duration = player.getDuration();
          if (duration > 0) {
            const percent = (currentTime / duration) * 100;
            if (percent > watchPercent) {
               setWatchPercent(Math.floor(percent));
               handleUpdateProgress({ watchPercentage: Math.floor(percent), lastWatchTime: currentTime });
            }
          }
        } catch (err) {}
      }, 10000);
    }
    return () => clearInterval(interval);
  }, [player, watchPercent]);

  const onPlayerReady = (e: any) => {
    setPlayer(e.target);
    if (lastWatchTime > 0) {
      e.target.seekTo(lastWatchTime);
    }
  };

  // Fetch quiz questions when lesson finished or near finish
  useEffect(() => {
    if (watchPercent >= 90 && !quizFetched) {
      setQuizFetched(true);
      const token = localStorage.getItem('token');
      // fetch level 1 questions for now as sample
      fetch(`${import.meta.env.VITE_API_URL ?? (import.meta.env.PROD ? '' : 'http://localhost:4000')}/api/v1/games/questions/1`, {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      .then(res => res.json())
      .then(data => {
        if (data && data.length > 0) {
          // Shuffle and pick 1
          setQuizQuestions([data[Math.floor(Math.random() * data.length)]]);
        }
      })
      .catch(console.error);
    }
  }, [watchPercent, quizFetched]);

  const bookSection = lesson.bookKey ? BOOK_BY_KEY[lesson.bookKey] : undefined;
  if (bookSection) {
    const completeBookSection = async () => {
      await handleUpdateProgress({ watchPercentage: 100, pdfOpened: true, quizScore: 100 });
      await handleCompleteLesson();
    };
    return (
      <BookLesson
        section={bookSection}
        completed={completed}
        onBack={() => (onBack ? onBack() : navigate('/dashboard'))}
        onComplete={completeBookSection}
      />
    );
  }

  return (
    <div className="space-y-6 max-w-5xl mx-auto font-sans pb-12">
      {/* Header back bar */}
      <div className="flex items-center gap-3">
        <button onClick={() => onBack ? onBack() : navigate('/dashboard')} className="flex items-center gap-1.5 px-3 py-1.5 hover:bg-slate-100 rounded-lg text-slate-700 font-semibold transition-colors text-xs border border-slate-200 bg-white shadow-sm">
          <ChevronLeft className="h-4 w-4" /> Back
        </button>
        <div>
          <h2 className="text-lg font-bold text-slate-800">{lesson.title}</h2>
          <p className="text-xs text-slate-500">{lesson.desc}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Lesson Player Section (Left) */}
        <div className="lg:col-span-2 space-y-6">
          {/* Secure Video Player */}
          <SecureVideoPlayer
            youtubeId={lesson.youtubeId}
            onReady={onPlayerReady}
          />

          {/* Watch tracker */}
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex justify-between items-center text-xs mt-4">
            <div>
              <p className="font-bold text-slate-700">Video Watch Status</p>
              <p className="text-[10px] text-slate-400 mt-0.5">Watched: {watchPercent}% (90% required)</p>
            </div>
            {watchPercent >= 90 && (
              <span className="bg-emerald-100 text-emerald-700 font-bold px-2 py-1 rounded-md text-[10px]">
                Completed
              </span>
            )}
          </div>

          {/* Lesson Notes */}
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-3">
            <h3 className="font-bold text-sm text-slate-800 flex items-center gap-2">
              <FileText className="h-4 w-4 text-blue-500" /> Lesson Study Notes
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed font-sans bg-slate-50 p-4 rounded-lg border border-slate-100">
              {lesson.notes}
            </p>
          </div>

          {/* Vocabulary Cards */}
          {lesson.vocabulary.length > 0 && (
            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-4">
              <h3 className="font-bold text-sm text-slate-800">Lesson Vocabulary (Tamil / English)</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {lesson.vocabulary.map((v, i) => (
                  <div key={i} className="border border-slate-200 rounded-xl p-3.5 space-y-1 bg-slate-50/50">
                    <p className="text-xs text-blue-600 font-bold">{v.word} ({v.pron})</p>
                    <p className="text-[10px] text-slate-400 mt-1">Tamil: {v.tam}</p>
                    <p className="text-[10px] text-slate-400">English: {v.eng}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* PDF study sheets */}
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex justify-between items-center text-xs">
            <div>
              <p className="font-bold text-slate-700">Course Study Notes</p>
              <p className="text-[10px] text-slate-400 mt-0.5">Open the study notes before completing the lesson.</p>
            </div>
            <Button 
              onClick={handleDownloadPdf} 
              variant="outline" 
              className={`text-[10px] h-8 px-3 gap-1.5 ${pdfOpened ? 'bg-emerald-50 text-emerald-700 border-emerald-300' : 'border-blue-200 text-blue-600 hover:bg-blue-50'}`}
            >
              {pdfOpened ? <CheckCircle2 className="h-3.5 w-3.5" /> : null}
              {pdfOpened ? 'Open Study Notes Again' : 'Open Study Notes'}
            </Button>
          </div>

          {/* Comments Panel */}
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-4">
            <h3 className="font-bold text-sm text-slate-800 flex items-center gap-1.5">
              <MessageSquare className="h-4 w-4 text-blue-600" /> Class Comments ({comments.length})
            </h3>
            <form onSubmit={handlePostComment} className="flex gap-2">
              <input
                type="text"
                value={commentInput}
                onChange={e => setCommentInput(e.target.value)}
                placeholder="Ask your query or share feedback with classmates..."
                className="flex-1 text-xs border border-slate-200 rounded-lg px-3 py-2 outline-none focus:border-blue-500"
              />
              <Button type="submit" className="bg-blue-600 hover:bg-blue-700 text-xs py-1.5 h-auto px-4">Post</Button>
            </form>
            <div className="space-y-3 font-sans">
              {comments.length === 0 ? (
                <p className="text-[11px] text-slate-400 text-center py-2">No comments yet. Ask a question or share feedback.</p>
              ) : comments.map(comm => (
                <div key={comm._id} className="p-3 bg-slate-50 border border-slate-100 rounded-xl text-xs text-slate-600">
                  <span className="font-bold text-slate-700">{comm.senderName}:</span> {comm.message}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Sidebar Interactions Panel (Right) */}
        <div className="space-y-6">
          {/* Completion Status Panel */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
            <h4 className="font-bold text-xs text-slate-400 uppercase tracking-wider">Lesson Progress Validation</h4>
            
            <div className="space-y-3 text-xs">
              <div className="flex justify-between items-center">
                <span className="text-slate-500">Video Played (90%)</span>
                <span className={`font-semibold ${watchPercent >= 90 ? 'text-emerald-600' : 'text-slate-400'}`}>
                  {watchPercent >= 90 ? 'Passed' : 'Pending'}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500">Study Notes Opened</span>
                <span className={`font-semibold ${pdfOpened ? 'text-emerald-600' : 'text-slate-400'}`}>
                  {pdfOpened ? 'Passed' : 'Pending'}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500">Lesson Quiz Passed</span>
                <span className={`font-semibold ${quizScore !== null && quizScore > 0 ? 'text-emerald-600' : 'text-slate-400'}`}>
                  {quizScore !== null && quizScore > 0 ? 'Passed' : 'Pending'}
                </span>
              </div>
            </div>

            {errorMsg && (
              <div className="bg-red-50 text-red-600 text-[10px] p-2.5 rounded-lg border border-red-100 flex items-center gap-1.5">
                <AlertCircle className="h-4 w-4 shrink-0" /> {errorMsg}
              </div>
            )}

            <Button
              onClick={handleCompleteLesson}
              disabled={completed}
              className={`w-full py-2.5 text-xs font-bold ${
                completed 
                  ? 'bg-emerald-100 text-emerald-800 border border-emerald-200 cursor-not-allowed' 
                  : criteriaMet 
                    ? 'bg-emerald-600 hover:bg-emerald-700 text-white' 
                    : 'bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200'
              }`}
            >
              {completed ? 'Lesson Completed ✓' : 'Complete Lesson'}
            </Button>
          </div>

          {/* Interactive Lesson Quiz */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
            <h4 className="font-bold text-xs text-slate-800">Module Quiz Challenge</h4>
            <div className="space-y-3 text-xs">
              <p className="font-semibold text-slate-700 leading-normal">
                {quizQuestions.length > 0 ? quizQuestions[0].questionText : lesson.quiz.q}
              </p>
              <div className="space-y-2 font-sans">
                {(quizQuestions.length > 0 ? quizQuestions[0].options : lesson.quiz.opts).map((opt: string, i: number) => (
                  <button
                    key={i}
                    onClick={() => quizScore === null && setSelectedAns(i)}
                    className={`w-full text-left p-3 rounded-lg text-xs border transition-colors ${
                      selectedAns === i 
                        ? 'bg-blue-50 border-blue-500 text-blue-800 font-medium' 
                        : 'bg-slate-50 hover:bg-slate-100 border-slate-100 text-slate-600'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
              {quizScore === null ? (
                <Button 
                  onClick={handleQuizSubmit} 
                  disabled={selectedAns === null}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-xs py-2 h-9"
                >
                  Submit Answer
                </Button>
              ) : (
                <div className={`p-3 rounded-xl border text-center font-semibold ${
                  quizScore > 0 ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-red-50 border-red-200 text-red-800'
                }`}>
                  {quizScore > 0 ? `Correct! Quiz Passed (Score: ${quizScore})` : 'Incorrect. Try again by resetting'}
                  {quizScore === 0 && (
                    <button 
                      onClick={() => {
                        setQuizScore(null);
                        setSelectedAns(null);
                      }} 
                      className="block text-[10px] text-red-600 hover:underline mx-auto mt-1"
                    >
                      Reset Quiz
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* AI Ask Doubt Widget */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4 flex flex-col h-[350px]">
            <h4 className="font-bold text-xs text-slate-800 flex items-center gap-1.5">
              <Sparkles className="h-4 w-4 text-orange-500 animate-pulse" /> Ask AI About This Lesson
            </h4>
            
            {/* Messages box */}
            <div className="flex-1 overflow-y-auto space-y-2 bg-slate-50 p-2 rounded-lg divide-y divide-slate-100">
              {aiReplies.map((r, idx) => (
                <div key={idx} className="pt-2 text-[10px] font-sans leading-relaxed">
                  <span className={`font-bold ${r.role === 'user' ? 'text-blue-600' : 'text-orange-600'}`}>
                    {r.role === 'user' ? 'You' : 'AI Tutor'}:
                  </span>
                  <p className="mt-0.5 text-slate-700">{r.text}</p>
                </div>
              ))}
              {aiLoading && <p className="text-[10px] text-slate-400 animate-pulse pt-2">AI Tutor is searching curriculum database...</p>}
            </div>

            {/* Form Input */}
            <form onSubmit={handleAiSend} className="flex gap-2 pt-2 border-t border-slate-100">
              <input
                type="text"
                value={aiPrompt}
                onChange={e => setAiPrompt(e.target.value)}
                placeholder="Ask about vocab, grammar..."
                className="flex-1 text-[11px] border border-slate-200 rounded px-2.5 py-1.5 outline-none focus:border-blue-500"
              />
              <button type="submit" className="p-2 bg-blue-600 hover:bg-blue-700 text-white rounded">
                <Send className="h-3.5 w-3.5" />
              </button>
            </form>
          </div>
        </div>

        {/* Lesson Games Integration */}
        <div className="mt-6">
          <HindiGames lessonId={activeLessonId} courseId={activeCourseId} />
        </div>
      </div>

      {showNotes && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[85vh] overflow-y-auto shadow-2xl p-6 space-y-4">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <h3 className="font-bold text-sm text-slate-800">Study Notes</h3>
              <button onClick={() => setShowNotes(false)} className="text-slate-400 hover:text-slate-700 text-sm font-semibold">Close</button>
            </div>
            {studyNotes.length === 0 ? (
              <p className="text-xs text-slate-400">No study notes available yet.</p>
            ) : (
              <div className="space-y-3">
                {studyNotes.slice(0, 8).map((n: any) => (
                  <div key={n._id} className="border border-slate-200 rounded-xl p-4 bg-slate-50/60 space-y-1">
                    <p className="text-xs font-bold text-slate-800">{n.title}</p>
                    {n.hindiText && <p className="text-base font-bold text-orange-600">{n.hindiText}</p>}
                    {n.englishMeaning && <p className="text-[11px] text-slate-600">English: {n.englishMeaning}</p>}
                    {n.tamilMeaning && <p className="text-[11px] text-slate-600">Tamil: {n.tamilMeaning}</p>}
                    {n.explanation && <p className="text-[11px] text-slate-500">{n.explanation}</p>}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
