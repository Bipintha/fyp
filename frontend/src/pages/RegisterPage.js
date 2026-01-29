import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { toast } from 'sonner';
import axios from 'axios';
import { User, Mail, Lock, CreditCard, Calendar, ArrowRight, Eye, EyeOff } from 'lucide-react';

const NEPAL_FLAG_LOGO = "https://upload.wikimedia.org/wikipedia/commons/thumb/9/9b/Flag_of_Nepal.svg/180px-Flag_of_Nepal.svg.png";

const API_URL = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function RegisterPage() {
  const navigate = useNavigate();
  const { register } = useAuth();
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [provinces, setProvinces] = useState([]);
  const [districts, setDistricts] = useState([]);
  const [formData, setFormData] = useState({
    full_name: '',
    email: '',
    password: '',
    citizenship_number: '',
    province_id: '',
    district: '',
    date_of_birth: ''
  });

  useEffect(() => {
    fetchProvinces();
  }, []);

  useEffect(() => {
    if (formData.province_id) {
      fetchDistricts(formData.province_id);
    } else {
      setDistricts([]);
    }
  }, [formData.province_id]);

  const fetchProvinces = async () => {
    try {
      const response = await axios.get(`${API_URL}/nepal/provinces`);
      setProvinces(response.data);
    } catch (error) {
      console.error('Failed to fetch provinces:', error);
    }
  };

  const fetchDistricts = async (provinceId) => {
    try {
      const response = await axios.get(`${API_URL}/nepal/districts/${provinceId}`);
      setDistricts(response.data);
      setFormData(prev => ({ ...prev, district: '' }));
    } catch (error) {
      console.error('Failed to fetch districts:', error);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.province_id || !formData.district) {
      toast.error('Please select your province and district');
      return;
    }

    setLoading(true);

    try {
      const userData = {
        ...formData,
        province_id: parseInt(formData.province_id)
      };
      await register(userData);
      toast.success('Registration successful! Welcome to Nepal Ballot.');
      navigate('/dashboard');
    } catch (error) {
      const message = error.response?.data?.detail || 'Registration failed. Please try again.';
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex">
      {/* Left Panel - Image */}
      <div className="hidden lg:block lg:w-2/5 relative">
        <div 
          className="absolute inset-0 bg-cover bg-center"
          style={{ 
            backgroundImage: `url('https://images.unsplash.com/photo-1667184087086-ac955d1f300d?crop=entropy&cs=srgb&fm=jpg&q=85')` 
          }}
        >
          <div className="absolute inset-0 bg-[#003049]/80"></div>
        </div>
        
        <div className="relative z-10 h-full flex flex-col justify-between p-12">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-3">
            <img 
              src={NEPAL_FLAG_LOGO} 
              alt="Digital Nepal" 
              className="w-14 h-14 object-contain drop-shadow-lg"
            />
            <div>
              <h1 className="text-xl font-extrabold">
                <span className="text-[#D90429]">DIGITAL</span>
                <span className="text-white">-NEPAL</span>
              </h1>
              <p className="text-[10px] text-white/60 tracking-wider">YOUR VOTE FOR BETTER TOMORROW</p>
            </div>
          </Link>

          <div>
            <h2 className="text-3xl font-bold text-white mb-4">
              Join the Digital<br />Democracy Revolution
            </h2>
            <p className="text-white/70 leading-relaxed">
              Register now to participate in elections and make your voice heard. 
              Your vote shapes the future of Nepal.
            </p>
          </div>
        </div>
      </div>

      {/* Right Panel - Form */}
      <div className="flex-1 flex items-center justify-center p-6 md:p-12 bg-white overflow-y-auto">
        <div className="w-full max-w-lg">
          {/* Mobile Logo */}
          <Link to="/" className="lg:hidden flex items-center gap-3 mb-8">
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
            <h2 className="text-3xl font-bold text-[#003049] mb-2">Register to Vote</h2>
            <p className="text-[#64748B]">
              Create your voter account with your official details
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Full Name */}
            <div className="space-y-2">
              <Label htmlFor="full_name" className="text-[#003049] font-medium">
                Full Name (as per Citizenship)
              </Label>
              <div className="relative">
                <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#64748B]" />
                <Input
                  id="full_name"
                  type="text"
                  placeholder="Ram Bahadur Thapa"
                  className="pl-12 h-12 bg-[#F8F9FA] border-transparent focus:border-[#003049] focus:ring-1 focus:ring-[#003049]"
                  value={formData.full_name}
                  onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                  required
                  data-testid="register-fullname-input"
                />
              </div>
            </div>

            {/* Email */}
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
                  data-testid="register-email-input"
                />
              </div>
            </div>

            {/* Password */}
            <div className="space-y-2">
              <Label htmlFor="password" className="text-[#003049] font-medium">
                Password
              </Label>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#64748B]" />
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Create a strong password"
                  className="pl-12 pr-12 h-12 bg-[#F8F9FA] border-transparent focus:border-[#003049] focus:ring-1 focus:ring-[#003049]"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  required
                  minLength={6}
                  data-testid="register-password-input"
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

            {/* Citizenship Number */}
            <div className="space-y-2">
              <Label htmlFor="citizenship_number" className="text-[#003049] font-medium">
                Citizenship Number
              </Label>
              <div className="relative">
                <CreditCard className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#64748B]" />
                <Input
                  id="citizenship_number"
                  type="text"
                  placeholder="XX-XX-XX-XXXXX"
                  className="pl-12 h-12 bg-[#F8F9FA] border-transparent focus:border-[#003049] focus:ring-1 focus:ring-[#003049]"
                  value={formData.citizenship_number}
                  onChange={(e) => setFormData({ ...formData, citizenship_number: e.target.value })}
                  required
                  data-testid="register-citizenship-input"
                />
              </div>
            </div>

            {/* Province & District */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-[#003049] font-medium">Province</Label>
                <Select
                  value={formData.province_id}
                  onValueChange={(value) => setFormData({ ...formData, province_id: value })}
                >
                  <SelectTrigger 
                    className="h-12 bg-[#F8F9FA] border-transparent focus:border-[#003049] focus:ring-1 focus:ring-[#003049]"
                    data-testid="register-province-select"
                  >
                    <SelectValue placeholder="Select Province" />
                  </SelectTrigger>
                  <SelectContent>
                    {provinces.map((province) => (
                      <SelectItem key={province.id} value={String(province.id)}>
                        {province.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label className="text-[#003049] font-medium">District</Label>
                <Select
                  value={formData.district}
                  onValueChange={(value) => setFormData({ ...formData, district: value })}
                  disabled={!formData.province_id}
                >
                  <SelectTrigger 
                    className="h-12 bg-[#F8F9FA] border-transparent focus:border-[#003049] focus:ring-1 focus:ring-[#003049]"
                    data-testid="register-district-select"
                  >
                    <SelectValue placeholder="Select District" />
                  </SelectTrigger>
                  <SelectContent>
                    {districts.map((district) => (
                      <SelectItem key={district} value={district}>
                        {district}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Date of Birth */}
            <div className="space-y-2">
              <Label htmlFor="date_of_birth" className="text-[#003049] font-medium">
                Date of Birth
              </Label>
              <div className="relative">
                <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#64748B]" />
                <Input
                  id="date_of_birth"
                  type="date"
                  className="pl-12 h-12 bg-[#F8F9FA] border-transparent focus:border-[#003049] focus:ring-1 focus:ring-[#003049]"
                  value={formData.date_of_birth}
                  onChange={(e) => setFormData({ ...formData, date_of_birth: e.target.value })}
                  required
                  data-testid="register-dob-input"
                />
              </div>
            </div>

            <Button
              type="submit"
              className="w-full h-12 bg-[#D90429] hover:bg-[#B90322] text-white font-semibold btn-lift mt-8"
              disabled={loading}
              data-testid="register-submit-btn"
            >
              {loading ? (
                <div className="spinner"></div>
              ) : (
                <>
                  Create Account
                  <ArrowRight className="ml-2 w-5 h-5" />
                </>
              )}
            </Button>
          </form>

          {/* Footer */}
          <p className="mt-8 text-center text-[#64748B]">
            Already have an account?{' '}
            <Link 
              to="/login" 
              className="text-[#D90429] font-semibold hover:underline"
              data-testid="login-link"
            >
              Sign In
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
