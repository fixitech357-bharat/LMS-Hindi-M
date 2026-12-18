import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { Button } from '../components/ui/button';
import { Role } from '@xtutiraiseup/shared';
import { Mail, Lock, User as UserIcon, ArrowRight, ShieldCheck, HelpCircle } from 'lucide-react';
import { GoogleLogin } from '@react-oauth/google';
import toast from 'react-hot-toast';

const loginSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters')
});

const GOOGLE_ENABLED = !!import.meta.env.VITE_GOOGLE_CLIENT_ID;

/* Brand logo mark: orange circle with "अ" */
const BrandMark: React.FC<{ className?: string }> = ({ className = 'h-12 w-12' }) => (
  <svg className={className} viewBox="0 0 64 64" role="img" aria-label="Quick Hindi Learning logo">
    <defs>
      <linearGradient id="qhlBrand" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#FFB347" />
        <stop offset="55%" stopColor="#F97316" />
        <stop offset="100%" stopColor="#C94C00" />
      </linearGradient>
    </defs>
    <circle cx="32" cy="32" r="30" fill="url(#qhlBrand)" />
    <circle cx="32" cy="32" r="28.2" fill="none" stroke="#fff" strokeWidth="1" opacity=".55" />
    <text x="32" y="43" textAnchor="middle" fontFamily="'Noto Sans Devanagari','Nirmala UI',sans-serif" fontSize="28" fontWeight="700" fill="#fff">अ</text>
    <path d="M22 51 Q32 46 42 51" stroke="#fff" strokeWidth="1.5" fill="none" strokeLinecap="round" opacity=".75" />
  </svg>
);

const BrandHeader: React.FC = () => (
  <div className="flex items-center justify-center gap-2.5 mb-4">
    <BrandMark className="h-12 w-12 flex-shrink-0" />
    <div className="text-left leading-tight">
      <div className="font-extrabold text-slate-800 text-base">Quick Hindi Learning</div>
      <div className="text-[9px] font-semibold text-slate-400 uppercase tracking-widest">by XSympan Technologies</div>
    </div>
  </div>
);

const registerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  role: z.nativeEnum(Role)
});

interface AuthPagesProps {
  onLoginSuccess: (token: string, user: any) => void;
}

