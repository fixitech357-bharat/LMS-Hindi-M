import { Response } from 'express';
import { AuthRequest } from '../middlewares/auth';
import { User } from '../models/User';
import { Role } from '@xtutiraiseup/shared';

export const getMe = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
       res.status(401).json({ message: 'Unauthorized' });
       return;
    }
    const user = await User.findById(req.user.id).select('-password');
    if (!user) {
       res.status(404).json({ message: 'User not found' });
       return;
    }
    res.json(user);
  } catch (error) {
    res.status(500).json({ message: 'Error retrieving user session' });
  }
};

export const getAllUsers = async (req: AuthRequest, res: Response) => {
  try {
    const users = await User.find().select('-password');
    res.json(users);
  } catch (error) {
    res.status(500).json({ message: 'Error retrieving users' });
  }
};

export const updateUserRole = async (req: AuthRequest, res: Response) => {
  try {
    const { userId, newRole } = req.body;
    const user = await User.findByIdAndUpdate(userId, { role: newRole }, { new: true }).select('-password');
    
    if (!user) {
       res.status(404).json({ message: 'User not found' });
       return;
    }
    
    res.json({ message: 'Role updated successfully', user });
  } catch (error) {
    res.status(500).json({ message: 'Error updating user role' });
  }
};

export const updateUserStatus = async (req: AuthRequest, res: Response) => {
  try {
    const { userId, newStatus } = req.body;
    const user = await User.findByIdAndUpdate(userId, { status: newStatus }, { new: true }).select('-password');
    
    if (!user) {
       res.status(404).json({ message: 'User not found' });
       return;
    }
    
    res.json({ message: 'Status updated successfully', user });
  } catch (error) {
    res.status(500).json({ message: 'Error updating user status' });
  }
};

export const updateUser = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { name, email, role, status, subscription, memberId } = req.body;
    
    // Check if trying to set a memberId that already exists
    if (memberId && memberId !== 'Pending') {
      const existing = await User.findOne({ memberId, _id: { $ne: id } });
      if (existing) {
         res.status(400).json({ message: 'Member ID already in use' });
         return;
      }
    }

    const user = await User.findByIdAndUpdate(
      id, 
      { name, email, role, status, subscription, memberId }, 
      { new: true }
    ).select('-password');
    
    if (!user) {
       res.status(404).json({ message: 'User not found' });
       return;
    }
    res.json({ message: 'User updated successfully', user });
  } catch (error) {
    res.status(500).json({ message: 'Error updating user' });
  }
};

export const deleteUser = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const user = await User.findByIdAndDelete(id);
    if (!user) {
       res.status(404).json({ message: 'User not found' });
       return;
    }
    res.json({ message: 'User deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error deleting user' });
  }
};
