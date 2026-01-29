import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { Shield, Users, BarChart3, CheckCircle2, ArrowRight, Globe, Lock, Zap } from 'lucide-react';

const NEPAL_FLAG_LOGO = "https://upload.wikimedia.org/wikipedia/commons/thumb/9/9b/Flag_of_Nepal.svg/180px-Flag_of_Nepal.svg.png";

export default function LandingPage() {
  const features = [
    {
      icon: Shield,
      title: 'Secure & Encrypted',
      description: 'Military-grade encryption ensures your vote remains confidential and tamper-proof.'
    },
    {
      icon: Users,
      title: 'Accessible to All',
      description: 'Designed for all Nepali citizens across 7 provinces with multi-language support.'
    },
    {
      icon: BarChart3,
      title: 'Real-time Results',
      description: 'Watch live vote counts and results as they happen with full transparency.'
    },
    {
      icon: CheckCircle2,
      title: 'Verifiable Votes',
      description: 'Every vote generates a unique hash for personal verification without compromising anonymity.'
    }
  ];

  const stats = [
    { value: '7', label: 'Provinces Covered' },
    { value: '77', label: 'Districts' },
    { value: '100%', label: 'Transparency' },
    { value: '24/7', label: 'Availability' }
  ];

  const steps = [
    {
      number: '01',
      title: 'Register',
      description: 'Create your account with your citizenship ID and personal details.'
    },
    {
      number: '02',
      title: 'Verify',
      description: 'Get verified by election officials to gain voting eligibility.'
    },
    {
      number: '03',
      title: 'Vote',
      description: 'Cast your vote securely during active election periods.'
    },
    {
      number: '04',
      title: 'Confirm',
      description: 'Receive a unique vote hash to verify your participation.'
    }
  ];

  return (
    <div className="min-h-screen bg-[#FDFDFF]">
      <Header />

      {/* Hero Section */}
      <section className="relative min-h-[90vh] flex items-center overflow-hidden">
        {/* Background Image with Overlay */}
        <div 
          className="absolute inset-0 bg-cover bg-center bg-no-repeat"
          style={{ 
            backgroundImage: `url('https://images.unsplash.com/photo-1745165415773-c08fc1c2bbcd?crop=entropy&cs=srgb&fm=jpg&q=85')` 
          }}
        >
          <div className="absolute inset-0 hero-gradient"></div>
        </div>

        <div className="container-app relative z-10 py-24 md:py-32">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-7 animate-fade-in">
              <div className="inline-flex items-center gap-3 px-5 py-2.5 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-white text-sm mb-6">
                <img src={NEPAL_FLAG_LOGO} alt="Nepal" className="w-6 h-6 object-contain" />
                <span className="font-semibold"><span className="text-[#D90429]">DIGITAL</span>-NEPAL</span>
                <span className="w-1 h-1 rounded-full bg-white/50"></span>
                <span className="text-white/80">Online Voting System</span>
              </div>
              
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-white leading-tight mb-6">
                <span className="text-[#D90429]">DIGITAL</span>
                <span className="text-white">-NEPAL</span>
                <br />
                <span className="text-2xl sm:text-3xl lg:text-4xl font-bold text-white/90 block mt-2">
                  Your Vote For Better Tomorrow
                </span>
              </h1>
              
              <p className="text-lg text-white/80 max-w-xl mb-8 leading-relaxed">
                Participate in Nepal's democratic process from anywhere. 
                Secure, transparent, and accessible online voting system 
                designed for every Nepali citizen.
              </p>

              <div className="flex flex-wrap gap-4">
                <Link to="/register">
                  <Button 
                    className="bg-[#D90429] hover:bg-[#B90322] text-white px-8 py-6 text-lg font-semibold rounded-lg btn-lift"
                    data-testid="hero-register-btn"
                  >
                    Register to Vote
                    <ArrowRight className="ml-2 w-5 h-5" />
                  </Button>
                </Link>
                <Link to="/login">
                  <Button 
                    variant="outline"
                    className="bg-white/10 backdrop-blur-md border-white/30 text-white hover:bg-white/20 px-8 py-6 text-lg font-semibold rounded-lg"
                    data-testid="hero-login-btn"
                  >
                    Login to Vote
                  </Button>
                </Link>
              </div>
            </div>

            {/* Stats Cards */}
            <div className="lg:col-span-5 hidden lg:block">
              <div className="grid grid-cols-2 gap-4 animate-slide-up">
                {stats.map((stat, index) => (
                  <div 
                    key={index}
                    className="bg-white/10 backdrop-blur-md border border-white/20 rounded-xl p-6 text-center"
                    style={{ animationDelay: `${index * 0.1}s` }}
                  >
                    <div className="text-3xl font-extrabold text-white mb-1">{stat.value}</div>
                    <div className="text-sm text-white/70">{stat.label}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Scroll Indicator */}
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 animate-bounce">
          <div className="w-6 h-10 rounded-full border-2 border-white/30 flex items-start justify-center p-2">
            <div className="w-1.5 h-3 rounded-full bg-white/50"></div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 md:py-32 bg-white">
        <div className="container-app">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-[#003049] mb-4">
              Why Choose Nepal Ballot?
            </h2>
            <p className="text-[#64748B] max-w-2xl mx-auto">
              Built with cutting-edge technology to ensure every vote counts and every voice is heard.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {features.map((feature, index) => (
              <div 
                key={index}
                className="group p-8 rounded-xl border border-[#E2E8F0] bg-white hover:border-[#D90429]/30 transition-all duration-300 card-hover"
                data-testid={`feature-card-${index}`}
              >
                <div className="w-14 h-14 rounded-xl bg-[#D90429]/10 flex items-center justify-center mb-6 group-hover:bg-[#D90429] transition-colors duration-300">
                  <feature.icon className="w-7 h-7 text-[#D90429] group-hover:text-white transition-colors duration-300" />
                </div>
                <h3 className="text-xl font-bold text-[#003049] mb-3">{feature.title}</h3>
                <p className="text-[#64748B] leading-relaxed">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section className="py-20 md:py-32 bg-[#F8F9FA]">
        <div className="container-app">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-[#003049] mb-4">
              How It Works
            </h2>
            <p className="text-[#64748B] max-w-2xl mx-auto">
              Simple, secure, and straightforward voting process for all eligible citizens.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {steps.map((step, index) => (
              <div 
                key={index}
                className="relative pl-8 nepal-accent"
              >
                <span className="text-6xl font-extrabold text-[#E2E8F0] absolute -top-2 right-4">
                  {step.number}
                </span>
                <div className="relative z-10">
                  <h3 className="text-xl font-bold text-[#003049] mb-3">{step.title}</h3>
                  <p className="text-[#64748B] leading-relaxed">{step.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Trust Section */}
      <section className="py-20 md:py-32 bg-[#003049]">
        <div className="container-app">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div>
              <h2 className="text-3xl md:text-4xl font-bold text-white mb-6">
                Built for Trust & Transparency
              </h2>
              <p className="text-white/70 text-lg leading-relaxed mb-8">
                Our voting system is designed with the highest standards of security 
                and transparency, ensuring every vote is counted accurately and 
                every citizen can participate with confidence.
              </p>
              
              <div className="space-y-4">
                {[
                  { icon: Globe, text: 'Accessible from anywhere in Nepal' },
                  { icon: Lock, text: 'End-to-end encryption' },
                  { icon: Zap, text: 'Instant vote confirmation' }
                ].map((item, index) => (
                  <div key={index} className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-lg bg-white/10 flex items-center justify-center">
                      <item.icon className="w-5 h-5 text-[#D90429]" />
                    </div>
                    <span className="text-white/90">{item.text}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="relative">
              <img 
                src="https://images.pexels.com/photos/5926278/pexels-photo-5926278.jpeg"
                alt="Voting concept"
                className="rounded-2xl shadow-2xl"
              />
              <div className="absolute -bottom-6 -left-6 bg-white rounded-xl p-6 shadow-xl">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-full bg-[#2E8B57] flex items-center justify-center">
                    <CheckCircle2 className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-[#003049]">100%</p>
                    <p className="text-sm text-[#64748B]">Vote Verification</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 md:py-32 bg-white">
        <div className="container-app">
          <div className="bg-gradient-to-r from-[#D90429] to-[#B90322] rounded-3xl p-12 md:p-16 text-center relative overflow-hidden">
            <div className="absolute inset-0 opacity-10">
              <div className="absolute top-0 right-0 w-96 h-96 bg-white rounded-full -translate-y-1/2 translate-x-1/2"></div>
              <div className="absolute bottom-0 left-0 w-64 h-64 bg-white rounded-full translate-y-1/2 -translate-x-1/2"></div>
            </div>
            
            <div className="relative z-10">
              <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
                Ready to Make Your Voice Heard?
              </h2>
              <p className="text-white/80 text-lg max-w-2xl mx-auto mb-8">
                Join thousands of Nepali citizens in shaping the future of our nation 
                through secure digital voting.
              </p>
              <div className="flex flex-wrap justify-center gap-4">
                <Link to="/register">
                  <Button 
                    className="bg-white text-[#D90429] hover:bg-white/90 px-8 py-6 text-lg font-semibold rounded-lg"
                    data-testid="cta-register-btn"
                  >
                    Get Started Now
                    <ArrowRight className="ml-2 w-5 h-5" />
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
