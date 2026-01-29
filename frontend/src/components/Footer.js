import { Link } from 'react-router-dom';
import { Mail, Phone, MapPin } from 'lucide-react';

const NEPAL_FLAG_LOGO = "https://upload.wikimedia.org/wikipedia/commons/thumb/9/9b/Flag_of_Nepal.svg/180px-Flag_of_Nepal.svg.png";

export const Footer = () => {
  return (
    <footer className="bg-[#003049] text-white">
      <div className="container-app py-12 md:py-16">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 md:gap-12">
          {/* Brand */}
          <div className="md:col-span-1">
            <Link to="/" className="flex items-center gap-3 mb-4">
              <img 
                src={NEPAL_FLAG_LOGO} 
                alt="Digital Nepal" 
                className="w-12 h-12 object-contain drop-shadow-lg"
              />
              <div>
                <h3 className="text-lg font-extrabold">
                  <span className="text-[#D90429]">DIGITAL</span>
                  <span className="text-white">-NEPAL</span>
                </h3>
                <p className="text-[10px] text-white/60 tracking-wider">YOUR VOTE FOR BETTER TOMORROW</p>
              </div>
            </Link>
            <p className="text-sm text-white/70 leading-relaxed">
              Empowering Nepali citizens with secure, transparent, and accessible digital voting solutions.
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="font-semibold mb-4 text-white/90">Quick Links</h4>
            <ul className="space-y-2">
              <li>
                <Link to="/" className="text-sm text-white/60 hover:text-white transition-colors">
                  Home
                </Link>
              </li>
              <li>
                <Link to="/register" className="text-sm text-white/60 hover:text-white transition-colors">
                  Register to Vote
                </Link>
              </li>
              <li>
                <Link to="/login" className="text-sm text-white/60 hover:text-white transition-colors">
                  Voter Login
                </Link>
              </li>
              <li>
                <Link to="/dashboard" className="text-sm text-white/60 hover:text-white transition-colors">
                  View Elections
                </Link>
              </li>
            </ul>
          </div>

          {/* Resources */}
          <div>
            <h4 className="font-semibold mb-4 text-white/90">Resources</h4>
            <ul className="space-y-2">
              <li>
                <span className="text-sm text-white/60 hover:text-white transition-colors cursor-pointer">
                  How to Vote
                </span>
              </li>
              <li>
                <span className="text-sm text-white/60 hover:text-white transition-colors cursor-pointer">
                  Election Guidelines
                </span>
              </li>
              <li>
                <span className="text-sm text-white/60 hover:text-white transition-colors cursor-pointer">
                  FAQs
                </span>
              </li>
              <li>
                <span className="text-sm text-white/60 hover:text-white transition-colors cursor-pointer">
                  Privacy Policy
                </span>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className="font-semibold mb-4 text-white/90">Contact</h4>
            <ul className="space-y-3">
              <li className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-white/40 mt-0.5 flex-shrink-0" />
                <span className="text-sm text-white/60">
                  Kathmandu, Nepal
                </span>
              </li>
              <li className="flex items-center gap-3">
                <Phone className="w-4 h-4 text-white/40 flex-shrink-0" />
                <span className="text-sm text-white/60">
                  +977-1-XXXXXXX
                </span>
              </li>
              <li className="flex items-center gap-3">
                <Mail className="w-4 h-4 text-white/40 flex-shrink-0" />
                <span className="text-sm text-white/60">
                  support@nepalballot.gov.np
                </span>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="mt-12 pt-8 border-t border-white/10">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <p className="text-sm text-white/50">
              © {new Date().getFullYear()} Nepal Ballot. All rights reserved.
            </p>
            <p className="text-sm text-white/50">
              A Final Year Project Prototype
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
