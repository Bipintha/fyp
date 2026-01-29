import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { Header } from '@/components/Header';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { toast } from 'sonner';
import axios from 'axios';
import { 
  Vote, ArrowLeft, CheckCircle2, User, AlertTriangle, 
  Copy, Check, ExternalLink
} from 'lucide-react';

const API_URL = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function VotingPage() {
  const { electionId } = useParams();
  const navigate = useNavigate();
  const { user, token } = useAuth();
  const [election, setElection] = useState(null);
  const [candidates, setCandidates] = useState([]);
  const [selectedCandidate, setSelectedCandidate] = useState(null);
  const [hasVoted, setHasVoted] = useState(false);
  const [voteResult, setVoteResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false);
  const [successDialogOpen, setSuccessDialogOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetchData();
  }, [electionId]);

  const fetchData = async () => {
    try {
      const [electionRes, candidatesRes, voteCheckRes] = await Promise.all([
        axios.get(`${API_URL}/elections/${electionId}`),
        axios.get(`${API_URL}/candidates?election_id=${electionId}`),
        axios.get(`${API_URL}/votes/check/${electionId}`, {
          headers: { Authorization: `Bearer ${token}` }
        })
      ]);
      
      setElection(electionRes.data);
      setCandidates(candidatesRes.data);
      setHasVoted(voteCheckRes.data.has_voted);
      if (voteCheckRes.data.vote) {
        setVoteResult(voteCheckRes.data.vote);
      }
    } catch (error) {
      console.error('Failed to fetch data:', error);
      toast.error('Failed to load election details');
      navigate('/dashboard');
    } finally {
      setLoading(false);
    }
  };

  const handleVote = async () => {
    if (!selectedCandidate) {
      toast.error('Please select a candidate');
      return;
    }
    setConfirmDialogOpen(true);
  };

  const confirmVote = async () => {
    setSubmitting(true);
    setConfirmDialogOpen(false);

    try {
      const response = await axios.post(
        `${API_URL}/votes`,
        {
          election_id: electionId,
          candidate_id: selectedCandidate.id
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      setVoteResult(response.data);
      setHasVoted(true);
      setSuccessDialogOpen(true);
      toast.success('Your vote has been recorded!');
    } catch (error) {
      const message = error.response?.data?.detail || 'Failed to submit vote';
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  const copyVoteHash = () => {
    if (voteResult?.vote_hash) {
      navigator.clipboard.writeText(voteResult.vote_hash);
      setCopied(true);
      toast.success('Vote hash copied to clipboard');
      setTimeout(() => setCopied(false), 2000);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FDFDFF]">
        <div className="spinner"></div>
      </div>
    );
  }

  if (!election) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FDFDFF]">
        <p className="text-[#64748B]">Election not found</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8F9FA]">
      <Header />
      
      <main className="pt-24 pb-16">
        <div className="container-app max-w-4xl">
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
            <div className="flex items-center gap-4 mb-4">
              <div className="w-14 h-14 rounded-xl bg-[#D90429]/10 flex items-center justify-center">
                <Vote className="w-7 h-7 text-[#D90429]" />
              </div>
              <div>
                <h1 className="text-2xl md:text-3xl font-bold text-[#003049]">
                  {election.title}
                </h1>
                <p className="text-[#64748B]">{election.description}</p>
              </div>
            </div>
            
            {hasVoted && (
              <div className="mt-6 p-4 bg-[#2E8B57]/10 rounded-xl flex items-center gap-4">
                <CheckCircle2 className="w-6 h-6 text-[#2E8B57]" />
                <div>
                  <p className="font-semibold text-[#2E8B57]">You have already voted</p>
                  <p className="text-sm text-[#64748B]">
                    Vote Hash: <code className="font-mono">{voteResult?.vote_hash}</code>
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Candidates */}
          {!hasVoted && (
            <>
              <h2 className="text-xl font-bold text-[#003049] mb-4">Select Your Candidate</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
                {candidates.map((candidate) => (
                  <Card
                    key={candidate.id}
                    className={`cursor-pointer transition-all duration-200 ${
                      selectedCandidate?.id === candidate.id
                        ? 'border-2 border-[#D90429] bg-[#D90429]/5'
                        : 'border-[#E2E8F0] hover:border-[#D90429]/50'
                    }`}
                    onClick={() => setSelectedCandidate(candidate)}
                    data-testid={`candidate-card-${candidate.id}`}
                  >
                    <CardContent className="p-6">
                      <div className="flex items-start gap-4">
                        <div className="w-16 h-16 rounded-xl bg-[#003049]/10 flex items-center justify-center flex-shrink-0">
                          {candidate.photo_url ? (
                            <img 
                              src={candidate.photo_url} 
                              alt={candidate.full_name}
                              className="w-full h-full rounded-xl object-cover"
                            />
                          ) : (
                            <User className="w-8 h-8 text-[#003049]" />
                          )}
                        </div>
                        <div className="flex-1">
                          <h3 className="text-lg font-bold text-[#003049] mb-1">
                            {candidate.full_name}
                          </h3>
                          <p className="text-sm font-medium text-[#D90429] mb-2">
                            {candidate.party_name}
                          </p>
                          <p className="text-sm text-[#64748B] line-clamp-2">
                            {candidate.bio}
                          </p>
                        </div>
                        {selectedCandidate?.id === candidate.id && (
                          <CheckCircle2 className="w-6 h-6 text-[#D90429] flex-shrink-0" />
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>

              {/* Submit Button */}
              <div className="flex justify-center">
                <Button
                  onClick={handleVote}
                  disabled={!selectedCandidate || submitting || !user.is_verified}
                  className="px-12 py-6 bg-[#D90429] hover:bg-[#B90322] text-white text-lg font-semibold btn-lift"
                  data-testid="submit-vote-btn"
                >
                  {submitting ? (
                    <div className="spinner"></div>
                  ) : (
                    <>
                      <Vote className="mr-2 w-5 h-5" />
                      Submit Your Vote
                    </>
                  )}
                </Button>
              </div>

              {!user.is_verified && (
                <p className="text-center mt-4 text-[#D90429]">
                  Your account must be verified to vote.
                </p>
              )}
            </>
          )}

          {/* Already Voted - Show Results Link */}
          {hasVoted && (
            <div className="text-center">
              <Link to={`/results/${electionId}`}>
                <Button className="bg-[#003049] hover:bg-[#004d73] text-white">
                  View Election Results
                  <ExternalLink className="ml-2 w-4 h-4" />
                </Button>
              </Link>
            </div>
          )}
        </div>
      </main>

      {/* Confirmation Dialog */}
      <Dialog open={confirmDialogOpen} onOpenChange={setConfirmDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-[#003049]">
              <AlertTriangle className="w-5 h-5 text-[#D90429]" />
              Confirm Your Vote
            </DialogTitle>
            <DialogDescription>
              This action cannot be undone. Please confirm your selection.
            </DialogDescription>
          </DialogHeader>
          
          {selectedCandidate && (
            <div className="p-4 bg-[#F8F9FA] rounded-lg">
              <p className="text-sm text-[#64748B] mb-1">Your selection:</p>
              <p className="font-bold text-[#003049]">{selectedCandidate.full_name}</p>
              <p className="text-sm text-[#D90429]">{selectedCandidate.party_name}</p>
            </div>
          )}

          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => setConfirmDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button
              onClick={confirmVote}
              className="bg-[#D90429] hover:bg-[#B90322] text-white"
              data-testid="confirm-vote-btn"
            >
              Confirm Vote
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Success Dialog */}
      <Dialog open={successDialogOpen} onOpenChange={setSuccessDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <div className="mx-auto w-16 h-16 rounded-full bg-[#2E8B57]/10 flex items-center justify-center mb-4">
              <CheckCircle2 className="w-8 h-8 text-[#2E8B57]" />
            </div>
            <DialogTitle className="text-center text-[#003049]">
              Vote Successfully Recorded!
            </DialogTitle>
            <DialogDescription className="text-center">
              Your vote has been securely recorded. Save your vote hash for verification.
            </DialogDescription>
          </DialogHeader>
          
          {voteResult && (
            <div className="p-4 bg-[#F8F9FA] rounded-lg">
              <p className="text-sm text-[#64748B] mb-2">Your Vote Hash:</p>
              <div className="flex items-center gap-2">
                <code className="flex-1 px-4 py-2 bg-white border border-[#E2E8F0] rounded-lg font-mono text-lg text-center text-[#003049]">
                  {voteResult.vote_hash}
                </code>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={copyVoteHash}
                  className="flex-shrink-0"
                >
                  {copied ? <Check className="w-4 h-4 text-[#2E8B57]" /> : <Copy className="w-4 h-4" />}
                </Button>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button
              onClick={() => {
                setSuccessDialogOpen(false);
                navigate(`/results/${electionId}`);
              }}
              className="w-full bg-[#003049] hover:bg-[#004d73] text-white"
            >
              View Results
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
