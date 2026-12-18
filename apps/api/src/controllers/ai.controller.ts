import { Request, Response } from 'express';
import { GeminiService } from '../services/gemini.service';

export const askAi = async (req: Request, res: Response) => {
  const { prompt } = req.body;
  if (!prompt) {
    res.status(400).json({ message: 'Prompt is required' });
    return;
  }
  try {
    const response = await GeminiService.generateHindiHelper(prompt);
    res.json({ response });
  } catch (error) {
    res.status(500).json({ message: 'Error processing AI helper request' });
  }
};

export const generateQuizAI = async (req: Request, res: Response) => {
  const { topic } = req.body;
  try {
    const questions = await GeminiService.generateQuiz(topic || 'general');
    res.json({ questions });
  } catch (error) {
    res.status(500).json({ message: 'Error generating AI quiz questions' });
  }
};
