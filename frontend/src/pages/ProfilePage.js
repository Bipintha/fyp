import { useAuth } from '@/context/AuthContext';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { 
  User, Mail, CreditCard, MapPin, Calendar, 
  CheckCircle2, Clock, Shield
} from 'lucide-react';

export default function ProfilePage() {
  const { user } = useAuth();

  const PROVINCES = {
    1: "Koshi Province",
    2: "Madhesh Province",
    3: "Bagmati Province",
    4: "Gandaki Province",
    5: "Lumbini Province",
    6: "Karnali Province",
    7: "Sudurpashchim Province"
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA]">
      <Header />
      
      <main className="pt-24 pb-16">
        <div className="container-app max-w-3xl">
          {/* Profile Header */}
          <div className="bg-white rounded-xl border border-[#E2E8F0] overflow-hidden mb-8">
            <div className="bg-gradient-to-r from-[#003049] to-[#004d73] p-8">
              <div className="flex items-center gap-6">
                <div className="w-20 h-20 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center">
                  <span className="text-3xl font-bold text-white">
                    {user.full_name.charAt(0).toUpperCase()}
                  </span>
                </div>
                <div>
                  <h1 className="text-2xl font-bold text-white mb-1">{user.full_name}</h1>
                  <div className="flex items-center gap-3">
                    {user.is_verified ? (
                      <Badge className="bg-[#2E8B57] text-white">
                        <CheckCircle2 className="w-3 h-3 mr-1" />
                        Verified Voter
                      </Badge>
                    ) : (
                      <Badge className="bg-[#D90429] text-white">
                        <Clock className="w-3 h-3 mr-1" />
                        Pending Verification
                      </Badge>
                    )}
                    {user.is_admin && (
                      <Badge className="bg-white/20 text-white">
                        <Shield className="w-3 h-3 mr-1" />
                        Administrator
                      </Badge>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Profile Details */}
          <Card className="border-[#E2E8F0]">
            <CardHeader>
              <CardTitle className="text-[#003049]">Profile Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Email */}
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-lg bg-[#D90429]/10 flex items-center justify-center flex-shrink-0">
                    <Mail className="w-5 h-5 text-[#D90429]" />
                  </div>
                  <div>
                    <p className="text-sm text-[#64748B]">Email Address</p>
                    <p className="font-medium text-[#003049]">{user.email}</p>
                  </div>
                </div>

                {/* Citizenship */}
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-lg bg-[#003049]/10 flex items-center justify-center flex-shrink-0">
                    <CreditCard className="w-5 h-5 text-[#003049]" />
                  </div>
                  <div>
                    <p className="text-sm text-[#64748B]">Citizenship Number</p>
                    <p className="font-medium text-[#003049] font-mono">{user.citizenship_number}</p>
                  </div>
                </div>

                {/* Province */}
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-lg bg-[#2E8B57]/10 flex items-center justify-center flex-shrink-0">
                    <MapPin className="w-5 h-5 text-[#2E8B57]" />
                  </div>
                  <div>
                    <p className="text-sm text-[#64748B]">Province</p>
                    <p className="font-medium text-[#003049]">
                      {PROVINCES[user.province_id] || `Province ${user.province_id}`}
                    </p>
                  </div>
                </div>

                {/* District */}
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-lg bg-[#64748B]/10 flex items-center justify-center flex-shrink-0">
                    <MapPin className="w-5 h-5 text-[#64748B]" />
                  </div>
                  <div>
                    <p className="text-sm text-[#64748B]">District</p>
                    <p className="font-medium text-[#003049]">{user.district}</p>
                  </div>
                </div>
              </div>

              <Separator />

              {/* Account Status */}
              <div>
                <h3 className="text-lg font-semibold text-[#003049] mb-4">Account Status</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 rounded-lg bg-[#F8F9FA]">
                    <div className="flex items-center gap-3">
                      {user.is_verified ? (
                        <CheckCircle2 className="w-6 h-6 text-[#2E8B57]" />
                      ) : (
                        <Clock className="w-6 h-6 text-[#D90429]" />
                      )}
                      <div>
                        <p className="font-medium text-[#003049]">Verification Status</p>
                        <p className="text-sm text-[#64748B]">
                          {user.is_verified 
                            ? 'Your account is verified. You can vote in elections.' 
                            : 'Pending verification by election officials.'}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="p-4 rounded-lg bg-[#F8F9FA]">
                    <div className="flex items-center gap-3">
                      <Calendar className="w-6 h-6 text-[#003049]" />
                      <div>
                        <p className="font-medium text-[#003049]">Member Since</p>
                        <p className="text-sm text-[#64748B]">
                          {new Date(user.created_at).toLocaleDateString('en-US', {
                            year: 'numeric',
                            month: 'long',
                            day: 'numeric'
                          })}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {!user.is_verified && (
                <div className="p-4 bg-[#D90429]/5 border border-[#D90429]/20 rounded-lg">
                  <div className="flex items-start gap-3">
                    <Clock className="w-5 h-5 text-[#D90429] mt-0.5" />
                    <div>
                      <p className="font-medium text-[#D90429]">Verification Required</p>
                      <p className="text-sm text-[#64748B] mt-1">
                        Your account is pending verification. An election official will verify 
                        your citizenship details. Once verified, you'll be able to participate 
                        in elections.
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </main>

      <Footer />
    </div>
  );
}
