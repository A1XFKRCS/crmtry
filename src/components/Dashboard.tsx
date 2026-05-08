import { useState, useEffect } from 'react';
import { db } from '../lib/firebase';
import { collection, query, limit, orderBy, onSnapshot, getDocs } from 'firebase/firestore';
import { Lead, OperationType } from '../types';
import { handleFirestoreError } from '../lib/error-handler';
import { TrendingUp, Users, Target, CheckCircle2, Clock, BarChart3 } from 'lucide-react';
import { motion } from 'motion/react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';

interface DashboardProps {
  onLeadClick: (id: string) => void;
}

const chartData = [
  { name: 'New', value: 400 },
  { name: 'Cont.', value: 300 },
  { name: 'Qual.', value: 200 },
  { name: 'Prop.', value: 150 },
  { name: 'Negot.', value: 100 },
  { name: 'Won', value: 80 },
];

export default function Dashboard({ onLeadClick }: DashboardProps) {
  const [stats, setStats] = useState({
    totalLeads: 0,
    newLeads: 0,
    potentialValue: 0,
    conversionRate: 0
  });
  const [recentLeads, setRecentLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Fetch stats
    const leadsRef = collection(db, 'leads');
    const qRecent = query(leadsRef, orderBy('createdAt', 'desc'), limit(5));

    const unsubscribe = onSnapshot(qRecent, (snapshot) => {
      const leads = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Lead));
      setRecentLeads(leads);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'leads');
    });

    // For total stats, we can do a simple count for now (small scale)
    getDocs(leadsRef).then(snapshot => {
      const allLeads = snapshot.docs.map(doc => doc.data() as Lead);
      const total = allLeads.length;
      const newValue = allLeads.reduce((acc, lead) => acc + (lead.value || 0), 0);
      const newCount = allLeads.filter(l => l.status === 'New').length;
      const won = allLeads.filter(l => l.status === 'Closed Won').length;
      
      setStats({
        totalLeads: total,
        newLeads: newCount,
        potentialValue: newValue,
        conversionRate: total > 0 ? Math.round((won / total) * 100) : 0
      });
    });

    return () => unsubscribe();
  }, []);

  return (
    <div className="space-y-8">
      {/* Stats Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard 
          icon={<Users className="h-5 w-5" />} 
          label="Total Leads" 
          value={stats.totalLeads.toString()} 
          trend="+12%" 
        />
        <StatCard 
          icon={<Target className="h-5 w-5" />} 
          label="Potential Value" 
          value={`$${stats.potentialValue.toLocaleString()}`} 
          trend="+8%" 
        />
        <StatCard 
          icon={<CheckCircle2 className="h-5 w-5" />} 
          label="Conversion" 
          value={`${stats.conversionRate}%`} 
          trend="+2%" 
        />
        <StatCard 
          icon={<Clock className="h-5 w-5" />} 
          label="New Leads" 
          value={stats.newLeads.toString()} 
          trend="Today" 
        />
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        {/* Recent Activity / Leads */}
        <div className="lg:col-span-2">
          <div className="rounded-3xl bg-white p-6 shadow-sm border border-zinc-100">
            <h3 className="mb-6 font-semibold text-zinc-900">Recently Added Leads</h3>
            <div className="space-y-1">
              {recentLeads.length === 0 && !loading ? (
                <div className="py-12 text-center">
                  <p className="text-sm text-zinc-500">No leads found. Start by adding one!</p>
                </div>
              ) : (
                recentLeads.map((lead) => (
                  <button
                    key={lead.id}
                    onClick={() => onLeadClick(lead.id)}
                    className="flex w-full items-center justify-between rounded-2xl p-4 transition-colors hover:bg-zinc-50"
                  >
                    <div className="flex items-center gap-4">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-zinc-100 font-medium text-zinc-900">
                        {lead.firstName[0]}{lead.lastName[0]}
                      </div>
                      <div className="text-left">
                        <p className="text-sm font-medium text-zinc-900">{lead.firstName} {lead.lastName}</p>
                        <p className="text-xs text-zinc-500">{lead.company || 'Private Lead'}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-6">
                      <div className="text-right">
                        <p className="text-sm font-medium text-zinc-900">${lead.value.toLocaleString()}</p>
                        <p className="text-[10px] text-zinc-400 uppercase tracking-wide">{lead.status}</p>
                      </div>
                      <StatusBadge status={lead.status} />
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Quick Insights */}
        <div className="space-y-6">
          <div className="rounded-3xl bg-white p-6 shadow-sm border border-zinc-100">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-zinc-900 flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-zinc-400" />
                Pipeline Distribution
              </h3>
            </div>
            <div className="h-[200px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                  <XAxis 
                    dataKey="name" 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fontSize: 10, fill: '#A1A1AA' }} 
                  />
                  <Tooltip 
                    cursor={{ fill: '#f8f8f8' }}
                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                  />
                  <Bar dataKey="value" radius={[4, 4, 4, 4]}>
                    {chartData.map((_, index) => (
                      <Cell key={index} fill={index === 5 ? '#18181b' : '#e4e4e7'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-3xl bg-zinc-900 p-6 text-white shadow-sm">
            <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-white/10">
              <TrendingUp className="h-5 w-5" />
            </div>
            <h3 className="text-lg font-medium">Monthly Target</h3>
            <p className="mt-1 text-sm text-zinc-400">You're at 64% of your goal this month.</p>
            <div className="mt-10">
              <div className="flex items-end justify-between">
                <span className="text-3xl font-light">$42,500</span>
                <span className="text-xs text-zinc-400">/ $80,000</span>
              </div>
              <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                <div className="h-full w-[64%] rounded-full bg-white" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ icon, label, value, trend }: { icon: React.ReactNode, label: string, value: string, trend: string }) {
  return (
    <div className="rounded-3xl bg-white p-6 shadow-sm border border-zinc-100">
      <div className="flex items-center justify-between">
        <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-zinc-50 text-zinc-900">
          {icon}
        </div>
        <span className="text-[10px] font-semibold text-emerald-600 uppercase tracking-wider">{trend}</span>
      </div>
      <p className="mt-4 text-xs font-medium text-zinc-500">{label}</p>
      <p className="mt-1 text-2xl font-semibold tracking-tight text-zinc-900">{value}</p>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const colors: Record<string, string> = {
    'New': 'bg-blue-50 text-blue-600',
    'Contacted': 'bg-amber-50 text-amber-600',
    'Qualified': 'bg-purple-50 text-purple-600',
    'Proposal': 'bg-indigo-50 text-indigo-600',
    'Negotiation': 'bg-orange-50 text-orange-600',
    'Closed Won': 'bg-emerald-50 text-emerald-600',
    'Closed Lost': 'bg-rose-50 text-rose-600'
  };

  return (
    <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium leading-none ${colors[status] || 'bg-zinc-100 text-zinc-600'}`}>
      {status}
    </span>
  );
}
