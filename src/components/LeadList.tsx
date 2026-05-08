import { useState, useEffect } from 'react';
import { db } from '../lib/firebase';
import { collection, query, orderBy, onSnapshot } from 'firebase/firestore';
import { Lead, OperationType } from '../types';
import { handleFirestoreError } from '../lib/error-handler';
import { Building2, Mail, Phone, MoreHorizontal, Filter } from 'lucide-react';

interface LeadListProps {
  onLeadClick: (id: string) => void;
  searchQuery: string;
}

export default function LeadList({ onLeadClick, searchQuery }: LeadListProps) {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const leadsRef = collection(db, 'leads');
    const q = query(leadsRef, orderBy('createdAt', 'desc'));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const leadsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Lead));
      setLeads(leadsData);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'leads');
    });

    return () => unsubscribe();
  }, []);

  const filteredLeads = leads.filter(lead => {
    const searchLower = searchQuery.toLowerCase();
    return (
      lead.firstName.toLowerCase().includes(searchLower) ||
      lead.lastName.toLowerCase().includes(searchLower) ||
      (lead.company?.toLowerCase() || '').includes(searchLower) ||
      (lead.email?.toLowerCase() || '').includes(searchLower)
    );
  });

  if (loading) {
    return <div className="py-12 text-center text-zinc-400">Loading leads...</div>;
  }

  return (
    <div className="rounded-3xl bg-white shadow-sm border border-zinc-100 overflow-hidden">
      <div className="flex items-center justify-between border-b border-zinc-100 px-6 py-4">
        <h3 className="font-semibold text-zinc-900">All Leads</h3>
        <button className="flex items-center gap-2 rounded-lg border border-zinc-200 px-3 py-1.5 text-xs font-medium text-zinc-600 hover:bg-zinc-50">
          <Filter className="h-3 w-3" />
          Filters
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-zinc-50 bg-zinc-50/50">
              <th className="px-6 py-3 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">Lead</th>
              <th className="px-6 py-3 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">Status</th>
              <th className="px-6 py-3 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">Company</th>
              <th className="px-6 py-3 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">Value</th>
              <th className="px-6 py-3 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">Owner</th>
              <th className="px-6 py-3 text-[10px] font-semibold uppercase tracking-wider text-zinc-400"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-50">
            {filteredLeads.map((lead) => (
              <tr 
                key={lead.id} 
                onClick={() => onLeadClick(lead.id)}
                className="group cursor-pointer hover:bg-zinc-50"
              >
                <td className="px-6 py-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-zinc-100 font-medium text-zinc-900">
                      {lead.firstName[0]}{lead.lastName[0]}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-zinc-900">{lead.firstName} {lead.lastName}</p>
                      <p className="text-[10px] text-zinc-500">{lead.email}</p>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4">
                  <StatusBadge status={lead.status} />
                </td>
                <td className="px-6 py-4">
                  <div className="flex items-center gap-1.5 text-xs text-zinc-600">
                    <Building2 className="h-3 w-3" />
                    {lead.company || '—'}
                  </div>
                </td>
                <td className="px-6 py-4 font-mono text-xs font-medium text-zinc-900">
                  ${lead.value.toLocaleString()}
                </td>
                <td className="px-6 py-4">
                  <div className="h-6 w-6 rounded-full bg-zinc-200" title="Owner" />
                </td>
                <td className="px-6 py-4 text-right">
                  <button className="rounded p-1 text-zinc-400 opacity-0 transition-opacity group-hover:opacity-100 hover:text-zinc-900">
                    <MoreHorizontal className="h-4 w-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filteredLeads.length === 0 && (
          <div className="py-20 text-center">
            <p className="text-sm text-zinc-400">No leads found matching your search.</p>
          </div>
        )}
      </div>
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
