import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import axios from 'axios';
import { 
  BarChart3, ArrowLeft, Trophy, Users, Calendar, 
  TrendingUp, User
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
  PieChart,
  Pie,
  Legend
} from 'recharts';

const API_URL = `${process.env.REACT_APP_BACKEND_URL}/api`;

const COLORS = ['#D90429', '#003049', '#2E8B57', '#F59E0B', '#6366F1', '#EC4899'];

export default function ResultsPage() {
  const { electionId } = useParams();
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchResults();
  }, [electionId]);

  const fetchResults = async () => {
    try {
      const response = await axios.get(`${API_URL}/results/${electionId}`);
      setResults(response.data);
    } catch (error) {
      console.error('Failed to fetch results:', error);
      toast.error('Failed to load election results');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FDFDFF]">
        <div className="spinner"></div>
      </div>
    );
  }

  if (!results) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FDFDFF]">
        <p className="text-[#64748B]">Results not available</p>
      </div>
    );
  }

  const { election, candidates, total_votes } = results;
  const winner = candidates[0];

  const chartData = candidates.map(c => ({
    name: c.full_name.split(' ')[0],
    fullName: c.full_name,
    votes: c.vote_count,
    percentage: c.percentage,
    party: c.party_name
  }));

  const pieData = candidates.map((c, index) => ({
    name: c.party_name,
    value: c.vote_count,
    fill: COLORS[index % COLORS.length]
  }));

  return (
    <div className="min-h-screen bg-[#F8F9FA]">
      <Header />
      
      <main className="pt-24 pb-16">
        <div className="container-app">
          {/* Back Button */}
          <Link 
            to="/dashboard" 
            className="inline-flex items-center gap-2 text-[#64748B] hover:text-[#003049] mb-8 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Dashboard
          </Link>

          {/* Election Header */}
          <div className="bg-white rounded-xl border border-[#E2E8F0] p-8 mb-8">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-xl bg-[#003049]/10 flex items-center justify-center">
                  <BarChart3 className="w-7 h-7 text-[#003049]" />
                </div>
                <div>
                  <h1 className="text-2xl md:text-3xl font-bold text-[#003049]">
                    {election.title}
                  </h1>
                  <p className="text-[#64748B]">Election Results</p>
                </div>
              </div>
              <Badge 
                className={`w-fit ${
                  election.status === 'completed' 
                    ? 'bg-[#64748B]/10 text-[#64748B]' 
                    : 'bg-[#2E8B57]/10 text-[#2E8B57]'
                }`}
              >
                {election.status === 'completed' ? 'Final Results' : 'Live Results'}
              </Badge>
            </div>
          </div>

          {/* Stats Row */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
            <Card className="border-[#E2E8F0]">
              <CardContent className="p-6 flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-[#D90429]/10 flex items-center justify-center">
                  <Users className="w-6 h-6 text-[#D90429]" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-[#003049]">{total_votes}</p>
                  <p className="text-sm text-[#64748B]">Total Votes</p>
                </div>
              </CardContent>
            </Card>

            <Card className="border-[#E2E8F0]">
              <CardContent className="p-6 flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-[#003049]/10 flex items-center justify-center">
                  <TrendingUp className="w-6 h-6 text-[#003049]" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-[#003049]">{candidates.length}</p>
                  <p className="text-sm text-[#64748B]">Candidates</p>
                </div>
              </CardContent>
            </Card>

            <Card className="border-[#E2E8F0]">
              <CardContent className="p-6 flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-[#2E8B57]/10 flex items-center justify-center">
                  <Calendar className="w-6 h-6 text-[#2E8B57]" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-[#003049]">
                    {new Date(election.end_date).toLocaleDateString()}
                  </p>
                  <p className="text-sm text-[#64748B]">End Date</p>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Winner Card */}
          {winner && total_votes > 0 && (
            <Card className="border-[#E2E8F0] mb-8 overflow-hidden">
              <div className="bg-gradient-to-r from-[#D90429] to-[#B90322] p-6 text-white">
                <div className="flex items-center gap-2 mb-2">
                  <Trophy className="w-5 h-5" />
                  <span className="text-sm font-medium uppercase tracking-wider">Leading Candidate</span>
                </div>
              </div>
              <CardContent className="p-6">
                <div className="flex items-center gap-6">
                  <div className="w-20 h-20 rounded-xl bg-[#003049]/10 flex items-center justify-center">
                    {winner.photo_url ? (
                      <img 
                        src={winner.photo_url} 
                        alt={winner.full_name}
                        className="w-full h-full rounded-xl object-cover"
                      />
                    ) : (
                      <User className="w-10 h-10 text-[#003049]" />
                    )}
                  </div>
                  <div className="flex-1">
                    <h2 className="text-2xl font-bold text-[#003049]">{winner.full_name}</h2>
                    <p className="text-[#D90429] font-medium">{winner.party_name}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-4xl font-bold text-[#003049]">{winner.percentage}%</p>
                    <p className="text-[#64748B]">{winner.vote_count} votes</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Charts Section */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
            {/* Bar Chart */}
            <Card className="border-[#E2E8F0]">
              <CardContent className="p-6">
                <h3 className="text-lg font-bold text-[#003049] mb-6">Vote Distribution</h3>
                <div className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis type="number" stroke="#64748B" />
                      <YAxis 
                        type="category" 
                        dataKey="name" 
                        stroke="#64748B"
                        width={80}
                      />
                      <Tooltip
                        content={({ active, payload }) => {
                          if (active && payload && payload.length) {
                            const data = payload[0].payload;
                            return (
                              <div className="bg-white p-3 rounded-lg shadow-lg border border-[#E2E8F0]">
                                <p className="font-bold text-[#003049]">{data.fullName}</p>
                                <p className="text-sm text-[#D90429]">{data.party}</p>
                                <p className="text-sm text-[#64748B]">
                                  {data.votes} votes ({data.percentage}%)
                                </p>
                              </div>
                            );
                          }
                          return null;
                        }}
                      />
                      <Bar dataKey="votes" radius={[0, 4, 4, 0]}>
                        {chartData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            {/* Pie Chart */}
            <Card className="border-[#E2E8F0]">
              <CardContent className="p-6">
                <h3 className="text-lg font-bold text-[#003049] mb-6">Party-wise Distribution</h3>
                <div className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={pieData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={100}
                        paddingAngle={2}
                        dataKey="value"
                      >
                        {pieData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.fill} />
                        ))}
                      </Pie>
                      <Tooltip
                        content={({ active, payload }) => {
                          if (active && payload && payload.length) {
                            const data = payload[0].payload;
                            return (
                              <div className="bg-white p-3 rounded-lg shadow-lg border border-[#E2E8F0]">
                                <p className="font-bold text-[#003049]">{data.name}</p>
                                <p className="text-sm text-[#64748B]">{data.value} votes</p>
                              </div>
                            );
                          }
                          return null;
                        }}
                      />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Detailed Results Table */}
          <Card className="border-[#E2E8F0]">
            <CardContent className="p-6">
              <h3 className="text-lg font-bold text-[#003049] mb-6">Detailed Results</h3>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-[#E2E8F0]">
                      <th className="text-left p-4 text-sm font-semibold text-[#003049]">Rank</th>
                      <th className="text-left p-4 text-sm font-semibold text-[#003049]">Candidate</th>
                      <th className="text-left p-4 text-sm font-semibold text-[#003049]">Party</th>
                      <th className="text-right p-4 text-sm font-semibold text-[#003049]">Votes</th>
                      <th className="text-right p-4 text-sm font-semibold text-[#003049]">Percentage</th>
                    </tr>
                  </thead>
                  <tbody>
                    {candidates.map((candidate, index) => (
                      <tr 
                        key={candidate.id} 
                        className={`border-b border-[#E2E8F0] last:border-0 ${
                          index === 0 ? 'bg-[#D90429]/5' : ''
                        }`}
                      >
                        <td className="p-4">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold ${
                            index === 0 
                              ? 'bg-[#D90429] text-white' 
                              : 'bg-[#F8F9FA] text-[#003049]'
                          }`}>
                            {index + 1}
                          </div>
                        </td>
                        <td className="p-4">
                          <p className="font-semibold text-[#003049]">{candidate.full_name}</p>
                        </td>
                        <td className="p-4 text-[#64748B]">{candidate.party_name}</td>
                        <td className="p-4 text-right font-semibold text-[#003049]">
                          {candidate.vote_count.toLocaleString()}
                        </td>
                        <td className="p-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <div className="w-24 h-2 bg-[#E2E8F0] rounded-full overflow-hidden">
                              <div 
                                className="h-full rounded-full"
                                style={{ 
                                  width: `${candidate.percentage}%`,
                                  backgroundColor: COLORS[index % COLORS.length]
                                }}
                              />
                            </div>
                            <span className="font-semibold text-[#003049] w-16 text-right">
                              {candidate.percentage}%
                            </span>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>

      <Footer />
    </div>
  );
}
