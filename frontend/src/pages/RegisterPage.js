import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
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
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp";
import { toast } from 'sonner';
import axios from 'axios';
import { User, Mail, Lock, CreditCard, Calendar, ArrowRight, Eye, EyeOff, CheckCircle2, RefreshCw, Camera, FileImage, Upload, AlertCircle } from 'lucide-react';

const API_URL = `${process.env.REACT_APP_BACKEND_URL}/api`;
const NEPAL_FLAG_LOGO = "https://upload.wikimedia.org/wikipedia/commons/thumb/9/9b/Flag_of_Nepal.svg/180px-Flag_of_Nepal.svg.png";

export default function RegisterPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [provinces, setProvinces] = useState([]);
  const [districts, setDistricts] = useState([]);
  const [step, setStep] = useState('register'); // 'register' | 'photos' | 'verify'
  const [verificationEmail, setVerificationEmail] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [resending, setResending] = useState(false);
  const [userId, setUserId] = useState('');
  
  // Photo states
  const [citizenshipPhoto, setCitizenshipPhoto] = useState(null);
  const [citizenshipPreview, setCitizenshipPreview] = useState('');
  const [userPhoto, setUserPhoto] = useState(null);
  const [userPhotoPreview, setUserPhotoPreview] = useState('');
  const citizenshipInputRef = useRef(null);
  const userPhotoInputRef = useRef(null);
  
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
    if (location.state?.email) {
      setVerificationEmail(location.state.email);
      setStep('verify');
    }
  }, [location]);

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

  const handleFileChange = (e, type) => {
    const file = e.target.files[0];
    if (!file) return;

    // Validate file type
    const validTypes = ['image/jpeg', 'image/png', 'image/jpg', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      toast.error('Please upload a JPEG, PNG or WebP image');
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image must be less than 5MB');
      return;
    }

    // Create preview
    const reader = new FileReader();
    reader.onloadend = () => {
      if (type === 'citizenship') {
        setCitizenshipPhoto(file);
        setCitizenshipPreview(reader.result);
      } else {
        setUserPhoto(file);
        setUserPhotoPreview(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.province_id || !formData.district) {
      toast.error('Please select your province and district');
      return;
    }

    // Validate age (must be 18+)
    const birthDate = new Date(formData.date_of_birth);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }

    if (age < 18) {
      toast.error('You must be 18 years or older to register');
      return;
    }

    setLoading(true);

    try {
      const userData = {
        ...formData,
        province_id: parseInt(formData.province_id)
      };
      const response = await axios.post(`${API_URL}/auth/register`, userData);
      
      if (response.data.requires_verification) {
        setVerificationEmail(formData.email);
        setUserId(response.data.user_id);
        setStep('photos');
        if (response.data.email_sent) {
          toast.success('Verification code sent to your email!');
        } else {
          toast.warning('Registration successful. Please upload your documents.');
        }
      }
    } catch (error) {
      const message = error.response?.data?.detail || 'Registration failed. Please try again.';
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  const handlePhotosSubmit = async () => {
    if (!citizenshipPhoto || !userPhoto) {
      toast.error('Please upload both photos');
      return;
    }

    setLoading(true);
    try {
      const formDataObj = new FormData();
      formDataObj.append('user_id', userId);
      formDataObj.append('citizenship_photo', citizenshipPhoto);
      formDataObj.append('user_photo', userPhoto);

      await axios.post(`${API_URL}/auth/upload-photos`, formDataObj, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      toast.success('Photos uploaded successfully!');
      setStep('verify');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to upload photos');
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async () => {
    if (verificationCode.length !== 6) {
      toast.error('Please enter the 6-digit code');
      return;
    }

    setLoading(true);
    try {
      const response = await axios.post(`${API_URL}/auth/verify-email`, {
        email: verificationEmail,
        code: verificationCode
      });
      
      const { access_token, user } = response.data;
      localStorage.setItem('token', access_token);
      axios.defaults.headers.common['Authorization'] = `Bearer ${access_token}`;
      
      toast.success('Email verified! Welcome to DIGITAL-NEPAL.');
      navigate('/dashboard');
      window.location.reload();
    } catch (error) {
      const message = error.response?.data?.detail || 'Verification failed';
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  const handleResendCode = async () => {
    setResending(true);
    try {
      const response = await axios.post(`${API_URL}/auth/resend-code`, {
        email: verificationEmail
      });
      if (response.data.email_sent) {
        toast.success('New verification code sent!');
      } else {
        toast.warning('Could not send email. Please try again later.');
      }
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to resend code');
    } finally {
      setResending(false);
    }
  };

  // Photo Upload Step UI
  if (step === 'photos') {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-[#F8F9FA]">
        <div className="w-full max-w-lg">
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

            <div className="text-center mb-8">
              <div className="w-16 h-16 rounded-full bg-[#003049]/10 flex items-center justify-center mx-auto mb-4">
                <FileImage className="w-8 h-8 text-[#003049]" />
              </div>
              <h2 className="text-2xl font-bold text-[#003049] mb-2">Upload Documents</h2>
              <p className="text-[#64748B]">
                Upload your citizenship photo and a selfie for verification
              </p>
            </div>

            {/* Info Alert */}
            <div className="bg-[#003049]/5 border border-[#003049]/20 rounded-lg p-4 mb-6">
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-[#003049] mt-0.5 flex-shrink-0" />
                <div className="text-sm text-[#003049]">
                  <p className="font-medium mb-1">Why we need this?</p>
                  <p className="text-[#64748B]">To ensure authentic voting, admin will verify your identity by matching your citizenship photo with your selfie.</p>
                </div>
              </div>
            </div>

            <div className="space-y-6">
              {/* Citizenship Photo */}
              <div>
                <Label className="text-[#003049] font-medium mb-2 block">
                  Citizenship Photo (Front)
                </Label>
                <input
                  type="file"
                  ref={citizenshipInputRef}
                  className="hidden"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => handleFileChange(e, 'citizenship')}
                />
                {citizenshipPreview ? (
                  <div className="relative">
                    <img 
                      src={citizenshipPreview} 
                      alt="Citizenship" 
                      className="w-full h-48 object-cover rounded-lg border-2 border-[#2E8B57]"
                    />
                    <button
                      type="button"
                      onClick={() => citizenshipInputRef.current?.click()}
                      className="absolute bottom-2 right-2 bg-white rounded-full p-2 shadow-lg hover:bg-[#F8F9FA]"
                    >
                      <Camera className="w-4 h-4 text-[#003049]" />
                    </button>
                    <div className="absolute top-2 right-2 bg-[#2E8B57] text-white px-2 py-1 rounded text-xs">
                      <CheckCircle2 className="w-3 h-3 inline mr-1" />
                      Uploaded
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => citizenshipInputRef.current?.click()}
                    className="w-full h-48 border-2 border-dashed border-[#E2E8F0] rounded-lg flex flex-col items-center justify-center gap-3 hover:border-[#D90429] hover:bg-[#D90429]/5 transition-colors"
                  >
                    <Upload className="w-8 h-8 text-[#64748B]" />
                    <span className="text-[#64748B]">Click to upload citizenship photo</span>
                    <span className="text-xs text-[#94a3b8]">JPEG, PNG or WebP (max 5MB)</span>
                  </button>
                )}
              </div>

              {/* User Photo / Selfie */}
              <div>
                <Label className="text-[#003049] font-medium mb-2 block">
                  Your Photo (Selfie)
                </Label>
                <input
                  type="file"
                  ref={userPhotoInputRef}
                  className="hidden"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => handleFileChange(e, 'user')}
                />
                {userPhotoPreview ? (
                  <div className="relative">
                    <img 
                      src={userPhotoPreview} 
                      alt="User" 
                      className="w-full h-48 object-cover rounded-lg border-2 border-[#2E8B57]"
                    />
                    <button
                      type="button"
                      onClick={() => userPhotoInputRef.current?.click()}
                      className="absolute bottom-2 right-2 bg-white rounded-full p-2 shadow-lg hover:bg-[#F8F9FA]"
                    >
                      <Camera className="w-4 h-4 text-[#003049]" />
                    </button>
                    <div className="absolute top-2 right-2 bg-[#2E8B57] text-white px-2 py-1 rounded text-xs">
                      <CheckCircle2 className="w-3 h-3 inline mr-1" />
                      Uploaded
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => userPhotoInputRef.current?.click()}
                    className="w-full h-48 border-2 border-dashed border-[#E2E8F0] rounded-lg flex flex-col items-center justify-center gap-3 hover:border-[#D90429] hover:bg-[#D90429]/5 transition-colors"
                  >
                    <Camera className="w-8 h-8 text-[#64748B]" />
                    <span className="text-[#64748B]">Click to upload your selfie</span>
                    <span className="text-xs text-[#94a3b8]">Clear face photo for verification</span>
                  </button>
                )}
              </div>
            </div>

            <Button
              onClick={handlePhotosSubmit}
              className="w-full h-12 bg-[#D90429] hover:bg-[#B90322] text-white font-semibold mt-6"
              disabled={loading || !citizenshipPhoto || !userPhoto}
              data-testid="upload-photos-btn"
            >
              {loading ? (
                <div className="spinner"></div>
              ) : (
                <>
                  Continue to Verification
                  <ArrowRight className="ml-2 w-5 h-5" />
                </>
              )}
            </Button>

            <p className="text-center text-sm text-[#64748B] mt-4">
              Your photos will be reviewed by admin for verification
            </p>
          </div>
        </div>
      </div>
    );
  }

  // Verification Step UI
  if (step === 'verify') {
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

            <div className="text-center mb-8">
              <div className="w-16 h-16 rounded-full bg-[#2E8B57]/10 flex items-center justify-center mx-auto mb-4">
                <Mail className="w-8 h-8 text-[#2E8B57]" />
              </div>
              <h2 className="text-2xl font-bold text-[#003049] mb-2">Verify Your Email</h2>
              <p className="text-[#64748B]">
                We've sent a 6-digit code to<br />
                <span className="font-semibold text-[#003049]">{verificationEmail}</span>
              </p>
            </div>

            <div className="flex justify-center mb-6">
              <InputOTP
                maxLength={6}
                value={verificationCode}
                onChange={setVerificationCode}
                data-testid="otp-input"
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
              onClick={handleVerify}
              className="w-full h-12 bg-[#D90429] hover:bg-[#B90322] text-white font-semibold mb-4"
              disabled={loading || verificationCode.length !== 6}
              data-testid="verify-btn"
            >
              {loading ? (
                <div className="spinner"></div>
              ) : (
                <>
                  <CheckCircle2 className="mr-2 w-5 h-5" />
                  Verify Email
                </>
              )}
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

            <div className="mt-6 pt-6 border-t border-[#E2E8F0]">
              <div className="bg-[#F8F9FA] rounded-lg p-4">
                <p className="text-sm text-[#64748B] text-center">
                  <CheckCircle2 className="w-4 h-4 inline mr-1 text-[#2E8B57]" />
                  After email verification, admin will review your documents and verify your account for voting.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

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
            <p className="text-white/70 leading-relaxed mb-6">
              Register now to participate in elections and make your voice heard. 
              Your vote shapes the future of Nepal.
            </p>
            <div className="bg-white/10 backdrop-blur-sm rounded-lg p-4">
              <p className="text-white/90 text-sm">
                <AlertCircle className="w-4 h-4 inline mr-2" />
                <strong>Note:</strong> You must be 18 years or older to register and vote.
              </p>
            </div>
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
                Date of Birth <span className="text-[#D90429] text-sm">(Must be 18+)</span>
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
                  max={new Date(new Date().setFullYear(new Date().getFullYear() - 18)).toISOString().split('T')[0]}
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
                  Continue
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