export const Login: React.FC<AuthPagesProps> = ({ onLoginSuccess }) => {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});

    const validation = loginSchema.safeParse({ email, password });
    if (!validation.success) {
      const fieldErrors: Record<string, string> = {};
      validation.error.issues.forEach(issue => {
        if (issue.path[0]) fieldErrors[issue.path[0] as string] = issue.message;
      });
      setErrors(fieldErrors);
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL ?? (import.meta.env.PROD ? '' : 'http://localhost:4000')}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Login failed');

      onLoginSuccess(data.token, data.user);
      toast.success('Successfully logged in');
      navigate('/dashboard');
    } catch (err: any) {
      toast.error(err.message || 'Invalid credentials');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSuccess = async (credentialResponse: any) => {
    try {
      setLoading(true);
      const res = await fetch(`${import.meta.env.VITE_API_URL ?? (import.meta.env.PROD ? '' : 'http://localhost:4000')}/api/v1/auth/google`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken: credentialResponse.credential })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Google Login failed');
      onLoginSuccess(data.token, data.user);
      navigate('/dashboard');
      toast.success('Successfully logged in with Google');
    } catch (err: any) {
      toast.error(err.message || 'Google login failed');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleError = () => {
    toast.error('Google authentication failed');
  };

  return (
    <div className="relative min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <a href={import.meta.env.BASE_URL} className="absolute top-5 left-5 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-orange-600 transition-colors"><ArrowRight className="h-3.5 w-3.5 rotate-180" /> Back to Home</a>
      <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 p-8 shadow-xl">
        <div className="text-center mb-8">
          <BrandHeader />
          <h2 className="text-xl font-bold text-slate-800">Welcome Back</h2>
          <p className="text-xs text-slate-400 mt-1">Sign in to your Quick Hindi Learning portal</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-[10px] font-semibold text-slate-400 uppercase mb-1">Email Address</label>
            <div className="relative">
              <Mail className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full border border-slate-200 rounded-lg pl-10 pr-4 py-2 text-xs outline-none focus:border-blue-500 transition-colors"
              />
            </div>
            {errors.email && <span className="text-[10px] text-red-500 mt-1 block">{errors.email}</span>}
          </div>

          <div>
            <label className="block text-[10px] font-semibold text-slate-400 uppercase mb-1">Password</label>
            <div className="relative">
              <Lock className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full border border-slate-200 rounded-lg pl-10 pr-4 py-2 text-xs outline-none focus:border-blue-500 transition-colors"
              />
            </div>
            {errors.password && <span className="text-[10px] text-red-500 mt-1 block">{errors.password}</span>}
          </div>

          <div className="flex justify-between items-center text-xs">
            <button type="button" onClick={() => navigate('/forgot-password')} className="text-blue-600 hover:underline">Forgot Password?</button>
            <button type="button" onClick={() => navigate('/register')} className="text-slate-500 hover:underline">Create Account</button>
          </div>

          <Button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-xs py-2.5 h-auto gap-2" disabled={loading}>
            {loading ? 'Signing in...' : 'Sign In'} <ArrowRight className="h-3 w-3" />
          </Button>

          {GOOGLE_ENABLED && (
            <>
              <div className="relative my-6">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-slate-200"></div>
                </div>
                <div className="relative flex justify-center text-[10px]">
                  <span className="bg-white px-2 text-slate-400 uppercase tracking-widest font-semibold">Or continue with</span>
                </div>
              </div>

              <div className="flex justify-center w-full">
                <GoogleLogin
                  onSuccess={handleGoogleSuccess}
                  onError={handleGoogleError}
                  useOneTap
                />
              </div>
            </>
          )}
        </form>
      </div>
    </div>
  );
};

import { TermsAndConditions } from '../components/TermsAndConditions';

export const Register: React.FC<AuthPagesProps> = ({ onLoginSuccess }) => {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [otp, setOtp] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<Role>(Role.STUDENT);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [showTerms, setShowTerms] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});

    const validation = registerSchema.safeParse({ name, email, password, role });
    if (!validation.success) {
      const fieldErrors: Record<string, string> = {};
      validation.error.issues.forEach(issue => {
        if (issue.path[0]) fieldErrors[issue.path[0] as string] = issue.message;
      });
      setErrors(fieldErrors);
      return;
    }

    setLoading(true);
    try {
      if (step === 1) {
        const res = await fetch(`${import.meta.env.VITE_API_URL ?? (import.meta.env.PROD ? '' : 'http://localhost:4000')}/api/v1/auth/send-register-otp`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, email })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || 'Failed to send OTP');
        toast.success(data.message);
        setStep(2);
      } else {
        const res = await fetch(`${import.meta.env.VITE_API_URL ?? (import.meta.env.PROD ? '' : 'http://localhost:4000')}/api/v1/auth/register`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, email, password, role, otp })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || 'Registration failed');

        onLoginSuccess(data.token, data.user);
        toast.success('Successfully registered');
        navigate('/dashboard');
      }
    } catch (err: any) {
      toast.error(err.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSuccess = async (credentialResponse: any) => {
    try {
      setLoading(true);
      const res = await fetch(`${import.meta.env.VITE_API_URL ?? (import.meta.env.PROD ? '' : 'http://localhost:4000')}/api/v1/auth/google`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken: credentialResponse.credential })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Google Login failed');
      onLoginSuccess(data.token, data.user);
      navigate('/dashboard');
      toast.success('Successfully registered with Google');
    } catch (err: any) {
      toast.error(err.message || 'Google registration failed');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleError = () => {
    toast.error('Google authentication failed');
  };

  return (
    <div className="relative min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <a href={import.meta.env.BASE_URL} className="absolute top-5 left-5 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-orange-600 transition-colors"><ArrowRight className="h-3.5 w-3.5 rotate-180" /> Back to Home</a>
      {showTerms && (
        <TermsAndConditions 
          onAccept={() => { setAcceptedTerms(true); setShowTerms(false); }} 
          onDecline={() => setShowTerms(false)} 
        />
      )}
      <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 p-8 shadow-xl">
        <div className="text-center mb-8">
          <BrandHeader />
          <h2 className="text-xl font-bold text-slate-800">Create Account</h2>
          <p className="text-xs text-slate-400 mt-1">Get started with Hindi lessons</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {step === 1 ? (
            <>
              <div>
                <label className="block text-[10px] font-semibold text-slate-400 uppercase mb-1">Full Name</label>
            <div className="relative">
              <UserIcon className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="Ramesh Kumar"
                className="w-full border border-slate-200 rounded-lg pl-10 pr-4 py-2 text-xs outline-none focus:border-blue-500 transition-colors"
              />
            </div>
            {errors.name && <span className="text-[10px] text-red-500 mt-1 block">{errors.name}</span>}
          </div>

          <div>
            <label className="block text-[10px] font-semibold text-slate-400 uppercase mb-1">Email Address</label>
            <div className="relative">
              <Mail className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full border border-slate-200 rounded-lg pl-10 pr-4 py-2 text-xs outline-none focus:border-blue-500 transition-colors"
              />
            </div>
            {errors.email && <span className="text-[10px] text-red-500 mt-1 block">{errors.email}</span>}
          </div>

          <div>
            <label className="block text-[10px] font-semibold text-slate-400 uppercase mb-1">Password</label>
            <div className="relative">
              <Lock className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full border border-slate-200 rounded-lg pl-10 pr-4 py-2 text-xs outline-none focus:border-blue-500 transition-colors"
              />
            </div>
            {errors.password && <span className="text-[10px] text-red-500 mt-1 block">{errors.password}</span>}
          </div>



          <div className="flex items-start gap-2">
            <input 
              type="checkbox" 
              id="terms" 
              checked={acceptedTerms} 
              onChange={e => setAcceptedTerms(e.target.checked)} 
              className="mt-0.5 rounded border-slate-300 text-orange-600 focus:ring-orange-500" 
            />
            <label htmlFor="terms" className="text-[10px] text-slate-500 leading-tight">
              I agree to the <button type="button" onClick={() => setShowTerms(true)} className="text-blue-600 hover:underline font-bold">Terms & Conditions</button>
            </label>
          </div>

          <div className="text-center text-xs pt-2">
            <button type="button" onClick={() => navigate('/login')} className="text-blue-600 hover:underline">Already have an account? Sign In</button>
          </div>

          <Button type="submit" className="w-full bg-orange-600 hover:bg-orange-700 text-xs py-2.5 h-auto gap-2" disabled={loading || !acceptedTerms}>
            {loading ? 'Sending OTP...' : 'Register'} <ArrowRight className="h-3 w-3" />
          </Button>

          {GOOGLE_ENABLED && (
            <div className="relative my-6">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-200"></div>
              </div>
              <div className="relative flex justify-center text-[10px]">
                <span className="bg-white px-2 text-slate-400 uppercase tracking-widest font-semibold">Or continue with</span>
              </div>
            </div>
          )}
          </>
          ) : (
            <>
              <div>
                <label className="block text-[10px] font-semibold text-slate-400 uppercase mb-1">Verification Code (OTP)</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    value={otp}
                    onChange={e => setOtp(e.target.value)}
                    placeholder="123456"
                    className="w-full border border-slate-200 rounded-lg pl-10 pr-4 py-2 text-xs outline-none focus:border-blue-500 transition-colors"
                  />
                </div>
              </div>
              <Button type="submit" className="w-full bg-orange-600 hover:bg-orange-700 text-xs py-2.5 h-auto gap-2" disabled={loading || !otp}>
                {loading ? 'Verifying...' : 'Verify & Create Account'} <ArrowRight className="h-3 w-3" />
              </Button>
              <div className="text-center text-xs pt-2">
                <button type="button" onClick={() => setStep(1)} className="text-blue-600 hover:underline">Back</button>
              </div>
            </>
          )}

          {step === 1 && GOOGLE_ENABLED && (
            <div className="flex justify-center w-full">
              <GoogleLogin
                onSuccess={handleGoogleSuccess}
                onError={handleGoogleError}
                useOneTap
              />
            </div>
          )}
        </form>
      </div>
    </div>
  );
};

export const ForgotPassword: React.FC = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!email) {
      toast.error('Email is required');
      return;
    }

    setLoading(true);
    try {
      if (step === 1) {
        const res = await fetch(`${import.meta.env.VITE_API_URL ?? (import.meta.env.PROD ? '' : 'http://localhost:4000')}/api/v1/auth/forgot-password`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || 'Failed to request reset');

        toast.success(data.message);
        setStep(2);
      } else {
        const res = await fetch(`${import.meta.env.VITE_API_URL ?? (import.meta.env.PROD ? '' : 'http://localhost:4000')}/api/v1/auth/reset-password`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, otp, newPassword })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || 'Failed to reset password');

        toast.success(data.message);
        navigate('/login');
      }
    } catch (err: any) {
      toast.error(err.message || 'Failed to request reset');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <a href={import.meta.env.BASE_URL} className="absolute top-5 left-5 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-orange-600 transition-colors"><ArrowRight className="h-3.5 w-3.5 rotate-180" /> Back to Home</a>
      <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 p-8 shadow-xl">
        <div className="text-center mb-8">
          <BrandHeader />
          <h2 className="text-xl font-bold text-slate-800">Reset Password</h2>
          <p className="text-xs text-slate-400 mt-1">Enter your email and we'll send you a recovery link</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {step === 1 ? (
            <>
              <div>
                <label className="block text-[10px] font-semibold text-slate-400 uppercase mb-1">Email Address</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    type="email"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full border border-slate-200 rounded-lg pl-10 pr-4 py-2 text-xs outline-none focus:border-blue-500 transition-colors"
                  />
                </div>
              </div>

              <div className="text-center text-xs">
                <button type="button" onClick={() => navigate('/login')} className="text-blue-600 hover:underline">Back to Login</button>
              </div>

              <Button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-xs py-2.5 h-auto" disabled={loading}>
                {loading ? 'Sending...' : 'Send OTP'}
              </Button>
            </>
          ) : (
            <>
              <div>
                <label className="block text-[10px] font-semibold text-slate-400 uppercase mb-1">Enter OTP</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    value={otp}
                    onChange={e => setOtp(e.target.value)}
                    placeholder="123456"
                    className="w-full border border-slate-200 rounded-lg pl-10 pr-4 py-2 text-xs outline-none focus:border-blue-500 transition-colors"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-slate-400 uppercase mb-1">New Password</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    type="password"
                    value={newPassword}
                    onChange={e => setNewPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full border border-slate-200 rounded-lg pl-10 pr-4 py-2 text-xs outline-none focus:border-blue-500 transition-colors"
                  />
                </div>
              </div>

              <div className="text-center text-xs">
                <button type="button" onClick={() => setStep(1)} className="text-blue-600 hover:underline">Back</button>
              </div>

              <Button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-xs py-2.5 h-auto" disabled={loading}>
                {loading ? 'Resetting...' : 'Reset Password'}
              </Button>
            </>
          )}
        </form>
      </div>
    </div>
  );
};
