import { Request, Response, NextFunction } from 'express';
import { Role } from '@xtutiraiseup/shared';
import jwt from 'jsonwebtoken';
import { User } from '../models/User';

export interface AuthRequest extends Request {
  user?: {
    id: string;
    email: string;
    role: Role;
    status: 'active' | 'blocked' | 'pending';
    subscription: 'Free' | 'Quick Start' | 'Kids Hindi' | 'Speak & Practice' | 'Personal Guidance' | 'Basic' | 'Premium' | 'Enterprise' | 'Silver' | 'Gold' | 'Platinum';
  };
}

const JWT_SECRET = process.env.JWT_SECRET || 'super_secret_jwt_key_for_local_dev';

export const requireAuth = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
       res.status(401).json({ message: 'Unauthorized' });
       return;
    }
    
    const token = authHeader.split(' ')[1];
    
    try {
      const decoded = jwt.verify(token, JWT_SECRET) as any;
      const dbUser = await User.findById(decoded.id);
      if (!dbUser) {
        res.status(401).json({ message: 'User record not found' });
        return;
      }
      if (dbUser.status === 'blocked') {
        res.status(403).json({ message: 'Your account is blocked' });
        return;
      }
      req.user = {
        id: dbUser._id.toString(),
        email: dbUser.email,
        role: dbUser.role as Role,
        status: dbUser.status,
        subscription: dbUser.subscription
      };
      next();
      return;
    } catch (jwtErr) {
      res.status(401).json({ message: 'Invalid token' });
      return;
    }
  } catch (error) {
    res.status(401).json({ message: 'Unauthorized' });
    return;
  }
};

export const requireRole = (roles: Role[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role)) {
       res.status(403).json({ message: 'Forbidden' });
       return;
    }
    next();
  };
};
