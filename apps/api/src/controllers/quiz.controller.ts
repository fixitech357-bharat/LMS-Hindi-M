import { Request, Response } from 'express';

const mockQuizzes = [
  {
    id: 'quiz_1',
    title: 'Beginner Greetings Vocabulary Quiz',
    courseId: '1',
    moduleId: 'mod_1',
    questions: [
      {
        id: 'q1',
        questionText: `What is the Devanagari representation of "Namaste"?`,
        options: ['नमस्ते', 'अलविदा', 'धन्यवाद', 'शुभ प्रभात'],
        correctOptionIndex: 0
      },
      {
        id: 'q2',
        questionText: `What does "धन्यवाद" (Dhanyavad) mean?`,
        options: ['Hello', 'Goodbye', 'Thank you', 'Please'],
        correctOptionIndex: 2
      }
    ],
    timeLimitSeconds: 300
  }
];

export const getQuizzes = async (req: Request, res: Response) => {
  res.json(mockQuizzes);
};

export const submitQuizAttempt = async (req: Request, res: Response) => {
  const { quizId, answers } = req.body; // array of indexes
  const quiz = mockQuizzes.find(q => q.id === quizId);
  if (!quiz) {
    res.status(404).json({ message: 'Quiz not found' });
    return;
  }

  let score = 0;
  quiz.questions.forEach((q, idx) => {
    if (answers[idx] === q.correctOptionIndex) {
      score++;
    }
  });

  res.json({
    score,
    totalQuestions: quiz.questions.length,
    percentage: (score / quiz.questions.length) * 100,
    passed: score >= quiz.questions.length / 2
  });
};
