import { Router } from 'express';
import { User } from '../models/User';
import { OTP } from '../models/OTP';
import { EmailService } from '../services/email.service';
import jwt from 'jsonwebtoken';
import { requireAuth, AuthRequest } from '../middlewares/auth';
import { OAuth2Client } from 'google-auth-library';
import { Counter } from '../models/Counter';

const router = Router();
const JWT_SECRET = process.env.JWT_SECRET || 'super_secret_jwt_key_for_local_dev';

async function generateMemberId(): Promise<string> {
  const prefix = process.env.APP_PREFIX || 'QHL';
  const year = new Date().getFullYear();
  const counterId = `memberId_${prefix}`;
  const counter = await Counter.findByIdAndUpdate(
    counterId,
    { $inc: { seq: 1 } },
    { new: true, upsert: true }
  );
  const sequence = String(counter.seq).padStart(6, '0');
  return `${prefix}-${year}-${sequence}`;
}

// Send Register OTP
router.post('/send-register-otp', async (req, res) => {
  try {
    const { email, name } = req.body;
    if (!email || !name) {
       res.status(400).json({ message: 'Name and email are required' });
       return;
    }
    const existing = await User.findOne({ email });
    if (existing) {
       res.status(400).json({ message: 'Email already registered' });
       return;
    }
    const otp = EmailService.generateOTP();
    await OTP.findOneAndUpdate(
      { email, type: 'register' },
      { otp, createdAt: new Date() },
      { upsert: true, new: true }
    );
    if (!process.env.SMTP_USER) {
      res.json({ message: `Test mode: Your OTP is ${otp}` });
    } else {
      await EmailService.sendOTP(email, otp, 'register');
      res.json({ message: 'OTP sent to your email' });
    }
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
});

// Register User
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, otp } = req.body;
    if (!name || !email || !password || !otp) {
       res.status(400).json({ message: 'Name, email, password, and OTP are required' });
       return;
    }

    const otpRecord = await OTP.findOne({ email, otp, type: 'register' });
    if (!otpRecord) {
       res.status(400).json({ message: 'Invalid or expired OTP' });
       return;
    }

    const existing = await User.findOne({ email });
    if (existing) {
       res.status(400).json({ message: 'Email already registered' });
       return;
    }

    const memberId = await generateMemberId();

    const user = new User({
      name,
      email,
      password,
      role: 'student',
      status: 'active',
      subscription: 'Free',
      memberId,
      memberSince: new Date()
    });

    await user.save();
    await OTP.deleteOne({ _id: otpRecord._id });

    const token = jwt.sign({ id: user._id, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
    res.status(201).json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        status: user.status,
        subscription: user.subscription,
        memberId: user.memberId,
        memberSince: user.memberSince
      }
    });
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
});

// Login User
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
       res.status(400).json({ message: 'Email and password are required' });
       return;
    }

    const user = await User.findOne({ email });
    if (!user) {
       res.status(401).json({ message: 'Invalid email or password' });
       return;
    }

    if (user.status === 'blocked') {
       res.status(403).json({ message: 'Your account has been deactivated' });
       return;
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
       res.status(401).json({ message: 'Invalid email or password' });
       return;
    }

    if (!user.memberId) {
      user.memberId = await generateMemberId();
      user.memberSince = new Date();
      await user.save();
    }

    const token = jwt.sign({ id: user._id, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
    res.json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        status: user.status,
        subscription: user.subscription,
        memberId: user.memberId,
        memberSince: user.memberSince
      }
    });
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
});

// Forgot Password
router.post('/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email });
    if (!user) {
       res.status(404).json({ message: 'User with this email not found' });
       return;
    }

    const otp = EmailService.generateOTP();
    await OTP.findOneAndUpdate(
      { email, type: 'forgot_password' },
      { otp, createdAt: new Date() },
      { upsert: true, new: true }
    );
    if (!process.env.SMTP_USER) {
      res.json({ message: `Test mode: Your OTP is ${otp}` });
    } else {
      await EmailService.sendOTP(email, otp, 'forgot_password');
      res.json({ message: 'OTP sent to your email' });
    }
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
});

// Reset Password
router.post('/reset-password', async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body;
    if (!email || !otp || !newPassword) {
      res.status(400).json({ message: 'Email, OTP, and new password are required' });
      return;
    }

    const otpRecord = await OTP.findOne({ email, otp, type: 'forgot_password' });
    if (!otpRecord) {
      res.status(400).json({ message: 'Invalid or expired OTP' });
      return;
    }

    const user = await User.findOne({ email });
    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    user.password = newPassword;
    await user.save();
    await OTP.deleteOne({ _id: otpRecord._id });

    res.json({ message: 'Password reset successfully' });
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
});

