import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { Mail, Lock, ArrowRight, Eye, EyeOff } from 'lucide-react';

const NEPAL_FLAG_LOGO = "https://upload.wikimedia.org/wikipedia/commons/thumb/9/9b/Flag_of_Nepal.svg/180px-Flag_of_Nepal.svg.png";

export default function LoginPage() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const user = await login(formData.email, formData.password);
      toast.success(`Welcome back, ${user.full_name}!`);
      navigate('/dashboard');
    } catch (error) {
      const message = error.response?.data?.detail || 'Invalid email or password';
      if (message.includes('verify your email')) {
        toast.error('Please verify your email first');
        navigate('/register', { state: { email: formData.email } });
      } else {
        toast.error(message);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex">
      {/* Left Panel - Form */}
      <div className="flex-1 flex items-center justify-center p-6 md:p-12 bg-white">
        <div className="w-full max-w-md">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-3 mb-12">
            <img 
              src={NEPAL_FLAG_LOGO} 
              alt="Digital Nepal" 
              className="w-14 h-14 object-contain drop-shadow-md"
            />
            <div>
              <h1 className="text-xl font-extrabold">
                <span className="text-[#D90429]">DIGITAL</span>
                <span className="text-[#003049]">-NEPAL</span>
              </h1>
              <p className="text-[10px] text-[#64748B] tracking-wider">YOUR VOTE FOR BETTER TOMORROW</p>
            </div>
          </Link>

          {/* Header */}
          <div className="mb-8">
            <h2 className="text-3xl font-bold text-[#003049] mb-2">Welcome back</h2>
            <p className="text-[#64748B]">
              Enter your credentials to access your voter account
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-6">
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
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  required
                  data-testid="login-email-input"
                />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="password" className="text-[#003049] font-medium">
                  Password
                </Label>
                <Link 
                  to="/forgot-password" 
                  className="text-sm text-[#D90429] hover:underline"
                  data-testid="forgot-password-link"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#64748B]" />
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Enter your password"
                  className="pl-12 pr-12 h-12 bg-[#F8F9FA] border-transparent focus:border-[#003049] focus:ring-1 focus:ring-[#003049]"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  required
                  data-testid="login-password-input"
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

            <Button
              type="submit"
              className="w-full h-12 bg-[#D90429] hover:bg-[#B90322] text-white font-semibold btn-lift"
              disabled={loading}
              data-testid="login-submit-btn"
            >
              {loading ? (
                <div className="spinner"></div>
              ) : (
                <>
                  Sign In
                  <ArrowRight className="ml-2 w-5 h-5" />
                </>
              )}
            </Button>
          </form>

          {/* Footer */}
          <p className="mt-8 text-center text-[#64748B]">
            Don't have an account?{' '}
            <Link 
              to="/register" 
              className="text-[#D90429] font-semibold hover:underline"
              data-testid="register-link"
            >
              Register to Vote
            </Link>
          </p>
        </div>
      </div>

      {/* Right Panel - Image */}
      <div className="hidden lg:block lg:w-1/2 relative">
        <div 
          className="absolute inset-0 bg-cover bg-center"
          style={{ 
            backgroundImage: `url('https://images.unsplash.com/photo-1745165415773-c08fc1c2bbcd?crop=entropy&cs=srgb&fm=jpg&q=85')` 
          }}
        >
          <div className="absolute inset-0 bg-[#003049]/80"></div>
        </div>
        
        <div className="relative z-10 h-full flex flex-col justify-end p-12">
          <blockquote className="text-white">
            <p className="text-2xl font-medium mb-4 leading-relaxed">
              "Every voice matters in a democracy. Your vote is your power to shape the future of Nepal."
            </p>
            <footer className="text-white/70">
              — Nepal Election Commission
            </footer>
          </blockquote>
        </div>
      </div>
    </div>
  );
}
