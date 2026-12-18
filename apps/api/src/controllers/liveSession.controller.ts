import { Request, Response } from 'express';
import { LiveSession } from '../models/LiveSession';

const mockSessions = [
  {
    id: 's1',
    title: 'Hindi Pronunciation Practise',
    description: 'Learn to speak with correct phonetic alignment.',
    tutorId: '3',
    tutorName: 'Tutor Ramesh',
    startTime: new Date(Date.now() + 3600000).toISOString(), // 1 hour from now
    durationMinutes: 45,
    meetingLink: 'https://meet.jit.si/QuickHindiPronunciation',
    roomName: 'QuickHindiPronunciation',
    status: 'scheduled'
  },
  {
    id: 's2',
    title: 'Corporate Hindi Basics',
    description: 'Hindi phrases for corporate environments.',
    tutorId: '3',
    tutorName: 'Tutor Ramesh',
    startTime: new Date(Date.now() - 3600000).toISOString(), // 1 hour ago
    durationMinutes: 60,
    meetingLink: 'https://meet.jit.si/QuickHindiCorporateBasics',
    roomName: 'QuickHindiCorporateBasics',
    status: 'completed'
  }
];

export const getSessions = async (req: Request, res: Response) => {
  res.json(mockSessions);
};

export const createSession = async (req: Request, res: Response) => {
  const { title, description, tutorName, startTime, durationMinutes } = req.body;
  const roomName = `QuickHindi_${title.replace(/\s+/g, '')}_${Math.floor(Math.random() * 1000)}`;
  const newSession = {
    id: `s_${mockSessions.length + 1}`,
    title,
    description,
    tutorId: '3',
    tutorName: tutorName || 'Tutor Ramesh',
    startTime: startTime || new Date().toISOString(),
    durationMinutes: durationMinutes || 60,
    meetingLink: `https://meet.jit.si/${roomName}`,
    roomName,
    status: 'scheduled' as const
  };
  mockSessions.push(newSession);
  res.status(201).json(newSession);
};