// Seed Initial Admin (Run once)
router.get('/seed-admin', async (req, res) => {
  try {
    const adminExists = await User.findOne({ role: 'admin' });
    if (adminExists) {
      res.status(400).json({ message: 'Admin already exists' });
      return;
    }
    
    const adminUser = new User({
      name: 'Admin',
      email: 'admin@quickhindilearning.com',
      password: 'password123', // Please change immediately after login
      role: 'admin',
      status: 'active',
      subscription: 'Free',
      userIdCode: 'QHL-ADM-0001'
    });
    
    await adminUser.save();
    res.json({ message: 'Admin created successfully', email: 'admin@quickhindilearning.com', password: 'password123' });
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
});

// Update Profile Settings
router.put('/settings', requireAuth, async (req: AuthRequest, res) => {
  try {
    if (!req.user) {
       res.status(401).json({ message: 'Unauthorized' });
       return;
    }
    const { name, email, password } = req.body;
    const dbUser = await User.findById(req.user.id);
    if (!dbUser) {
       res.status(404).json({ message: 'User not found' });
       return;
    }

    if (name) dbUser.name = name;
    if (email) dbUser.email = email;
    if (password) dbUser.password = password; // pre-save hook will hash it automatically

    await dbUser.save();
    res.json({
      message: 'Profile updated successfully',
      user: {
        id: dbUser._id,
        name: dbUser.name,
        email: dbUser.email,
        role: dbUser.role,
        status: dbUser.status,
        subscription: dbUser.subscription,
        memberId: dbUser.memberId,
        memberSince: dbUser.memberSince
      }
    });
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
});

// Google OAuth Login/Register
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID || '';
const googleClient = new OAuth2Client(GOOGLE_CLIENT_ID);

router.post('/google', async (req, res) => {
  try {
    const { idToken } = req.body;
    if (!idToken) {
       res.status(400).json({ message: 'idToken is required' });
       return;
    }

    let payload;
    if (!GOOGLE_CLIENT_ID) {
      res.status(500).json({ message: 'Google OAuth is not configured. Missing GOOGLE_CLIENT_ID.' });
      return;
    }

    const ticket = await googleClient.verifyIdToken({
      idToken,
      audience: GOOGLE_CLIENT_ID,
    });
    payload = ticket.getPayload();

    if (!payload || !payload.email) {
      res.status(400).json({ message: 'Invalid Google token' });
      return;
    }

    let user = await User.findOne({ 
      $or: [
        { googleId: payload.sub },
        { email: payload.email }
      ]
    });

    if (!user) {
      // Register new Google user
      const memberId = await generateMemberId();
      user = new User({
        googleId: payload.sub,
        name: payload.name || 'User',
        email: payload.email,
        avatar: payload.picture,
        authProvider: 'google',
        role: 'student',
        status: 'active',
        subscription: 'Free',
        userIdCode: `QHL-STU-2026-${String(Math.floor(Math.random() * 9999)).padStart(4, '0')}`,
        memberId,
        memberSince: new Date()
      });
      await user.save();
    } else {
      // Update existing user with Google info if missing
      let modified = false;
      if (!user.googleId) {
        user.googleId = payload.sub;
        user.authProvider = 'google';
        modified = true;
      }
      if (!user.avatar && payload.picture) {
        user.avatar = payload.picture;
        modified = true;
      }
      if (!user.userIdCode) {
        const prefix = user.role === 'student' ? 'STU' : user.role === 'tutor' ? 'TUT' : 'ADM';
        user.userIdCode = `QHL-${prefix}-2026-${String(Math.floor(Math.random() * 9999)).padStart(4, '0')}`;
        modified = true;
      }
      if (!user.memberId) {
        user.memberId = await generateMemberId();
        user.memberSince = new Date();
        modified = true;
      }
      if (modified) {
        await user.save();
      }
    }

    if (user.status === 'blocked') {
      res.status(403).json({ message: 'Your account has been deactivated' });
      return;
    }

    const token = jwt.sign({ id: user._id, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
    res.json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        status: user.status,
        subscription: user.subscription,
        avatar: user.avatar,
        userIdCode: user.userIdCode,
        memberId: user.memberId,
        memberSince: user.memberSince
      }
    });
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
});

// GET /auth/settings - Get current user profile/settings
router.get('/settings', requireAuth, async (req: any, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    if (!user) { res.status(404).json({ message: 'User not found' }); return; }
    
    if (!user.memberId) {
      user.memberId = await generateMemberId();
      user.memberSince = new Date();
      await user.save();
    }
    
    res.json(user);
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /auth/settings - Update current user profile
router.put('/settings', requireAuth, async (req: any, res) => {
  try {
    const { name, bio, avatar, phone } = req.body;
    const user = await User.findByIdAndUpdate(
      req.user.id,
      { $set: { name, bio, avatar, phone } },
      { new: true }
    ).select('-password');
    res.json(user);
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
});

export default router;
