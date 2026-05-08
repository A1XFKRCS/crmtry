import { useState, useEffect } from 'react';
import { db, auth } from '../lib/firebase';
import { doc, collection, query, orderBy, onSnapshot, getDoc, addDoc, serverTimestamp } from 'firebase/firestore';
import { Lead, Activity, OperationType } from '../types';
import { handleFirestoreError } from '../lib/error-handler';
import { Building2, Mail, Phone, Calendar, MessageSquare, Send, Clock, User, UserCheck } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface LeadDetailProps {
  leadId: string;
}

export default function LeadDetail({ leadId }: LeadDetailProps) {
  const [lead, setLead] = useState<Lead | null>(null);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [note, setNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Fetch Lead
    const leadRef = doc(db, 'leads', leadId);
    const unsubscribeLead = onSnapshot(leadRef, (doc) => {
      if (doc.exists()) {
        setLead({ id: doc.id, ...doc.data() } as Lead);
      }
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, `leads/${leadId}`);
    });

    // Fetch Activities
    const activitiesRef = collection(db, 'leads', leadId, 'activities');
    const q = query(activitiesRef, orderBy('createdAt', 'desc'));
    const unsubscribeActivities = onSnapshot(q, (snapshot) => {
      const activitiesData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Activity));
      setActivities(activitiesData);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, `leads/${leadId}/activities`);
    });

    return () => {
      unsubscribeLead();
      unsubscribeActivities();
    };
  }, [leadId]);

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!note.trim() || !auth.currentUser) return;

    setIsSubmitting(true);
    try {
      const activitiesRef = collection(db, 'leads', leadId, 'activities');
      await addDoc(activitiesRef, {
        type: 'Note',
        content: note,
        userId: auth.currentUser.uid,
        createdAt: serverTimestamp()
      });
      setNote('');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `leads/${leadId}/activities`);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) return <div className="py-20 text-center text-zinc-400">Loading details...</div>;
  if (!lead) return <div className="py-20 text-center text-zinc-400">Lead not found.</div>;

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
      {/* Sidebar: Lead Info */}
      <div className="space-y-6">
        <div className="rounded-3xl bg-white p-6 shadow-sm border border-zinc-100">
          <div className="mb-6 flex flex-col items-center text-center">
            <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-zinc-900 text-2xl font-semibold text-white shadow-xl">
              {lead.firstName[0]}{lead.lastName[0]}
            </div>
            <h2 className="text-xl font-semibold text-zinc-900">{lead.firstName} {lead.lastName}</h2>
            <StatusBadge status={lead.status} />
          </div>

          <div className="space-y-4 pt-6 border-t border-zinc-50">
            <InfoItem icon={<Building2 className="h-4 w-4" />} label="Company" value={lead.company} />
            <InfoItem icon={<Mail className="h-4 w-4" />} label="Email" value={lead.email} />
            <InfoItem icon={<Phone className="h-4 w-4" />} label="Phone" value={lead.phone} />
            <InfoItem icon={<Calendar className="h-4 w-4" />} label="Created" value={lead.createdAt?.toDate().toLocaleDateString()} />
          </div>

          <div className="mt-8 pt-8 border-t border-zinc-50">
            <div className="flex items-end justify-between">
              <p className="text-xs font-medium text-zinc-500 uppercase tracking-widest">Deal Value</p>
              <p className="text-2xl font-semibold text-zinc-900">${lead.value.toLocaleString()}</p>
            </div>
          </div>
        </div>

        <div className="rounded-3xl bg-zinc-900 p-6 text-white shadow-sm">
           <h4 className="text-sm font-medium opacity-60 uppercase tracking-widest mb-4">Actions</h4>
           <div className="grid grid-cols-2 gap-2">
              <ActionButton icon={<Phone />} label="Call" />
              <ActionButton icon={<Mail />} label="Email" />
              <ActionButton icon={<MessageSquare />} label="Chat" />
              <ActionButton icon={<UserCheck />} label="Won" highlight />
           </div>
        </div>
      </div>

      {/* Main: Timeline & Activities */}
      <div className="lg:col-span-2 space-y-6">
        {/* Add Note */}
        <div className="rounded-3xl bg-white p-6 shadow-sm border border-zinc-100">
          <h3 className="mb-4 font-semibold text-zinc-900">Add Note</h3>
          <form onSubmit={handleAddNote} className="relative">
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="What happened with this lead today?"
              className="w-full min-h-[120px] rounded-2xl border border-zinc-100 bg-zinc-50 p-4 text-sm outline-none transition-all focus:bg-white focus:ring-2 focus:ring-zinc-900/5"
            />
            <button
              disabled={isSubmitting || !note.trim()}
              className="absolute bottom-4 right-4 rounded-xl bg-zinc-900 px-4 py-2 text-xs font-semibold text-white shadow-lg shadow-zinc-900/20 transition-all hover:scale-105 active:scale-95 disabled:opacity-50 disabled:hover:scale-100"
            >
              {isSubmitting ? 'Saving...' : 'Save Note'}
            </button>
          </form>
        </div>

        {/* Timeline */}
        <div className="rounded-3xl bg-white p-6 shadow-sm border border-zinc-100">
          <h3 className="mb-8 font-semibold text-zinc-900">Activity Timeline</h3>
          <div className="relative space-y-8 before:absolute before:left-4 before:top-2 before:bottom-2 before:w-px before:bg-zinc-100">
            {activities.length === 0 ? (
              <div className="pl-12 text-zinc-400 text-sm italic">No activity recorded yet.</div>
            ) : (
              activities.map((activity) => (
                <div key={activity.id} className="relative pl-12">
                  <div className="absolute left-0 top-1 flex h-8 w-8 items-center justify-center rounded-full bg-white border border-zinc-100 text-zinc-400 shadow-sm z-10 transition-colors hover:text-zinc-900 hover:border-zinc-900">
                    <ActivityIcon type={activity.type} />
                  </div>
                  <div className="rounded-2xl bg-zinc-50/50 p-4 transition-colors hover:bg-zinc-50">
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-xs font-semibold text-zinc-900">{activity.type}</span>
                      <span className="text-[10px] text-zinc-400 font-mono">
                        {activity.createdAt?.toDate().toLocaleString(undefined, { 
                          month: 'short', 
                          day: 'numeric', 
                          hour: 'numeric', 
                          minute: '2-digit' 
                        })}
                      </span>
                    </div>
                    <p className="text-sm text-zinc-600 leading-relaxed whitespace-pre-wrap">{activity.content}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function InfoItem({ icon, label, value }: { icon: React.ReactNode, label: string, value?: string }) {
  return (
    <div className="flex items-center gap-3">
      <div className="text-zinc-400">{icon}</div>
      <div className="flex-1 overflow-hidden">
        <p className="text-[10px] text-zinc-400 font-medium uppercase tracking-wider">{label}</p>
        <p className="truncate text-sm font-medium text-zinc-900">{value || '—'}</p>
      </div>
    </div>
  );
}

function ActionButton({ icon, label, highlight }: { icon: React.ReactNode, label: string, highlight?: boolean }) {
  return (
    <button className={`flex flex-col items-center justify-center gap-2 rounded-xl p-3 transition-all active:scale-95 ${
      highlight ? 'bg-white text-zinc-900 shadow-lg' : 'bg-white/10 text-white hover:bg-white/20'
    }`}>
      <div className="h-5 w-5">{icon}</div>
      <span className="text-[10px] font-semibold tracking-wide uppercase">{label}</span>
    </button>
  );
}

function ActivityIcon({ type }: { type: string }) {
  switch (type) {
    case 'Note': return <MessageSquare className="h-3 w-3" />;
    case 'Call': return <Phone className="h-3 w-3" />;
    case 'Email': return <Mail className="h-3 w-3" />;
    case 'Meeting': return <Users className="h-3 w-3" />;
    default: return <Clock className="h-3 w-3" />;
  }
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
    <span className={`mt-2 rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-wider ${colors[status] || 'bg-zinc-100 text-zinc-600'}`}>
      {status}
    </span>
  );
}
