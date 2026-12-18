import React, { useState, useEffect } from 'react';
import { Gamepad2, Lock, Unlock, Trophy, Star, ArrowRight } from 'lucide-react';

interface HindiGamesProps {
  lessonId?: string;
  courseId?: string;
}

interface Question {
  _id: string;
  level: number;
  questionText: string;
  options: string[];
  correctAnswer: string;
  hindiChar?: string;
  tamilMeaning?: string;
  englishMeaning?: string;
}

interface LevelProgress {
  level: number;
  score: number;
  maxScore: number;
  completed: boolean;
}

export const HindiGames: React.FC<HindiGamesProps> = ({ lessonId, courseId }) => {
  const [activeLevel, setActiveLevel] = useState(1);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [progress, setProgress] = useState<LevelProgress[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [gameState, setGameState] = useState<'menu' | 'playing' | 'completed'>('menu');

  useEffect(() => {
    fetchProgress();
  }, []);

  const fetchProgress = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const res = await fetch(`${import.meta.env.VITE_API_URL ?? (import.meta.env.PROD ? '' : 'http://localhost:4000')}/api/v1/games/progress`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setProgress(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const startLevel = async (level: number) => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const res = await fetch(`${import.meta.env.VITE_API_URL ?? (import.meta.env.PROD ? '' : 'http://localhost:4000')}/api/v1/games/questions/${level}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        if (data.length > 0) {
          setQuestions(data);
        } else {
          // Fallback data
          setQuestions(getFallbackQuestions(level));
        }
      } else {
        setQuestions(getFallbackQuestions(level));
      }
      setActiveLevel(level);
      setCurrentIndex(0);
      setScore(0);
      setSelectedAnswer(null);
      setGameState('playing');
    } catch (err) {
      setQuestions(getFallbackQuestions(level));
      setActiveLevel(level);
      setCurrentIndex(0);
      setScore(0);
      setSelectedAnswer(null);
      setGameState('playing');
    } finally {
      setLoading(false);
    }
  };

  const handleAnswer = (answer: string) => {
    if (selectedAnswer) return;
    setSelectedAnswer(answer);
    
    const isCorrect = answer === questions[currentIndex].correctAnswer;
    if (isCorrect) {
      setScore(s => s + 1);
    }

    setTimeout(() => {
      if (currentIndex < questions.length - 1) {
        setCurrentIndex(i => i + 1);
        setSelectedAnswer(null);
      } else {
        finishLevel(score + (isCorrect ? 1 : 0));
      }
    }, 1500);
  };

  const finishLevel = async (finalScore: number) => {
    setGameState('completed');
    try {
      const token = localStorage.getItem('token');
      await fetch(`${import.meta.env.VITE_API_URL ?? (import.meta.env.PROD ? '' : 'http://localhost:4000')}/api/v1/games/progress`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({
          level: activeLevel,
          score: finalScore,
          completed: finalScore >= Math.min(10, questions.length * 0.8),
          lessonId,
          courseId
        })
      });
      fetchProgress();
    } catch (err) {
      console.error(err);
    }
  };

  const isLevelUnlocked = (level: number) => {
    if (level === 1) return true;
    const prevProgress = progress.find(p => p.level === level - 1);
    return prevProgress?.completed || false;
  };

  const getFallbackQuestions = (level: number): Question[] => {
    if (level === 1) return [
      { _id: '1', level: 1, questionText: 'अ = ?', options: ['a', 'aa', 'i', 'u'], correctAnswer: 'a' },
      { _id: '2', level: 1, questionText: 'आ = ?', options: ['aa', 'a', 'ee', 'o'], correctAnswer: 'aa' },
      { _id: '3', level: 1, questionText: 'इ = ?', options: ['i', 'ee', 'u', 'oo'], correctAnswer: 'i' },
    ];
    if (level === 2) return [
      { _id: '4', level: 2, questionText: 'क = ?', options: ['ka', 'kha', 'ga', 'gha'], correctAnswer: 'ka' },
      { _id: '5', level: 2, questionText: 'ख = ?', options: ['kha', 'ka', 'ga', 'gha'], correctAnswer: 'kha' },
    ];
    return [{ _id: '6', level, questionText: `Sample question for level ${level}`, options: ['A', 'B', 'C', 'D'], correctAnswer: 'A' }];
  };

  const levelColors = ['bg-orange-100 text-orange-700 border-orange-200', 'bg-blue-100 text-blue-700 border-blue-200', 'bg-emerald-100 text-emerald-700 border-emerald-200', 'bg-purple-100 text-purple-700 border-purple-200', 'bg-rose-100 text-rose-700 border-rose-200'];

  if (loading && gameState === 'menu') return <div className="p-8 text-center text-slate-400 text-xs">Loading games...</div>;

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
      <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
        <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
          <Gamepad2 className="h-4 w-4 text-blue-600" />
          Hindi Practice Games
        </h2>
        {gameState !== 'menu' && (
          <button onClick={() => setGameState('menu')} className="text-[10px] font-semibold text-slate-500 hover:text-slate-800">
            Back to Levels
          </button>
        )}
      </div>

      <div className="p-6">
        {gameState === 'menu' && (
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            {[1, 2, 3, 4, 5].map(level => {
              const unlocked = isLevelUnlocked(level);
              const prog = progress.find(p => p.level === level);
              return (
                <div 
                  key={level}
                  onClick={() => unlocked && startLevel(level)}
                  className={`p-4 rounded-xl border-2 transition-all ${unlocked ? 'cursor-pointer hover:-translate-y-1 hover:shadow-md border-slate-200 bg-white' : 'opacity-60 cursor-not-allowed border-slate-100 bg-slate-50'}`}
                >
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center mb-3 ${unlocked ? levelColors[level-1].split(' ').slice(0,2).join(' ') : 'bg-slate-200 text-slate-400'}`}>
                    {unlocked ? <Unlock className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
                  </div>
                  <h3 className="font-bold text-slate-800 text-sm mb-1">Level {level}</h3>
                  <p className="text-[10px] text-slate-500 mb-3">
                    {level === 1 ? 'Vowels' : level === 2 ? 'Consonants' : level === 3 ? 'Numbers' : level === 4 ? 'Word Match' : 'Sentences'}
                  </p>
                  {prog && (
                    <div className="flex items-center gap-1 text-[10px] font-bold text-amber-500">
                      <Star className="h-3 w-3 fill-amber-500" /> Best: {prog.maxScore}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {gameState === 'playing' && questions.length > 0 && (
          <div className="max-w-md mx-auto">
            <div className="flex justify-between items-center mb-6 text-xs font-bold text-slate-500">
              <span>Level {activeLevel}</span>
              <span>Score: {score}</span>
              <span>Question {currentIndex + 1} / {questions.length}</span>
            </div>
            
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-8 text-center mb-6 shadow-inner">
              <h3 className="text-3xl font-bold text-slate-800">{questions[currentIndex].questionText}</h3>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {questions[currentIndex].options.map((opt, i) => {
                const isSelected = selectedAnswer === opt;
                const isCorrect = opt === questions[currentIndex].correctAnswer;
                
                let btnClass = "p-4 rounded-xl border-2 font-bold text-sm transition-all ";
                if (!selectedAnswer) {
                  btnClass += "border-slate-200 bg-white text-slate-700 hover:border-blue-500 hover:bg-blue-50";
                } else if (isCorrect) {
                  btnClass += "border-emerald-500 bg-emerald-50 text-emerald-700";
                } else if (isSelected && !isCorrect) {
                  btnClass += "border-red-500 bg-red-50 text-red-700";
                } else {
                  btnClass += "border-slate-200 bg-white text-slate-400 opacity-50";
                }

                return (
                  <button 
                    key={i}
                    onClick={() => handleAnswer(opt)}
                    disabled={!!selectedAnswer}
                    className={btnClass}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {gameState === 'completed' && (
          <div className="text-center py-8">
            <div className="w-20 h-20 bg-amber-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Trophy className="h-10 w-10 text-amber-500" />
            </div>
            <h2 className="text-2xl font-bold text-slate-800 mb-2">Level Completed!</h2>
            <p className="text-slate-500 text-sm mb-6">You scored {score} out of {questions.length}</p>
            <button 
              onClick={() => setGameState('menu')}
              className="bg-blue-600 text-white px-6 py-2 rounded-xl text-xs font-bold hover:bg-blue-700 inline-flex items-center gap-2"
            >
              Continue <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
