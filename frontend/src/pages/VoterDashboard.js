import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';
import axios from 'axios';
import { 
  Vote, Calendar, Users, Clock, CheckCircle2, ArrowRight, 
  AlertCircle, BarChart3, History, ChevronRight 
} from 'lucide-react';

const API_URL = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function VoterDashboard() {
  const { user, token } = useAuth();
  const [elections, setElections] = useState([]);
  const [myVotes, setMyVotes] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [electionsRes, votesRes] = await Promise.all([
        axios.get(`${API_URL}/elections`),
        axios.get(`${API_URL}/votes/my-votes`, {
          headers: { Authorization: `Bearer ${token}` }
        })
      ]);
      setElections(electionsRes.data);
      setMyVotes(votesRes.data);
    } catch (error) {
      console.error('Failed to fetch data:', error);
      toast.error('Failed to load elections');
    } finally {
      setLoading(false);
    }
  };

  const hasVoted = (electionId) => {
    return myVotes.some(vote => vote.election_id === electionId);
  };

  const getStatusBadge = (status) => {
    const styles = {
      active: 'bg-[#2E8B57]/10 text-[#2E8B57] border-[#2E8B57]/20',
      upcoming: 'bg-[#003049]/10 text-[#003049] border-[#003049]/20',
      completed: 'bg-[#64748B]/10 text-[#64748B] border-[#64748B]/20'
    };
    return styles[status] || styles.upcoming;
  };

  const activeElections = elections.filter(e => e.status === 'active');
  const upcomingElections = elections.filter(e => e.status === 'upcoming');
  const completedElections = elections.filter(e => e.status === 'completed');

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FDFDFF]">
        <div className="spinner"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8F9FA]">
      <Header />
      
      <main className="pt-24 pb-16">
        <div className="container-app">
          {/* Welcome Section */}
          <div className="mb-8">
            <h1 className="text-3xl md:text-4xl font-bold text-[#003049] mb-2">
              Welcome, {user.full_name.split(' ')[0]}
            </h1>
            <p className="text-[#64748B]">
              Participate in elections and make your voice heard
            </p>
          </div>

          {/* Verification Alert */}
          {!user.is_verified && (
            <div className="mb-8 p-4 bg-[#D90429]/5 border border-[#D90429]/20 rounded-xl flex items-start gap-4">
              <AlertCircle className="w-6 h-6 text-[#D90429] flex-shrink-0 mt-0.5" />
              <div>
                <h3 className="font-semibold text-[#003049] mb-1">Verification Pending</h3>
                <p className="text-sm text-[#64748B]">
                  Your account is pending verification. You'll be able to vote once an administrator verifies your citizenship details.
                </p>
              </div>
            </div>
          )}

          {/* Stats Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            <Card className="border-[#E2E8F0]">
              <CardContent className="p-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-[#2E8B57]/10 flex items-center justify-center">
                    <Vote className="w-6 h-6 text-[#2E8B57]" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-[#003049]">{activeElections.length}</p>
                    <p className="text-sm text-[#64748B]">Active Elections</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-[#E2E8F0]">
              <CardContent className="p-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-[#003049]/10 flex items-center justify-center">
                    <Calendar className="w-6 h-6 text-[#003049]" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-[#003049]">{upcomingElections.length}</p>
                    <p className="text-sm text-[#64748B]">Upcoming</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-[#E2E8F0]">
              <CardContent className="p-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-[#D90429]/10 flex items-center justify-center">
                    <CheckCircle2 className="w-6 h-6 text-[#D90429]" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-[#003049]">{myVotes.length}</p>
                    <p className="text-sm text-[#64748B]">Votes Cast</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-[#E2E8F0]">
              <CardContent className="p-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-[#64748B]/10 flex items-center justify-center">
                    <Users className="w-6 h-6 text-[#64748B]" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-[#003049]">
                      {user.is_verified ? 'Verified' : 'Pending'}
                    </p>
                    <p className="text-sm text-[#64748B]">Status</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Active Elections */}
          {activeElections.length > 0 && (
            <section className="mb-8">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold text-[#003049]">Active Elections</h2>
                <Badge className={getStatusBadge('active')}>Vote Now</Badge>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {activeElections.map((election) => (
                  <Card 
                    key={election.id} 
                    className="border-[#E2E8F0] hover:border-[#D90429]/30 transition-colors card-hover"
                    data-testid={`election-card-${election.id}`}
                  >
                    <CardContent className="p-6">
                      <div className="flex items-start justify-between mb-4">
                        <div>
                          <h3 className="text-lg font-bold text-[#003049] mb-1">
                            {election.title}
                          </h3>
                          <p className="text-sm text-[#64748B] line-clamp-2">
                            {election.description}
                          </p>
                        </div>
                        <Badge className={getStatusBadge(election.status)}>
                          {election.status}
                        </Badge>
                      </div>
                      
                      <div className="flex items-center gap-4 text-sm text-[#64748B] mb-4">
                        <div className="flex items-center gap-1">
                          <Clock className="w-4 h-4" />
                          <span>Ends: {new Date(election.end_date).toLocaleDateString()}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <Users className="w-4 h-4" />
                          <span>{election.total_votes} votes</span>
                        </div>
                      </div>

                      {hasVoted(election.id) ? (
                        <div className="flex items-center gap-2">
                          <div className="flex-1 px-4 py-2 bg-[#2E8B57]/10 rounded-lg flex items-center gap-2">
                            <CheckCircle2 className="w-5 h-5 text-[#2E8B57]" />
                            <span className="text-[#2E8B57] font-medium">Vote Submitted</span>
                          </div>
                          <Link to={`/results/${election.id}`}>
                            <Button variant="outline" className="border-[#E2E8F0]">
                              <BarChart3 className="w-4 h-4 mr-2" />
                              Results
                            </Button>
                          </Link>
                        </div>
                      ) : (
                        <Link to={`/vote/${election.id}`}>
                          <Button 
                            className="w-full bg-[#D90429] hover:bg-[#B90322] text-white btn-lift"
                            disabled={!user.is_verified}
                            data-testid={`vote-btn-${election.id}`}
                          >
                            Cast Your Vote
                            <ArrowRight className="ml-2 w-4 h-4" />
                          </Button>
                        </Link>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            </section>
          )}

          {/* Upcoming Elections */}
          {upcomingElections.length > 0 && (
            <section className="mb-8">
              <h2 className="text-xl font-bold text-[#003049] mb-4">Upcoming Elections</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {upcomingElections.map((election) => (
                  <Card 
                    key={election.id} 
                    className="border-[#E2E8F0]"
                    data-testid={`upcoming-election-${election.id}`}
                  >
                    <CardContent className="p-6">
                      <Badge className={getStatusBadge(election.status)} style={{ marginBottom: '12px' }}>
                        {election.status}
                      </Badge>
                      <h3 className="text-lg font-bold text-[#003049] mb-2">
                        {election.title}
                      </h3>
                      <p className="text-sm text-[#64748B] line-clamp-2 mb-4">
                        {election.description}
                      </p>
                      <div className="flex items-center gap-2 text-sm text-[#64748B]">
                        <Calendar className="w-4 h-4" />
                        <span>Starts: {new Date(election.start_date).toLocaleDateString()}</span>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </section>
          )}

          {/* Completed Elections */}
          {completedElections.length > 0 && (
            <section className="mb-8">
              <h2 className="text-xl font-bold text-[#003049] mb-4">Completed Elections</h2>
              <div className="space-y-3">
                {completedElections.map((election) => (
                  <Card 
                    key={election.id} 
                    className="border-[#E2E8F0]"
                    data-testid={`completed-election-${election.id}`}
                  >
                    <CardContent className="p-4 flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-lg bg-[#64748B]/10 flex items-center justify-center">
                          <History className="w-5 h-5 text-[#64748B]" />
                        </div>
                        <div>
                          <h3 className="font-semibold text-[#003049]">{election.title}</h3>
                          <p className="text-sm text-[#64748B]">
                            {election.total_votes} total votes
                          </p>
                        </div>
                      </div>
                      <Link to={`/results/${election.id}`}>
                        <Button variant="ghost" className="text-[#003049]">
                          View Results
                          <ChevronRight className="ml-1 w-4 h-4" />
                        </Button>
                      </Link>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </section>
          )}

          {/* Vote History */}
          {myVotes.length > 0 && (
            <section>
              <h2 className="text-xl font-bold text-[#003049] mb-4">Your Vote History</h2>
              <Card className="border-[#E2E8F0]">
                <CardContent className="p-0">
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b border-[#E2E8F0]">
                          <th className="text-left p-4 text-sm font-semibold text-[#003049]">Election</th>
                          <th className="text-left p-4 text-sm font-semibold text-[#003049]">Vote Hash</th>
                          <th className="text-left p-4 text-sm font-semibold text-[#003049]">Date</th>
                        </tr>
                      </thead>
                      <tbody>
                        {myVotes.map((vote) => {
                          const election = elections.find(e => e.id === vote.election_id);
                          return (
                            <tr key={vote.id} className="border-b border-[#E2E8F0] last:border-0">
                              <td className="p-4 text-[#003049]">
                                {election?.title || 'Unknown Election'}
                              </td>
                              <td className="p-4">
                                <code className="px-2 py-1 bg-[#F8F9FA] rounded text-sm text-[#003049] font-mono">
                                  {vote.vote_hash}
                                </code>
                              </td>
                              <td className="p-4 text-[#64748B]">
                                {new Date(vote.voted_at).toLocaleString()}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            </section>
          )}

          {/* Empty State */}
          {elections.length === 0 && (
            <div className="text-center py-16">
              <div className="w-16 h-16 rounded-full bg-[#F8F9FA] flex items-center justify-center mx-auto mb-4">
                <Vote className="w-8 h-8 text-[#64748B]" />
              </div>
              <h3 className="text-xl font-bold text-[#003049] mb-2">No Elections Available</h3>
              <p className="text-[#64748B]">
                Check back later for upcoming elections in your region.
              </p>
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
