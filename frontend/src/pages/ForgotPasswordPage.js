import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp";
import { toast } from 'sonner';
import axios from 'axios';
import { Mail, Lock, ArrowRight, ArrowLeft, KeyRound, CheckCircle2, Eye, EyeOff, RefreshCw } from 'lucide-react';

const API_URL = `${process.env.REACT_APP_BACKEND_URL}/api`;
const NEPAL_FLAG_LOGO = "https://upload.wikimedia.org/wikipedia/commons/thumb/9/9b/Flag_of_Nepal.svg/180px-Flag_of_Nepal.svg.png";

export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState('email'); // 'email' | 'code' | 'reset' | 'success'
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [resending, setResending] = useState(false);

  const handleRequestCode = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      await axios.post(`${API_URL}/auth/forgot-password`, { email });
      toast.success('If your email is registered, you will receive a reset code');
      setStep('code');
    } catch (error) {
      toast.error('Failed to send reset code. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyCode = async () => {
    if (code.length !== 6) {
      toast.error('Please enter the 6-digit code');
      return;
    }
    setStep('reset');
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    
    if (newPassword.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }

    if (newPassword !== confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }

    setLoading(true);

    try {
      await axios.post(`${API_URL}/auth/reset-password`, {
        email,
        code,
        new_password: newPassword
      });
      toast.success('Password reset successfully!');
      setStep('success');
    } catch (error) {
      const message = error.response?.data?.detail || 'Failed to reset password';
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  const handleResendCode = async () => {
    setResending(true);
    try {
      await axios.post(`${API_URL}/auth/forgot-password`, { email });
      toast.success('New reset code sent!');
    } catch (error) {
      toast.error('Failed to resend code');
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-[#F8F9FA]">
      <div className="w-full max-w-md">
        <div className="bg-white rounded-2xl shadow-xl p-8">
          {/* Logo */}
          <Link to="/" className="flex items-center justify-center gap-3 mb-8">
            <img src={NEPAL_FLAG_LOGO} alt="Digital Nepal" className="w-12 h-12 object-contain" />
            <div className="text-center">
              <h1 className="text-xl font-extrabold">
                <span className="text-[#D90429]">DIGITAL</span>
                <span className="text-[#003049]">-NEPAL</span>
              </h1>
            </div>
          </Link>

          {/* Step 1: Enter Email */}
          {step === 'email' && (
            <>
              <div className="text-center mb-8">
                <div className="w-16 h-16 rounded-full bg-[#003049]/10 flex items-center justify-center mx-auto mb-4">
                  <KeyRound className="w-8 h-8 text-[#003049]" />
                </div>
                <h2 className="text-2xl font-bold text-[#003049] mb-2">Forgot Password?</h2>
                <p className="text-[#64748B]">
                  Enter your email address and we'll send you a code to reset your password.
                </p>
              </div>

              <form onSubmit={handleRequestCode} className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="email" className="text-[#003049] font-medium">
                    Email Address
                  </Label>
                  <div className="relative">
                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#64748B]" />
                    <Input
                      id="email"
                      type="email"
                      placeholder="you@example.com"
                      className="pl-12 h-12 bg-[#F8F9FA] border-transparent focus:border-[#003049] focus:ring-1 focus:ring-[#003049]"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      data-testid="forgot-email-input"
                    />
                  </div>
                </div>

                <Button
                  type="submit"
                  className="w-full h-12 bg-[#D90429] hover:bg-[#B90322] text-white font-semibold"
                  disabled={loading}
                  data-testid="send-code-btn"
                >
                  {loading ? (
                    <div className="spinner"></div>
                  ) : (
                    <>
                      Send Reset Code
                      <ArrowRight className="ml-2 w-5 h-5" />
                    </>
                  )}
                </Button>
              </form>

              <div className="mt-6 pt-6 border-t border-[#E2E8F0] text-center">
                <Link to="/login" className="text-[#003049] font-medium hover:underline flex items-center justify-center gap-2">
                  <ArrowLeft className="w-4 h-4" />
                  Back to Login
                </Link>
              </div>
            </>
          )}

          {/* Step 2: Enter Code */}
          {step === 'code' && (
            <>
              <div className="text-center mb-8">
                <div className="w-16 h-16 rounded-full bg-[#D90429]/10 flex items-center justify-center mx-auto mb-4">
                  <Mail className="w-8 h-8 text-[#D90429]" />
                </div>
                <h2 className="text-2xl font-bold text-[#003049] mb-2">Check Your Email</h2>
                <p className="text-[#64748B]">
                  We've sent a 6-digit code to<br />
                  <span className="font-semibold text-[#003049]">{email}</span>
                </p>
              </div>

              <div className="flex justify-center mb-6">
                <InputOTP
                  maxLength={6}
                  value={code}
                  onChange={setCode}
                  data-testid="reset-otp-input"
                >
                  <InputOTPGroup>
                    <InputOTPSlot index={0} />
                    <InputOTPSlot index={1} />
                    <InputOTPSlot index={2} />
                    <InputOTPSlot index={3} />
                    <InputOTPSlot index={4} />
                    <InputOTPSlot index={5} />
                  </InputOTPGroup>
                </InputOTP>
              </div>

              <Button
                onClick={handleVerifyCode}
                className="w-full h-12 bg-[#D90429] hover:bg-[#B90322] text-white font-semibold mb-4"
                disabled={code.length !== 6}
                data-testid="verify-code-btn"
              >
                Continue
                <ArrowRight className="ml-2 w-5 h-5" />
              </Button>

              <div className="text-center">
                <p className="text-sm text-[#64748B] mb-2">Didn't receive the code?</p>
                <Button
                  variant="ghost"
                  onClick={handleResendCode}
                  disabled={resending}
                  className="text-[#D90429]"
                >
                  {resending ? (
                    <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                  ) : (
                    <RefreshCw className="w-4 h-4 mr-2" />
                  )}
                  Resend Code
                </Button>
              </div>

              <div className="mt-6 pt-6 border-t border-[#E2E8F0] text-center">
                <Button
                  variant="ghost"
                  onClick={() => setStep('email')}
                  className="text-[#64748B]"
                >
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Change Email
                </Button>
              </div>
            </>
          )}

          {/* Step 3: Set New Password */}
          {step === 'reset' && (
            <>
              <div className="text-center mb-8">
                <div className="w-16 h-16 rounded-full bg-[#003049]/10 flex items-center justify-center mx-auto mb-4">
                  <Lock className="w-8 h-8 text-[#003049]" />
                </div>
                <h2 className="text-2xl font-bold text-[#003049] mb-2">Set New Password</h2>
                <p className="text-[#64748B]">
                  Create a new password for your account
                </p>
              </div>

              <form onSubmit={handleResetPassword} className="space-y-5">
                <div className="space-y-2">
                  <Label htmlFor="newPassword" className="text-[#003049] font-medium">
                    New Password
                  </Label>
                  <div className="relative">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#64748B]" />
                    <Input
                      id="newPassword"
                      type={showPassword ? 'text' : 'password'}
                      placeholder="Enter new password"
                      className="pl-12 pr-12 h-12 bg-[#F8F9FA] border-transparent focus:border-[#003049] focus:ring-1 focus:ring-[#003049]"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      required
                      minLength={6}
                      data-testid="new-password-input"
                    />
                    <button
                      type="button"
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#003049]"
                      onClick={() => setShowPassword(!showPassword)}
                    >
                      {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="confirmPassword" className="text-[#003049] font-medium">
                    Confirm Password
                  </Label>
                  <div className="relative">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#64748B]" />
                    <Input
                      id="confirmPassword"
                      type={showPassword ? 'text' : 'password'}
                      placeholder="Confirm new password"
                      className="pl-12 h-12 bg-[#F8F9FA] border-transparent focus:border-[#003049] focus:ring-1 focus:ring-[#003049]"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      required
                      minLength={6}
                      data-testid="confirm-password-input"
                    />
                  </div>
                </div>

                <Button
                  type="submit"
                  className="w-full h-12 bg-[#D90429] hover:bg-[#B90322] text-white font-semibold mt-6"
                  disabled={loading}
                  data-testid="reset-password-btn"
                >
                  {loading ? (
                    <div className="spinner"></div>
                  ) : (
                    <>
                      Reset Password
                      <ArrowRight className="ml-2 w-5 h-5" />
                    </>
                  )}
                </Button>
              </form>
            </>
          )}

          {/* Step 4: Success */}
          {step === 'success' && (
            <>
              <div className="text-center">
                <div className="w-20 h-20 rounded-full bg-[#2E8B57]/10 flex items-center justify-center mx-auto mb-6">
                  <CheckCircle2 className="w-10 h-10 text-[#2E8B57]" />
                </div>
                <h2 className="text-2xl font-bold text-[#003049] mb-2">Password Reset!</h2>
                <p className="text-[#64748B] mb-8">
                  Your password has been successfully reset. You can now login with your new password.
                </p>

                <Link to="/login">
                  <Button
                    className="w-full h-12 bg-[#D90429] hover:bg-[#B90322] text-white font-semibold"
                    data-testid="login-now-btn"
                  >
                    Login Now
                    <ArrowRight className="ml-2 w-5 h-5" />
                  </Button>
                </Link>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
