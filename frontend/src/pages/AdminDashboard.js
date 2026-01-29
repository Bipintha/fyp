import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { toast } from 'sonner';
import axios from 'axios';
import { 
  LayoutDashboard, Users, Vote, BarChart3, Plus, Trash2, 
  CheckCircle2, XCircle, Calendar, UserCheck, Shield, Eye, 
  FileImage, User, AlertTriangle
} from 'lucide-react';

const API_URL = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function AdminDashboard() {
  const { token } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const [stats, setStats] = useState(null);
  const [elections, setElections] = useState([]);
  const [users, setUsers] = useState([]);
  const [candidates, setCandidates] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Dialog states
  const [electionDialogOpen, setElectionDialogOpen] = useState(false);
  const [candidateDialogOpen, setCandidateDialogOpen] = useState(false);
  const [userDetailsDialogOpen, setUserDetailsDialogOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [selectedElection, setSelectedElection] = useState(null);
  
  // Form states
  const [electionForm, setElectionForm] = useState({
    title: '',
    description: '',
    election_type: 'national',
    province_id: null,
    start_date: '',
    end_date: ''
  });
  
  const [candidateForm, setCandidateForm] = useState({
    election_id: '',
    full_name: '',
    party_name: '',
    party_symbol: '',
    bio: '',
    photo_url: ''
  });

  const headers = { Authorization: `Bearer ${token}` };

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [statsRes, electionsRes, usersRes, candidatesRes] = await Promise.all([
        axios.get(`${API_URL}/admin/stats`, { headers }),
        axios.get(`${API_URL}/elections`, { headers }),
        axios.get(`${API_URL}/admin/users`, { headers }),
        axios.get(`${API_URL}/candidates`, { headers })
      ]);
      
      setStats(statsRes.data);
      setElections(electionsRes.data);
      setUsers(usersRes.data);
      setCandidates(candidatesRes.data);
    } catch (error) {
      console.error('Failed to fetch data:', error);
      toast.error('Failed to load admin data');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateElection = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API_URL}/elections`, electionForm, { headers });
      toast.success('Election created successfully');
      setElectionDialogOpen(false);
      setElectionForm({
        title: '',
        description: '',
        election_type: 'national',
        province_id: null,
        start_date: '',
        end_date: ''
      });
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to create election');
    }
  };

  const handleUpdateElectionStatus = async (electionId, status) => {
    try {
      await axios.patch(`${API_URL}/elections/${electionId}/status?status=${status}`, {}, { headers });
      toast.success('Election status updated');
      fetchData();
    } catch (error) {
      toast.error('Failed to update status');
    }
  };

  const handleDeleteElection = async (electionId) => {
    if (!confirm('Are you sure you want to delete this election?')) return;
    try {
      await axios.delete(`${API_URL}/elections/${electionId}`, { headers });
      toast.success('Election deleted');
      fetchData();
    } catch (error) {
      toast.error('Failed to delete election');
    }
  };

  const handleCreateCandidate = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API_URL}/candidates`, candidateForm, { headers });
      toast.success('Candidate added successfully');
      setCandidateDialogOpen(false);
      setCandidateForm({
        election_id: '',
        full_name: '',
        party_name: '',
        party_symbol: '',
        bio: '',
        photo_url: ''
      });
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to add candidate');
    }
  };

  const handleDeleteCandidate = async (candidateId) => {
    if (!confirm('Are you sure you want to delete this candidate?')) return;
    try {
      await axios.delete(`${API_URL}/candidates/${candidateId}`, { headers });
      toast.success('Candidate deleted');
      fetchData();
    } catch (error) {
      toast.error('Failed to delete candidate');
    }
  };

  const handleVerifyUser = async (userId) => {
    try {
      const response = await axios.patch(`${API_URL}/admin/users/${userId}/verify`, {}, { headers });
      if (response.data.email_sent) {
        toast.success('User verified and notified via email');
      } else {
        toast.success('User verified (email notification failed)');
      }
      fetchData();
    } catch (error) {
      toast.error('Failed to verify user');
    }
  };

  const handleMakeAdmin = async (userId) => {
    try {
      await axios.patch(`${API_URL}/admin/users/${userId}/make-admin`, {}, { headers });
      toast.success('User is now an admin');
      fetchData();
    } catch (error) {
      toast.error('Failed to update user role');
    }
  };

  const handleRemoveAdmin = async (userId) => {
    if (!confirm('Remove admin privileges from this user?')) return;
    try {
      await axios.patch(`${API_URL}/admin/users/${userId}/remove-admin`, {}, { headers });
      toast.success('Admin privileges removed');
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to remove admin');
    }
  };

  const handleViewUserDetails = async (userId) => {
    try {
      const response = await axios.get(`${API_URL}/admin/users/${userId}`, { headers });
      setSelectedUser(response.data);
      setUserDetailsDialogOpen(true);
    } catch (error) {
      toast.error('Failed to load user details');
    }
  };

  const handleRejectUser = async (userId) => {
    if (!confirm('Reject this user? They will be notified via email and their account will be deleted. They will need to register again.')) return;
    try {
      const response = await axios.post(`${API_URL}/admin/users/${userId}/reject`, {}, { headers });
      if (response.data.email_sent) {
        toast.success('User rejected and notified via email');
      } else {
        toast.success('User rejected (email notification failed)');
      }
      setUserDetailsDialogOpen(false);
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to reject user');
    }
  };

  const handleDeleteUser = async (userId) => {
    if (!confirm('Permanently delete this user? This action cannot be undone.')) return;
    try {
      await axios.delete(`${API_URL}/admin/users/${userId}`, { headers });
      toast.success('User deleted successfully');
      setUserDetailsDialogOpen(false);
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to delete user');
    }
  };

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
          {/* Header */}
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
            <div>
              <h1 className="text-3xl font-bold text-[#003049] mb-1">Admin Dashboard</h1>
              <p className="text-[#64748B]">Manage elections, candidates, and voters</p>
            </div>
            <div className="flex gap-2">
              <Dialog open={electionDialogOpen} onOpenChange={setElectionDialogOpen}>
                <DialogTrigger asChild>
                  <Button className="bg-[#D90429] hover:bg-[#B90322] text-white" data-testid="create-election-btn">
                    <Plus className="w-4 h-4 mr-2" />
                    New Election
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-lg">
                  <DialogHeader>
                    <DialogTitle>Create New Election</DialogTitle>
                    <DialogDescription>
                      Fill in the details to create a new election.
                    </DialogDescription>
                  </DialogHeader>
                  <form onSubmit={handleCreateElection} className="space-y-4">
                    <div>
                      <Label>Election Title</Label>
                      <Input
                        value={electionForm.title}
                        onChange={(e) => setElectionForm({ ...electionForm, title: e.target.value })}
                        placeholder="e.g., Presidential Election 2024"
                        required
                        data-testid="election-title-input"
                      />
                    </div>
                    <div>
                      <Label>Description</Label>
                      <Input
                        value={electionForm.description}
                        onChange={(e) => setElectionForm({ ...electionForm, description: e.target.value })}
                        placeholder="Brief description of the election"
                        required
                      />
                    </div>
                    <div>
                      <Label>Election Type</Label>
                      <Select
                        value={electionForm.election_type}
                        onValueChange={(value) => setElectionForm({ ...electionForm, election_type: value })}
                      >
                        <SelectTrigger data-testid="election-type-select">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="national">National</SelectItem>
                          <SelectItem value="provincial">Provincial</SelectItem>
                          <SelectItem value="local">Local</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label>Start Date</Label>
                        <Input
                          type="date"
                          value={electionForm.start_date}
                          onChange={(e) => setElectionForm({ ...electionForm, start_date: e.target.value })}
                          required
                          data-testid="election-start-date"
                        />
                      </div>
                      <div>
                        <Label>End Date</Label>
                        <Input
                          type="date"
                          value={electionForm.end_date}
                          onChange={(e) => setElectionForm({ ...electionForm, end_date: e.target.value })}
                          required
                          data-testid="election-end-date"
                        />
                      </div>
                    </div>
                    <DialogFooter>
                      <Button type="submit" className="bg-[#D90429] hover:bg-[#B90322]" data-testid="submit-election-btn">
                        Create Election
                      </Button>
                    </DialogFooter>
                  </form>
                </DialogContent>
              </Dialog>

              <Dialog open={candidateDialogOpen} onOpenChange={setCandidateDialogOpen}>
                <DialogTrigger asChild>
                  <Button variant="outline" className="border-[#003049] text-[#003049]" data-testid="add-candidate-btn">
                    <Plus className="w-4 h-4 mr-2" />
                    Add Candidate
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-lg">
                  <DialogHeader>
                    <DialogTitle>Add New Candidate</DialogTitle>
                    <DialogDescription>
                      Add a candidate to an existing election.
                    </DialogDescription>
                  </DialogHeader>
                  <form onSubmit={handleCreateCandidate} className="space-y-4">
                    <div>
                      <Label>Select Election</Label>
                      <Select
                        value={candidateForm.election_id}
                        onValueChange={(value) => setCandidateForm({ ...candidateForm, election_id: value })}
                      >
                        <SelectTrigger data-testid="candidate-election-select">
                          <SelectValue placeholder="Choose an election" />
                        </SelectTrigger>
                        <SelectContent>
                          {elections.map((election) => (
                            <SelectItem key={election.id} value={election.id}>
                              {election.title}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>Full Name</Label>
                      <Input
                        value={candidateForm.full_name}
                        onChange={(e) => setCandidateForm({ ...candidateForm, full_name: e.target.value })}
                        placeholder="Candidate's full name"
                        required
                        data-testid="candidate-name-input"
                      />
                    </div>
                    <div>
                      <Label>Party Name</Label>
                      <Input
                        value={candidateForm.party_name}
                        onChange={(e) => setCandidateForm({ ...candidateForm, party_name: e.target.value })}
                        placeholder="Political party name"
                        required
                      />
                    </div>
                    <div>
                      <Label>Party Symbol</Label>
                      <Input
                        value={candidateForm.party_symbol}
                        onChange={(e) => setCandidateForm({ ...candidateForm, party_symbol: e.target.value })}
                        placeholder="e.g., Sun, Tree, etc."
                        required
                      />
                    </div>
                    <div>
                      <Label>Bio</Label>
                      <Input
                        value={candidateForm.bio}
                        onChange={(e) => setCandidateForm({ ...candidateForm, bio: e.target.value })}
                        placeholder="Brief biography"
                        required
                      />
                    </div>
                    <DialogFooter>
                      <Button type="submit" className="bg-[#D90429] hover:bg-[#B90322]" data-testid="submit-candidate-btn">
                        Add Candidate
                      </Button>
                    </DialogFooter>
                  </form>
                </DialogContent>
              </Dialog>
            </div>
          </div>

          {/* Tabs */}
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="bg-white border border-[#E2E8F0] mb-6">
              <TabsTrigger value="overview" className="data-[state=active]:bg-[#D90429] data-[state=active]:text-white">
                <LayoutDashboard className="w-4 h-4 mr-2" />
                Overview
              </TabsTrigger>
              <TabsTrigger value="elections" className="data-[state=active]:bg-[#D90429] data-[state=active]:text-white">
                <Vote className="w-4 h-4 mr-2" />
                Elections
              </TabsTrigger>
              <TabsTrigger value="candidates" className="data-[state=active]:bg-[#D90429] data-[state=active]:text-white">
                <Users className="w-4 h-4 mr-2" />
                Candidates
              </TabsTrigger>
              <TabsTrigger value="voters" className="data-[state=active]:bg-[#D90429] data-[state=active]:text-white">
                <UserCheck className="w-4 h-4 mr-2" />
                Voters
              </TabsTrigger>
            </TabsList>

            {/* Overview Tab */}
            <TabsContent value="overview">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                <Card className="border-[#E2E8F0]">
                  <CardContent className="p-6">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-xl bg-[#D90429]/10 flex items-center justify-center">
                        <Users className="w-6 h-6 text-[#D90429]" />
                      </div>
                      <div>
                        <p className="text-2xl font-bold text-[#003049]">{stats?.total_users || 0}</p>
                        <p className="text-sm text-[#64748B]">Total Users</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="border-[#E2E8F0]">
                  <CardContent className="p-6">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-xl bg-[#003049]/10 flex items-center justify-center">
                        <Vote className="w-6 h-6 text-[#003049]" />
                      </div>
                      <div>
                        <p className="text-2xl font-bold text-[#003049]">{stats?.total_elections || 0}</p>
                        <p className="text-sm text-[#64748B]">Total Elections</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="border-[#E2E8F0]">
                  <CardContent className="p-6">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-xl bg-[#2E8B57]/10 flex items-center justify-center">
                        <BarChart3 className="w-6 h-6 text-[#2E8B57]" />
                      </div>
                      <div>
                        <p className="text-2xl font-bold text-[#003049]">{stats?.active_elections || 0}</p>
                        <p className="text-sm text-[#64748B]">Active Elections</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="border-[#E2E8F0]">
                  <CardContent className="p-6">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-xl bg-[#64748B]/10 flex items-center justify-center">
                        <CheckCircle2 className="w-6 h-6 text-[#64748B]" />
                      </div>
                      <div>
                        <p className="text-2xl font-bold text-[#003049]">{stats?.total_votes || 0}</p>
                        <p className="text-sm text-[#64748B]">Total Votes</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Recent Elections */}
              <Card className="border-[#E2E8F0]">
                <CardHeader>
                  <CardTitle className="text-[#003049]">Recent Elections</CardTitle>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Title</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Votes</TableHead>
                        <TableHead>End Date</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {elections.slice(0, 5).map((election) => (
                        <TableRow key={election.id}>
                          <TableCell className="font-medium">{election.title}</TableCell>
                          <TableCell className="capitalize">{election.election_type}</TableCell>
                          <TableCell>
                            <Badge className={
                              election.status === 'active' ? 'bg-[#2E8B57]/10 text-[#2E8B57]' :
                              election.status === 'upcoming' ? 'bg-[#003049]/10 text-[#003049]' :
                              'bg-[#64748B]/10 text-[#64748B]'
                            }>
                              {election.status}
                            </Badge>
                          </TableCell>
                          <TableCell>{election.total_votes}</TableCell>
                          <TableCell>{new Date(election.end_date).toLocaleDateString()}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Elections Tab */}
            <TabsContent value="elections">
              <Card className="border-[#E2E8F0]">
                <CardContent className="p-0">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Title</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Dates</TableHead>
                        <TableHead>Votes</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {elections.map((election) => (
                        <TableRow key={election.id} data-testid={`admin-election-${election.id}`}>
                          <TableCell className="font-medium">{election.title}</TableCell>
                          <TableCell className="capitalize">{election.election_type}</TableCell>
                          <TableCell>
                            <Select
                              value={election.status}
                              onValueChange={(status) => handleUpdateElectionStatus(election.id, status)}
                            >
                              <SelectTrigger className="w-32">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="upcoming">Upcoming</SelectItem>
                                <SelectItem value="active">Active</SelectItem>
                                <SelectItem value="completed">Completed</SelectItem>
                              </SelectContent>
                            </Select>
                          </TableCell>
                          <TableCell>
                            <div className="text-sm">
                              <p>{new Date(election.start_date).toLocaleDateString()}</p>
                              <p className="text-[#64748B]">to {new Date(election.end_date).toLocaleDateString()}</p>
                            </div>
                          </TableCell>
                          <TableCell>{election.total_votes}</TableCell>
                          <TableCell>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="text-[#D90429] hover:bg-[#D90429]/10"
                              onClick={() => handleDeleteElection(election.id)}
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Candidates Tab */}
            <TabsContent value="candidates">
              <Card className="border-[#E2E8F0]">
                <CardContent className="p-0">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Name</TableHead>
                        <TableHead>Party</TableHead>
                        <TableHead>Election</TableHead>
                        <TableHead>Votes</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {candidates.map((candidate) => {
                        const election = elections.find(e => e.id === candidate.election_id);
                        return (
                          <TableRow key={candidate.id}>
                            <TableCell className="font-medium">{candidate.full_name}</TableCell>
                            <TableCell>
                              <div>
                                <p>{candidate.party_name}</p>
                                <p className="text-sm text-[#64748B]">{candidate.party_symbol}</p>
                              </div>
                            </TableCell>
                            <TableCell>{election?.title || 'Unknown'}</TableCell>
                            <TableCell>{candidate.vote_count}</TableCell>
                            <TableCell>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="text-[#D90429] hover:bg-[#D90429]/10"
                                onClick={() => handleDeleteCandidate(candidate.id)}
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Voters Tab */}
            <TabsContent value="voters">
              <Card className="border-[#E2E8F0]">
                <CardContent className="p-0">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Name</TableHead>
                        <TableHead>Email</TableHead>
                        <TableHead>Citizenship #</TableHead>
                        <TableHead>Age</TableHead>
                        <TableHead>District</TableHead>
                        <TableHead>Documents</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {users.map((user) => (
                        <TableRow key={user.id}>
                          <TableCell className="font-medium">
                            <div className="flex items-center gap-2">
                              {user.full_name}
                              {user.is_admin && (
                                <Badge className="bg-[#003049]/10 text-[#003049]">Admin</Badge>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>{user.email}</TableCell>
                          <TableCell className="font-mono text-sm">{user.citizenship_number}</TableCell>
                          <TableCell>
                            {user.age ? (
                              <span className={user.age >= 18 ? 'text-[#2E8B57]' : 'text-[#D90429]'}>
                                {user.age} yrs
                                {user.age < 18 && (
                                  <AlertTriangle className="w-3 h-3 inline ml-1" />
                                )}
                              </span>
                            ) : '-'}
                          </TableCell>
                          <TableCell>{user.district}</TableCell>
                          <TableCell>
                            {user.citizenship_photo || user.user_photo ? (
                              <Button
                                variant="ghost"
                                size="sm"
                                className="text-[#003049]"
                                onClick={() => handleViewUserDetails(user.id)}
                              >
                                <Eye className="w-4 h-4 mr-1" />
                                View
                              </Button>
                            ) : (
                              <span className="text-[#D90429] text-sm">
                                <XCircle className="w-3 h-3 inline mr-1" />
                                Missing
                              </span>
                            )}
                          </TableCell>
                          <TableCell>
                            {user.is_verified ? (
                              <Badge className="bg-[#2E8B57]/10 text-[#2E8B57]">
                                <CheckCircle2 className="w-3 h-3 mr-1" />
                                Verified
                              </Badge>
                            ) : (
                              <Badge className="bg-[#D90429]/10 text-[#D90429]">
                                <XCircle className="w-3 h-3 mr-1" />
                                Pending
                              </Badge>
                            )}
                          </TableCell>
                          <TableCell>
                            <div className="flex gap-1 flex-wrap">
                              {!user.is_verified && (
                                <>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="text-[#2E8B57] hover:bg-[#2E8B57]/10"
                                    onClick={() => handleVerifyUser(user.id)}
                                    data-testid={`verify-user-${user.id}`}
                                  >
                                    <CheckCircle2 className="w-4 h-4 mr-1" />
                                    Verify
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="text-[#F59E0B] hover:bg-[#F59E0B]/10"
                                    onClick={() => handleRejectUser(user.id)}
                                    data-testid={`reject-user-${user.id}`}
                                  >
                                    <AlertTriangle className="w-4 h-4 mr-1" />
                                    Reject
                                  </Button>
                                </>
                              )}
                              {!user.is_admin ? (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="text-[#003049] hover:bg-[#003049]/10"
                                  onClick={() => handleMakeAdmin(user.id)}
                                >
                                  <Shield className="w-4 h-4 mr-1" />
                                  Admin
                                </Button>
                              ) : (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="text-[#D90429] hover:bg-[#D90429]/10"
                                  onClick={() => handleRemoveAdmin(user.id)}
                                  data-testid={`remove-admin-${user.id}`}
                                >
                                  <XCircle className="w-4 h-4 mr-1" />
                                  Demote
                                </Button>
                              )}
                              <Button
                                variant="ghost"
                                size="sm"
                                className="text-[#D90429] hover:bg-[#D90429]/10"
                                onClick={() => handleDeleteUser(user.id)}
                                data-testid={`delete-user-${user.id}`}
                              >
                                <Trash2 className="w-4 h-4 mr-1" />
                                Delete
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>

          {/* User Details Dialog */}
          <Dialog open={userDetailsDialogOpen} onOpenChange={setUserDetailsDialogOpen}>
            <DialogContent className="sm:max-w-2xl">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2 text-[#003049]">
                  <User className="w-5 h-5" />
                  User Verification Details
                </DialogTitle>
                <DialogDescription>
                  Review user documents for identity verification
                </DialogDescription>
              </DialogHeader>
              
              {selectedUser && (
                <div className="space-y-6">
                  {/* User Info */}
                  <div className="grid grid-cols-2 gap-4 p-4 bg-[#F8F9FA] rounded-lg">
                    <div>
                      <p className="text-sm text-[#64748B]">Full Name</p>
                      <p className="font-semibold text-[#003049]">{selectedUser.full_name}</p>
                    </div>
                    <div>
                      <p className="text-sm text-[#64748B]">Email</p>
                      <p className="font-semibold text-[#003049]">{selectedUser.email}</p>
                    </div>
                    <div>
                      <p className="text-sm text-[#64748B]">Citizenship Number</p>
                      <p className="font-mono text-[#003049]">{selectedUser.citizenship_number}</p>
                    </div>
                    <div>
                      <p className="text-sm text-[#64748B]">Age</p>
                      <p className={`font-semibold ${selectedUser.age >= 18 ? 'text-[#2E8B57]' : 'text-[#D90429]'}`}>
                        {selectedUser.age} years old
                        {selectedUser.age < 18 && ' (Under 18 - Cannot Vote)'}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-[#64748B]">District</p>
                      <p className="text-[#003049]">{selectedUser.district}</p>
                    </div>
                    <div>
                      <p className="text-sm text-[#64748B]">Status</p>
                      {selectedUser.is_verified ? (
                        <Badge className="bg-[#2E8B57]/10 text-[#2E8B57]">Verified</Badge>
                      ) : (
                        <Badge className="bg-[#D90429]/10 text-[#D90429]">Pending Verification</Badge>
                      )}
                    </div>
                  </div>

                  {/* Photos */}
                  <div className="grid grid-cols-2 gap-6">
                    <div>
                      <Label className="text-[#003049] font-medium mb-2 block">
                        <FileImage className="w-4 h-4 inline mr-2" />
                        Citizenship Photo
                      </Label>
                      {selectedUser.citizenship_photo ? (
                        <img 
                          src={selectedUser.citizenship_photo} 
                          alt="Citizenship" 
                          className="w-full h-48 object-cover rounded-lg border border-[#E2E8F0]"
                        />
                      ) : (
                        <div className="w-full h-48 bg-[#F8F9FA] rounded-lg border border-[#E2E8F0] flex items-center justify-center">
                          <span className="text-[#64748B]">No photo uploaded</span>
                        </div>
                      )}
                    </div>
                    <div>
                      <Label className="text-[#003049] font-medium mb-2 block">
                        <User className="w-4 h-4 inline mr-2" />
                        User Photo (Selfie)
                      </Label>
                      {selectedUser.user_photo ? (
                        <img 
                          src={selectedUser.user_photo} 
                          alt="User" 
                          className="w-full h-48 object-cover rounded-lg border border-[#E2E8F0]"
                        />
                      ) : (
                        <div className="w-full h-48 bg-[#F8F9FA] rounded-lg border border-[#E2E8F0] flex items-center justify-center">
                          <span className="text-[#64748B]">No photo uploaded</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  {!selectedUser.is_verified && (
                    <div className="flex justify-end gap-2 pt-4 border-t border-[#E2E8F0]">
                      <Button
                        variant="outline"
                        onClick={() => setUserDetailsDialogOpen(false)}
                      >
                        Cancel
                      </Button>
                      <Button
                        variant="outline"
                        className="border-[#F59E0B] text-[#F59E0B] hover:bg-[#F59E0B]/10"
                        onClick={() => handleRejectUser(selectedUser.id)}
                      >
                        <AlertTriangle className="w-4 h-4 mr-2" />
                        Reject & Notify
                      </Button>
                      <Button
                        className="bg-[#2E8B57] hover:bg-[#236B43] text-white"
                        onClick={() => {
                          handleVerifyUser(selectedUser.id);
                          setUserDetailsDialogOpen(false);
                        }}
                        disabled={selectedUser.age < 18}
                      >
                        <CheckCircle2 className="w-4 h-4 mr-2" />
                        Verify User
                      </Button>
                    </div>
                  )}

                  {selectedUser.is_verified && (
                    <div className="flex justify-end gap-2 pt-4 border-t border-[#E2E8F0]">
                      <Button
                        variant="outline"
                        onClick={() => setUserDetailsDialogOpen(false)}
                      >
                        Close
                      </Button>
                      <Button
                        variant="outline"
                        className="border-[#D90429] text-[#D90429] hover:bg-[#D90429]/10"
                        onClick={() => handleDeleteUser(selectedUser.id)}
                      >
                        <Trash2 className="w-4 h-4 mr-2" />
                        Delete User
                      </Button>
                    </div>
                  )}
                </div>
              )}
            </DialogContent>
          </Dialog>
        </div>
      </main>

      <Footer />
    </div>
  );
}
