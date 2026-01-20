import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { ref, get } from 'firebase/database';
import { database } from '@/lib/firebase';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import Loader from '@/components/ui/loader';
import EmptyState from '@/components/ui/empty-state';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Link } from 'react-router-dom';
import {
  Briefcase,
  IndianRupee,
  Clock,
  CheckCircle2,
  XCircle,
  ExternalLink,
  AlertCircle,
  ChevronUp,
  ChevronDown,
  Search
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { useDebounce } from '@/hooks/useDebounce';

type Priority = 'high' | 'medium' | 'low';

interface WorkSubmission {
  id: string;
  campaignId: string;
  campaignTitle: string;
  status: 'pending' | 'approved' | 'rejected';
  submittedAt: number;
  reward: number;
  proofLink: string;
  rejectionReason?: string;
  priority: Priority;
}

const priorityOrder: Record<Priority, number> = {
  high: 1,
  medium: 2,
  low: 3,
};

const MyWork = () => {
  const { profile } = useAuth();
  const [works, setWorks] = useState<WorkSubmission[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [sortBy, setSortBy] = useState<'date' | 'priority'>('date');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [searchQuery, setSearchQuery] = useState('');
  const debouncedSearch = useDebounce(searchQuery, 500);

  useEffect(() => {
    const fetchWorks = async () => {
      if (!profile?.uid) return;

      try {
        const worksSnap = await get(ref(database, `works/${profile.uid}`));
        if (worksSnap.exists()) {
          const data = worksSnap.val();
          const worksArray: WorkSubmission[] = Object.entries(data)
            .map(([id, work]: [string, unknown]) => ({
              id,
              priority: work.priority ?? 'medium',
              ...work,
            }))
            .sort((a, b) => b.submittedAt - a.submittedAt);
          setWorks(worksArray);
        }
      } catch (error) {
        console.error('Error fetching works:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchWorks();
  }, [profile?.uid]);

  const filteredWorks = works.filter((work) => {
    const matchesStatus = filter === 'all' || work.status === filter;
    const matchesSearch = work.campaignTitle
      .toLowerCase()
      .includes(debouncedSearch.toLowerCase());
    return matchesStatus && matchesSearch;
  });

  const sortedWorks = [...filteredWorks].sort((a, b) => {
    let comparison = 0;
    switch (sortBy) {
      case 'date':
        comparison = a.submittedAt - b.submittedAt;
        break;
      case 'priority':
        comparison = priorityOrder[a.priority] - priorityOrder[b.priority];
        break;
    }
    return sortOrder === 'asc' ? comparison : -comparison;
  });

  const getPriorityBadge = (priority: Priority) => {
    const styles = {
      high: 'border-red-500 text-red-500',
      medium: 'border-yellow-500 text-yellow-500',
      low: 'border-blue-500 text-blue-500',
    };

    return (
      <Badge
        variant="outline"
        className={styles[priority]}
        aria-label={`Priority: ${priority}`}
      >
        {priority.toUpperCase()}
      </Badge>
    );
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending':
        return <Clock className="h-4 w-4 text-amber-500" />;
      case 'approved':
        return <CheckCircle2 className="h-4 w-4 text-green-500" />;
      case 'rejected':
        return <XCircle className="h-4 w-4 text-red-500" />;
      default:
        return null;
    }
  };

  const stats = {
    all: works.length,
    pending: works.filter(w => w.status === 'pending').length,
    approved: works.filter(w => w.status === 'approved').length,
    rejected: works.filter(w => w.status === 'rejected').length,
    totalEarnings: works
      .filter(w => w.status === 'approved')
      .reduce((sum, w) => sum + w.reward, 0),
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Navbar />

      <main className="flex-1 container mx-auto px-4 py-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="font-display text-3xl font-bold text-foreground">
              My Work
            </h1>
            <p className="text-muted-foreground mt-1">Track and manage your submitted tasks</p>
          </div>

          <div className="relative w-full md:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search campaigns..."
              className="pl-9"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
          {[
            { label: 'Total Tasks', value: stats.all, color: 'bg-primary/10 text-primary' },
            { label: 'Pending', value: stats.pending, color: 'bg-amber-500/10 text-amber-600' },
            { label: 'Approved', value: stats.approved, color: 'bg-green-500/10 text-green-600' },
            { label: 'Rejected', value: stats.rejected, color: 'bg-red-500/10 text-red-600' },
            { label: 'Earnings', value: `₹${stats.totalEarnings.toFixed(2)}`, color: 'bg-accent/10 text-accent' },
          ].map((stat, i) => (
            <Card key={i} className="border-none shadow-sm h-full">
              <CardContent className="p-4 flex flex-col items-center justify-center text-center">
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-1">{stat.label}</p>
                <p className={`text-xl font-bold ${stat.color} px-3 py-1 rounded-full`}>{stat.value}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="flex items-center justify-between mb-6">
          <Tabs value={filter} onValueChange={(v) => setFilter(v as unknown)} className="w-full">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <TabsList>
                <TabsTrigger value="all">All</TabsTrigger>
                <TabsTrigger value="pending">Pending</TabsTrigger>
                <TabsTrigger value="approved">Approved</TabsTrigger>
                <TabsTrigger value="rejected">Rejected</TabsTrigger>
              </TabsList>

              <div className="flex gap-2">
                <Button
                  variant={sortBy === 'date' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => {
                    if (sortBy === 'date') {
                      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
                    } else {
                      setSortBy('date');
                      setSortOrder('desc');
                    }
                  }}
                  className="gap-1"
                >
                  Date
                  {sortBy === 'date' && (sortOrder === 'asc' ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />)}
                </Button>
                <Button
                  variant={sortBy === 'priority' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => {
                    if (sortBy === 'priority') {
                      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
                    } else {
                      setSortBy('priority');
                      setSortOrder('asc');
                    }
                  }}
                  className="gap-1"
                >
                  Priority
                  {sortBy === 'priority' && (sortOrder === 'asc' ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />)}
                </Button>
              </div>
            </div>

            <TabsContent value={filter} className="mt-6">
              {loading ? (
                <Loader type="work" count={3} />
              ) : sortedWorks.length === 0 ? (
                <EmptyState
                  icon={<Briefcase className="h-16 w-16" />}
                  title={debouncedSearch ? "No Matching Results" : "No Work Found"}
                  description={
                    debouncedSearch
                      ? `We couldn't find anything matching "${debouncedSearch}"`
                      : filter === 'all'
                        ? "You haven't submitted any work yet. Start by browsing available campaigns!"
                        : `No ${filter} submissions found.`
                  }
                  action={
                    debouncedSearch
                      ? {
                          label: "Clear Search",
                          onClick: () => setSearchQuery(''),
                          variant: 'outline'
                        }
                      : filter === 'all'
                        ? {
                            label: "Browse Campaigns",
                            href: "/campaigns"
                          }
                        : {
                            label: "View All Work",
                            onClick: () => setFilter('all'),
                            variant: 'outline'
                          }
                  }
                />
              ) : (
                <div className="space-y-4">
                  {sortedWorks.map((work) => (
                    <Card key={work.id} className="hover:shadow-md transition-shadow">
                      <CardContent className="pt-6">
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                          <div className="flex items-start gap-4">
                            <div className="mt-1">
                              {getStatusIcon(work.status)}
                            </div>
                            <div>
                              <h3 className="font-semibold text-lg leading-tight mb-1">
                                {work.campaignTitle}
                              </h3>
                              <p className="text-sm text-muted-foreground flex items-center gap-1">
                                <Clock className="h-3 w-3" />
                                Submitted on {new Date(work.submittedAt).toLocaleDateString()}
                              </p>
                            </div>
                          </div>

                          <div className="flex flex-row sm:flex-col items-center sm:items-end justify-between gap-2">
                            {getPriorityBadge(work.priority)}
                            <p className="font-bold text-xl flex items-center text-primary">
                              <IndianRupee className="h-4 w-4" />
                              {work.reward.toFixed(2)}
                            </p>
                          </div>
                        </div>

                        {work.status === 'rejected' && work.rejectionReason && (
                          <div className="mt-4 flex gap-2 p-3 bg-destructive/5 border border-destructive/20 rounded-lg">
                            <AlertCircle className="h-4 w-4 text-destructive shrink-0 mt-0.5" />
                            <p className="text-sm text-destructive">{work.rejectionReason}</p>
                          </div>
                        )}

                        <div className="mt-6 flex flex-wrap gap-4 pt-4 border-t border-border/50">
                          <a
                            href={work.proofLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-sm font-medium text-accent hover:text-accent/80 flex items-center gap-1.5 transition-colors"
                          >
                            View Proof
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                          <Link
                            to={`/campaigns/${work.campaignId}`}
                            className="text-sm font-medium text-muted-foreground hover:text-foreground flex items-center gap-1.5 transition-colors"
                          >
                            View Campaign
                            <ExternalLink className="h-3.5 w-3.5" />
                          </Link>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </TabsContent>
          </Tabs>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default MyWork;
