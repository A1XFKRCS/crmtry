import { useState, useEffect } from 'react';
import { auth, db } from './lib/firebase';
import { 
  onAuthStateChanged, 
  signInWithPopup, 
  GoogleAuthProvider,
  signOut,
  User
} from 'firebase/auth';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { Users, LogIn, LayoutDashboard, Settings, LogOut, Search, Plus, ChevronRight } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// Components
import Dashboard from './components/Dashboard';
import LeadList from './components/LeadList';
import LeadDetail from './components/LeadDetail';
import AddLeadModal from './components/AddLeadModal';

type View = 'dashboard' | 'leads' | 'lead-detail' | 'settings';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<View>('dashboard');
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        // Ensure user profile exists
        const userRef = doc(db, 'users', user.uid);
        try {
          const userDoc = await getDoc(userRef);
          if (!userDoc.exists()) {
            await setDoc(userRef, {
              displayName: user.displayName,
              email: user.email,
              photoURL: user.photoURL,
              role: 'User',
              createdAt: serverTimestamp()
            });
          }
        } catch (error) {
          console.error("Error checking user profile:", error);
        }
        setUser(user);
      } else {
        setUser(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleLogin = async () => {
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
    } catch (error) {
      console.error("Login failed:", error);
    }
  };

  const handleLogout = () => signOut(auth);

  const navigateToLead = (id: string) => {
    setSelectedLeadId(id);
    setView('lead-detail');
  };

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-[#f5f5f5]">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-zinc-300 border-t-zinc-900" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f5f5f5] p-4">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md overflow-hidden rounded-3xl bg-white p-8 shadow-sm"
        >
          <div className="mb-8 text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-zinc-900 text-white">
              <Users className="h-8 w-8" />
            </div>
            <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">LeadConnect CRM</h1>
            <p className="mt-2 text-sm text-zinc-500">Manage your leads with precision and ease.</p>
          </div>
          
          <button
            onClick={handleLogin}
            className="flex w-full items-center justify-center gap-3 rounded-xl bg-zinc-900 px-4 py-3 text-sm font-medium text-white transition-opacity hover:opacity-90 active:scale-[0.98]"
          >
            <LogIn className="h-4 w-4" />
            Continue with Google
          </button>
          
          <p className="mt-6 text-center text-xs text-zinc-400">
            By signing in, you agree to our Terms of Service and Privacy Policy.
          </p>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-[#f5f5f5] font-sans selection:bg-zinc-900 selection:text-white">
      {/* Sidebar */}
      <aside className="fixed inset-y-0 left-0 w-64 border-r border-zinc-200 bg-white px-4 py-6">
        <div className="mb-10 flex items-center gap-3 px-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-900 text-white">
            <Users className="h-5 w-5" />
          </div>
          <span className="font-semibold tracking-tight text-zinc-900">LeadConnect</span>
        </div>

        <nav className="space-y-1">
          <NavItem 
            active={view === 'dashboard'} 
            onClick={() => setView('dashboard')} 
            icon={<LayoutDashboard className="h-4 w-4" />} 
            label="Dashboard" 
          />
          <NavItem 
            active={view === 'leads'} 
            onClick={() => setView('leads')} 
            icon={<Users className="h-4 w-4" />} 
            label="All Leads" 
          />
          <NavItem 
            active={view === 'settings'} 
            onClick={() => setView('settings')} 
            icon={<Settings className="h-4 w-4" />} 
            label="Settings" 
          />
        </nav>

        <div className="absolute bottom-6 left-4 right-4">
          <div className="mb-4 flex items-center gap-3 px-2">
            <img 
              src={user.photoURL || `https://ui-avatars.com/api/?name=${user.displayName}`} 
              className="h-8 w-8 rounded-full shadow-sm"
              alt={user.displayName || 'User'}
            />
            <div className="flex-1 overflow-hidden">
              <p className="truncate text-xs font-medium text-zinc-900">{user.displayName}</p>
              <p className="truncate text-[10px] text-zinc-500">{user.email}</p>
            </div>
            <button 
              onClick={handleLogout}
              className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-900"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="ml-64 flex-1 overflow-auto p-8">
        <div className="mx-auto max-w-5xl">
          <header className="mb-8 flex items-center justify-between gap-4">
            <div className="relative w-full max-w-md">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
              <input 
                type="text" 
                placeholder="Search leads, companies..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full rounded-xl border border-zinc-200 bg-white py-2 pl-10 pr-4 text-sm outline-none transition-all focus:border-zinc-900 focus:ring-1 focus:ring-zinc-900"
              />
            </div>
            <button 
              onClick={() => setIsAddModalOpen(true)}
              className="flex shrink-0 items-center gap-2 rounded-xl bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90 active:scale-[0.98]"
            >
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline">Add Lead</span>
            </button>
          </header>

          <AnimatePresence mode="wait">
            {view === 'dashboard' && (
              <motion.div
                key="dashboard"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
              >
                <Dashboard onLeadClick={navigateToLead} />
              </motion.div>
            )}

            {view === 'leads' && (
              <motion.div
                key="leads"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
              >
                <LeadList onLeadClick={navigateToLead} searchQuery={searchQuery} />
              </motion.div>
            )}

            {view === 'lead-detail' && selectedLeadId && (
              <motion.div
                key="lead-detail"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
              >
                <button 
                  onClick={() => setView('leads')}
                  className="mb-4 flex items-center gap-1 text-sm text-zinc-500 hover:text-zinc-900"
                >
                  <ChevronRight className="h-4 w-4 rotate-180" />
                  Back to Leads
                </button>
                <LeadDetail leadId={selectedLeadId} />
              </motion.div>
            )}
            
            {view === 'settings' && (
              <motion.div
                key="settings"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="rounded-3xl bg-white p-8 shadow-sm"
              >
                <h2 className="text-xl font-semibold text-zinc-900">Settings</h2>
                <p className="mt-2 text-zinc-500">Manage your profile and team settings.</p>
                <div className="mt-8 space-y-6">
                   <div className="border-t border-zinc-100 pt-6">
                      <h3 className="text-sm font-medium text-zinc-900">Notifications</h3>
                      <p className="text-xs text-zinc-500">Configure how you receive activity alerts.</p>
                   </div>
                   <div className="border-t border-zinc-100 pt-6">
                      <h3 className="text-sm font-medium text-zinc-900">Danger Zone</h3>
                      <button className="mt-2 rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-xs font-medium text-red-600 hover:bg-red-100">
                        Reset Application Data
                      </button>
                   </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>

      <AnimatePresence>
        {isAddModalOpen && (
          <AddLeadModal onClose={() => setIsAddModalOpen(false)} />
        )}
      </AnimatePresence>
    </div>
  );
}

function NavItem({ active, onClick, icon, label }: { active: boolean, onClick: () => void, icon: React.ReactNode, label: string }) {
  return (
    <button
      onClick={onClick}
      className={`flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
        active 
          ? 'bg-zinc-900 text-white' 
          : 'text-zinc-500 hover:bg-zinc-50 hover:text-zinc-900'
      }`}
    >
      {icon}
      {label}
    </button>
  );
}
