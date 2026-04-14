import React, { useState, useEffect, useCallback, useRef } from 'react';
import { 
  auth, 
  googleProvider, 
  signInWithPopup, 
  signOut, 
  onAuthStateChanged, 
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  updateProfile,
  db, 
  doc, 
  setDoc, 
  getDoc, 
  getDocs,
  collection, 
  query, 
  where, 
  onSnapshot, 
  addDoc, 
  deleteDoc, 
  serverTimestamp,
  Timestamp
} from './firebase';
import { User } from 'firebase/auth';
import { Show, WatchlistItem, WatchHistoryItem } from './types';
import { fetchShows, searchShows } from './services/api';
import { useInView } from 'react-intersection-observer';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Search, 
  Home, 
  Tv, 
  Film, 
  Gamepad2, 
  User as UserIcon, 
  LogOut, 
  Plus, 
  Check, 
  Play, 
  Info, 
  X, 
  Wifi, 
  WifiOff,
  History,
  Bookmark
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';

// --- Components ---

const Navbar = ({ 
  user, 
  activeTab, 
  setActiveTab, 
  onSignOut, 
  onSearch 
}: { 
  user: User | null, 
  activeTab: string, 
  setActiveTab: (tab: string) => void, 
  onSignOut: () => void,
  onSearch: (q: string) => void
}) => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 50);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
    onSearch(e.target.value);
  };

  return (
    <nav className={cn(
      "fixed top-0 w-full z-50 transition-all duration-300 px-4 md:px-12 py-4 flex items-center justify-between",
      isScrolled ? "bg-black/90 backdrop-blur-md" : "bg-gradient-to-b from-black/70 to-transparent"
    )}>
      <div className="flex items-center gap-8">
        <h1 className="text-red-600 text-2xl md:text-3xl font-bold tracking-tighter cursor-pointer" onClick={() => setActiveTab('home')}>
          BINAIRE
        </h1>
        <div className="hidden md:flex items-center gap-6 text-sm font-medium text-gray-300">
          {[
            { id: 'home', label: 'Home', icon: Home },
            { id: 'tv', label: 'TV Shows', icon: Tv },
            { id: 'movies', label: 'Movies', icon: Film },
            { id: 'games', label: 'Video Games', icon: Gamepad2 },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={cn(
                "hover:text-white transition-colors flex items-center gap-2",
                activeTab === item.id && "text-white font-bold"
              )}
            >
              <item.icon size={18} />
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-center gap-4">
        <div className="relative group hidden sm:block">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-white transition-colors" size={18} />
          <Input 
            placeholder="Search titles, years..." 
            className="bg-black/40 border-gray-700 pl-10 w-[200px] md:w-[300px] focus:w-[350px] transition-all duration-300 text-white"
            value={searchQuery}
            onChange={handleSearchChange}
          />
        </div>
        
        {user ? (
          <div className="flex items-center gap-4">
            <button onClick={() => setActiveTab('profile')} className="hover:opacity-80 transition-opacity">
              <Avatar className="h-8 w-8 border border-gray-700">
                <AvatarImage src={user.photoURL || ''} />
                <AvatarFallback className="bg-red-600 text-white text-xs">
                  {user.displayName?.charAt(0) || user.email?.charAt(0)}
                </AvatarFallback>
              </Avatar>
            </button>
            <Button variant="ghost" size="icon" onClick={onSignOut} className="text-gray-400 hover:text-white">
              <LogOut size={20} />
            </Button>
          </div>
        ) : (
          <Button onClick={() => setActiveTab('login')} className="bg-red-600 hover:bg-red-700 text-white">
            Sign In
          </Button>
        )}
      </div>
    </nav>
  );
};

const MovieCard = ({ 
  show, 
  onClick, 
  priority = false 
}: { 
  show: Show, 
  onClick: (show: Show) => void,
  priority?: boolean,
  key?: React.Key
}) => {
  const { ref, inView } = useInView({
    triggerOnce: true,
    rootMargin: '200px 0px',
  });

  return (
    <motion.div
      ref={ref}
      layout
      initial={{ opacity: 0, scale: 0.9 }}
      animate={inView ? { opacity: 1, scale: 1 } : {}}
      whileHover={{ scale: 1.05, zIndex: 10 }}
      transition={{ duration: 0.3 }}
      className="relative aspect-[2/3] rounded-md overflow-hidden cursor-pointer group bg-gray-900"
      onClick={() => onClick(show)}
    >
      {inView && show.image?.medium && (
        <img 
          src={show.image.medium} 
          alt={show.name}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
          referrerPolicy="no-referrer"
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-4">
        <h3 className="text-white font-bold text-sm line-clamp-1">{show.name}</h3>
        <div className="flex items-center gap-2 mt-1">
          <Badge variant="secondary" className="bg-red-600/80 text-[10px] px-1 py-0 h-4">
            {show.rating.average || 'N/A'}
          </Badge>
          <span className="text-gray-300 text-[10px]">{show.premiered?.split('-')[0]}</span>
        </div>
      </div>
    </motion.div>
  );
};

const Hero = ({ show, onPlay }: { show: Show | null, onPlay: (show: Show) => void }) => {
  if (!show) return <div className="h-[80vh] bg-black animate-pulse" />;

  return (
    <div className="relative h-[80vh] w-full overflow-hidden">
      <div className="absolute inset-0">
        <img 
          src={show.image?.original || show.image?.medium} 
          alt={show.name}
          className="w-full h-full object-cover"
          referrerPolicy="no-referrer"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-black via-black/40 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent" />
      </div>
      
      <div className="absolute bottom-[20%] left-4 md:left-12 max-w-2xl space-y-6 z-20">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <Badge className="bg-red-600 text-white mb-4">Today's Top Show</Badge>
          <h1 className="text-4xl md:text-6xl font-black text-white drop-shadow-lg uppercase tracking-tighter">
            {show.name}
          </h1>
          <div className="flex items-center gap-4 mt-4 text-gray-300 font-medium">
            <span className="text-green-500 font-bold">{Math.round((show.rating.average || 7) * 10)}% Match</span>
            <span>{show.premiered?.split('-')[0]}</span>
            <Badge variant="outline" className="text-gray-300 border-gray-600">HD</Badge>
            <span>{show.genres.join(', ')}</span>
          </div>
          <p className="text-gray-200 text-lg mt-4 line-clamp-3 drop-shadow-md" dangerouslySetInnerHTML={{ __html: show.summary || '' }} />
          
          <div className="flex items-center gap-4 mt-8">
            <Button onClick={() => onPlay(show)} className="bg-white text-black hover:bg-gray-200 px-8 py-6 text-lg font-bold gap-2">
              <Play fill="currentColor" size={24} /> Play
            </Button>
            <Button onClick={() => onPlay(show)} variant="secondary" className="bg-gray-500/50 text-white hover:bg-gray-500/70 px-8 py-6 text-lg font-bold gap-2 backdrop-blur-md">
              <Info size={24} /> More Info
            </Button>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

const PreviewModal = ({ 
  show, 
  isOpen, 
  onClose,
  onAddToWatchlist,
  onAddToHistory,
  isInWatchlist
}: { 
  show: Show | null, 
  isOpen: boolean, 
  onClose: () => void,
  onAddToWatchlist: (show: Show) => void,
  onAddToHistory: (show: Show) => void,
  isInWatchlist: boolean
}) => {
  if (!show) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl p-0 overflow-hidden bg-[#181818] border-none text-white">
        <div className="relative aspect-video w-full">
          <img 
            src={show.image?.original || show.image?.medium} 
            alt={show.name}
            className="w-full h-full object-cover"
            referrerPolicy="no-referrer"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#181818] via-transparent to-transparent" />
          <Button 
            variant="ghost" 
            size="icon" 
            onClick={onClose}
            className="absolute top-4 right-4 bg-black/50 hover:bg-black/70 rounded-full text-white"
          >
            <X size={24} />
          </Button>
          
          <div className="absolute bottom-8 left-8 space-y-4">
            <h2 className="text-4xl font-bold">{show.name}</h2>
            <div className="flex items-center gap-4">
              <Button onClick={() => onAddToHistory(show)} className="bg-white text-black hover:bg-gray-200 px-8 font-bold gap-2">
                <Play fill="currentColor" size={20} /> Play
              </Button>
              <Button 
                onClick={() => onAddToWatchlist(show)}
                variant="outline" 
                size="icon" 
                className={cn(
                  "rounded-full border-gray-500 hover:border-white hover:bg-white/10",
                  isInWatchlist && "bg-white text-black hover:bg-gray-200 border-white"
                )}
              >
                {isInWatchlist ? <Check size={20} /> : <Plus size={20} />}
              </Button>
            </div>
          </div>
        </div>
        
        <div className="p-8 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="md:col-span-2 space-y-4">
            <div className="flex items-center gap-4 text-sm font-medium">
              <span className="text-green-500 font-bold">{Math.round((show.rating.average || 7) * 10)}% Match</span>
              <span className="text-gray-400">{show.premiered?.split('-')[0]}</span>
              <Badge variant="outline" className="text-gray-400 border-gray-600">HD</Badge>
              <span className="text-gray-400">{show.runtime || show.averageRuntime}m</span>
            </div>
            <p className="text-gray-200 text-lg leading-relaxed" dangerouslySetInnerHTML={{ __html: show.summary || '' }} />
          </div>
          
          <div className="space-y-4 text-sm">
            <div>
              <span className="text-gray-500">Genres: </span>
              <span className="text-gray-300">{show.genres.join(', ')}</span>
            </div>
            <div>
              <span className="text-gray-500">Language: </span>
              <span className="text-gray-300">{show.language}</span>
            </div>
            <div>
              <span className="text-gray-500">Status: </span>
              <span className="text-gray-300">{show.status}</span>
            </div>
            {show.network && (
              <div>
                <span className="text-gray-500">Network: </span>
                <span className="text-gray-300">{show.network.name}</span>
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

// --- Main App ---

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [activeTab, setActiveTab] = useState('home');
  const [shows, setShows] = useState<Show[]>([]);
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [selectedShow, setSelectedShow] = useState<Show | null>(null);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Show[]>([]);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [authError, setAuthError] = useState<string | null>(null);
  const [showOnlineToast, setShowOnlineToast] = useState(false);
  const [syncing, setSyncing] = useState(false);
  
  const [isSignUpMode, setIsSignUpMode] = useState(false);
  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [editName, setEditName] = useState('');
  const [editPhoto, setEditPhoto] = useState('');
  
  const [watchlist, setWatchlist] = useState<WatchlistItem[]>(() => {
    const cached = localStorage.getItem('binaire_watchlist_cache');
    return cached ? JSON.parse(cached) : [];
  });
  const [watchHistory, setWatchHistory] = useState<WatchHistoryItem[]>([]);

  const searchTimeout = useRef<NodeJS.Timeout | null>(null);

  // Intersection observer for infinite scroll
  const { ref: loadMoreRef, inView } = useInView({
    threshold: 0,
  });

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      if (u) {
        // Sync watchlist and history
        const wlQuery = query(collection(db, `users/${u.uid}/watchlist`));
        onSnapshot(wlQuery, (snapshot) => {
          const items = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as unknown as WatchlistItem));
          setWatchlist(items);
          localStorage.setItem('binaire_watchlist_cache', JSON.stringify(items));
        });

        const whQuery = query(collection(db, `users/${u.uid}/watchHistory`));
        onSnapshot(whQuery, (snapshot) => {
          setWatchHistory(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as unknown as WatchHistoryItem)));
        });
      }
    });

    const handleOnline = () => {
      setIsOnline(true);
      setShowOnlineToast(true);
      setTimeout(() => setShowOnlineToast(false), 5000);
      // Refresh data when back online
      loadShows(0);
      // Process offline queue
      processSyncQueue();
    };
    const handleOffline = () => {
      setIsOnline(false);
      setShowOnlineToast(false);
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      unsubscribe();
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const loadShows = useCallback(async (p: number) => {
    if (loading || !hasMore) return;
    setLoading(true);
    try {
      const newShows = await fetchShows(p);
      if (newShows.length === 0) {
        setHasMore(false);
      } else {
        setShows(prev => {
          const existingIds = new Set(prev.map(s => s.id));
          const uniqueNewShows = newShows.filter(s => !existingIds.has(s.id));
          return [...prev, ...uniqueNewShows];
        });
        setPage(p + 1);
      }
    } catch (error) {
      console.error('Error loading shows:', error);
    } finally {
      setLoading(false);
    }
  }, [loading, hasMore]);

  useEffect(() => {
    loadShows(0);
  }, []);

  useEffect(() => {
    if (inView && !loading && !searchQuery) {
      loadShows(page);
    }
  }, [inView, loading, page, searchQuery, loadShows]);

  const handleSearch = (q: string) => {
    setSearchQuery(q);
    if (searchTimeout.current) clearTimeout(searchTimeout.current);
    
    if (!q.trim()) {
      setSearchResults([]);
      return;
    }

    searchTimeout.current = setTimeout(async () => {
      let results = await searchShows(q);
      
      // If no results from name search, try filtering current shows by ID or Year
      if (results.length === 0) {
        const isYear = /^\d{4}$/.test(q);
        const isId = /^\d+$/.test(q);
        
        results = shows.filter(s => {
          if (isId && s.id.toString() === q) return true;
          if (isYear && s.premiered?.startsWith(q)) return true;
          return false;
        });
      }
      
      setSearchResults(results);
    }, 500); // Debounce
  };

  const handleSignIn = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    try {
      setAuthError(null);
      if (email && password) {
        await signInWithEmailAndPassword(auth, email, password);
      } else {
        await signInWithPopup(auth, googleProvider);
      }
      setActiveTab('home');
    } catch (error: any) {
      console.error('Sign in error:', error);
      if (error.code === 'auth/popup-closed-by-user') {
        setAuthError('Sign-in was cancelled. Please try again.');
      } else if (error.code === 'auth/blocked-at-runtime') {
        setAuthError('Sign-in popup was blocked by your browser.');
      } else if (error.code === 'auth/invalid-credential') {
        setAuthError('Invalid email or password.');
      } else if (error.code === 'auth/user-not-found') {
        setAuthError('No user found with this email.');
      } else if (error.code === 'auth/wrong-password') {
        setAuthError('Incorrect password.');
      } else {
        setAuthError('An error occurred during sign-in. Please try again.');
      }
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password || !displayName) {
      setAuthError('Please fill in all fields.');
      return;
    }
    try {
      setAuthError(null);
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      await updateProfile(userCredential.user, { displayName });
      
      // Create user document in Firestore
      await setDoc(doc(db, 'users', userCredential.user.uid), {
        uid: userCredential.user.uid,
        email: userCredential.user.email,
        displayName: displayName,
        photoURL: null
      });

      setActiveTab('home');
    } catch (error: any) {
      console.error('Sign up error:', error);
      if (error.code === 'auth/email-already-in-use') {
        setAuthError('This email is already in use.');
      } else if (error.code === 'auth/weak-password') {
        setAuthError('Password should be at least 6 characters.');
      } else {
        setAuthError('An error occurred during sign-up. Please try again.');
      }
    }
  };

  const handleGuestSignIn = () => {
    setActiveTab('home');
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setActiveTab('login');
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !editName) return;

    try {
      setAuthError(null);
      await updateProfile(user, { 
        displayName: editName,
        photoURL: editPhoto || null
      });
      
      // Update Firestore
      await setDoc(doc(db, 'users', user.uid), {
        displayName: editName,
        photoURL: editPhoto || null
      }, { merge: true });

      setIsEditProfileOpen(false);
      setShowOnlineToast(true); // Reuse toast for success
    } catch (error: any) {
      console.error('Update profile error:', error);
      setAuthError('Failed to update profile. Please try again.');
    }
  };

  const handleShowClick = (show: Show) => {
    setSelectedShow(show);
    setIsPreviewOpen(true);
  };

  const processSyncQueue = useCallback(async () => {
    if (!auth.currentUser || syncing) return;
    
    const queueJson = localStorage.getItem('binaire_sync_queue');
    if (!queueJson) return;
    
    const queue: { type: 'ADD' | 'REMOVE', show: Show, timestamp: number }[] = JSON.parse(queueJson);
    if (queue.length === 0) return;

    setSyncing(true);
    console.log(`Processing ${queue.length} offline actions...`);

    try {
      const u = auth.currentUser;
      for (const action of queue) {
        // Fetch current state to avoid duplicate adds or deleting non-existent items
        const wlQuery = query(
          collection(db, `users/${u.uid}/watchlist`), 
          where('movieId', '==', action.show.id.toString())
        );
        
        const querySnapshot = await getDocs(wlQuery);
        const existingDoc = querySnapshot.docs[0];

        if (action.type === 'ADD' && !existingDoc) {
          await addDoc(collection(db, `users/${u.uid}/watchlist`), {
            userId: u.uid,
            movieId: action.show.id.toString(),
            timestamp: serverTimestamp(),
            movieData: action.show
          });
        } else if (action.type === 'REMOVE' && existingDoc) {
          await deleteDoc(doc(db, `users/${u.uid}/watchlist`, existingDoc.id));
        }
      }
      
      // Clear queue after successful processing
      localStorage.removeItem('binaire_sync_queue');
      console.log('Offline sync completed successfully.');
    } catch (error) {
      console.error('Error processing sync queue:', error);
    } finally {
      setSyncing(false);
    }
  }, [syncing]);

  useEffect(() => {
    if (isOnline && user) {
      processSyncQueue();
    }
  }, [isOnline, user, processSyncQueue]);

  const handleAddToWatchlist = async (show: Show) => {
    if (!user) {
      setActiveTab('login');
      return;
    }

    const existing = watchlist.find(item => item.movieId === show.id.toString());
    
    // Optimistic UI update
    let newWatchlist = [...watchlist];
    const actionType: 'ADD' | 'REMOVE' = existing ? 'REMOVE' : 'ADD';

    if (existing) {
      newWatchlist = newWatchlist.filter(item => item.id !== existing.id);
    } else {
      const tempItem: WatchlistItem = {
        id: `temp-${Date.now()}`,
        userId: user.uid,
        movieId: show.id.toString(),
        timestamp: new Date().toISOString(),
        movieData: show
      };
      newWatchlist.push(tempItem);
    }
    setWatchlist(newWatchlist);
    localStorage.setItem('binaire_watchlist_cache', JSON.stringify(newWatchlist));

    if (isOnline) {
      try {
        if (existing) {
          await deleteDoc(doc(db, `users/${user.uid}/watchlist`, existing.id));
        } else {
          await addDoc(collection(db, `users/${user.uid}/watchlist`), {
            userId: user.uid,
            movieId: show.id.toString(),
            timestamp: serverTimestamp(),
            movieData: show
          });
        }
      } catch (error) {
        console.error('Error updating watchlist online, falling back to queue:', error);
        addToSyncQueue(actionType, show);
      }
    } else {
      addToSyncQueue(actionType, show);
    }
  };

  const addToSyncQueue = (type: 'ADD' | 'REMOVE', show: Show) => {
    const queueJson = localStorage.getItem('binaire_sync_queue');
    const queue = queueJson ? JSON.parse(queueJson) : [];
    
    // Optimization: If we add and then remove the same item offline, they cancel out
    const lastActionIndex = queue.findLastIndex((a: any) => a.show.id === show.id);
    if (lastActionIndex !== -1 && queue[lastActionIndex].type !== type) {
      queue.splice(lastActionIndex, 1);
    } else {
      queue.push({ type, show, timestamp: Date.now() });
    }
    
    localStorage.setItem('binaire_sync_queue', JSON.stringify(queue));
    console.log('Action queued for offline sync:', type, show.name);
  };

  const handleAddToHistory = async (show: Show) => {
    if (!user) {
      setActiveTab('login');
      return;
    }

    await addDoc(collection(db, `users/${user.uid}/watchHistory`), {
      userId: user.uid,
      movieId: show.id.toString(),
      timestamp: serverTimestamp(),
      movieData: show
    });
  };

  const filteredShows = searchQuery ? searchResults : shows;
  const topShow = shows[0] || null;

  if (activeTab === 'login' && !user) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center p-4">
        <div className="absolute inset-0 overflow-hidden">
          <img 
            src="https://picsum.photos/seed/movie/1920/1080?blur=10" 
            className="w-full h-full object-cover opacity-30"
            referrerPolicy="no-referrer"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black via-black/60 to-black/40" />
        </div>
        
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative z-10 w-full max-w-md bg-black/80 backdrop-blur-xl p-10 rounded-lg border border-gray-800 shadow-2xl"
        >
          <h1 className="text-red-600 text-5xl font-black mb-8 text-center tracking-tighter">BINAIRE</h1>
          <h2 className="text-white text-3xl font-bold mb-8">{isSignUpMode ? 'Sign Up' : 'Sign In'}</h2>
          
          {authError && (
            <motion.div 
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              className="bg-red-600/20 border border-red-600 text-red-500 p-3 rounded-md mb-6 text-sm font-medium"
            >
              {authError}
            </motion.div>
          )}

          <form onSubmit={isSignUpMode ? handleSignUp : handleSignIn} className="space-y-4">
            {isSignUpMode && (
              <Input 
                placeholder="Full Name" 
                className="bg-gray-900/50 border-gray-700 text-white h-12"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                required
              />
            )}
            <Input 
              type="email"
              placeholder="Email" 
              className="bg-gray-900/50 border-gray-700 text-white h-12"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <Input 
              type="password"
              placeholder="Password" 
              className="bg-gray-900/50 border-gray-700 text-white h-12"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <Button type="submit" className="w-full bg-red-600 hover:bg-red-700 text-white py-6 text-lg font-bold">
              {isSignUpMode ? 'Sign Up' : 'Sign In'}
            </Button>
          </form>

          <div className="mt-6 space-y-4">
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <Separator className="bg-gray-800" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-black/80 px-2 text-gray-500">Or continue with</span>
              </div>
            </div>

            <Button onClick={() => handleSignIn()} variant="outline" className="w-full border-gray-700 text-white hover:bg-white/10 py-6 text-lg font-bold gap-2">
              <svg className="h-5 w-5" viewBox="0 0 24 24">
                <path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                <path fill="currentColor" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="currentColor" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" />
                <path fill="currentColor" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
              </svg>
              Google
            </Button>
            
            <Button onClick={handleGuestSignIn} variant="ghost" className="w-full text-gray-400 hover:text-white">
              Continue as Guest
            </Button>
          </div>

          <p className="text-gray-500 mt-8 text-sm text-center">
            {isSignUpMode ? 'Already have an account?' : 'New to Binaire?'} {' '}
            <span 
              className="text-white cursor-pointer hover:underline font-bold"
              onClick={() => {
                setIsSignUpMode(!isSignUpMode);
                setAuthError(null);
              }}
            >
              {isSignUpMode ? 'Sign In now.' : 'Sign Up now.'}
            </span>
          </p>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#141414] text-white selection:bg-red-600 selection:text-white">
      <Navbar 
        user={user} 
        activeTab={activeTab} 
        setActiveTab={setActiveTab} 
        onSignOut={handleSignOut}
        onSearch={handleSearch}
      />

      {/* Connection Status Indicators */}
      <AnimatePresence>
        {!isOnline && (
          <motion.div 
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="fixed top-0 left-0 w-full z-[100] bg-red-600 text-white py-1.5 px-4 flex items-center justify-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] shadow-lg"
          >
            <WifiOff size={14} />
            Offline Mode — Viewing Cached Content
          </motion.div>
        )}
        {showOnlineToast && (
          <motion.div 
            initial={{ x: 100, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 100, opacity: 0 }}
            className="fixed bottom-8 right-8 z-[100] bg-green-600 text-white px-6 py-4 rounded-xl flex items-center gap-3 shadow-[0_20px_50px_rgba(0,0,0,0.3)] font-bold border border-white/20 backdrop-blur-md"
          >
            <div className="bg-white/20 p-2 rounded-full">
              <Wifi size={20} />
            </div>
            <div className="flex flex-col">
              <span className="text-sm">Back Online</span>
              <span className="text-[10px] opacity-80 font-medium">Content has been updated</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <main className="pb-20">
        {activeTab === 'home' && !searchQuery && (
          <>
            <Hero show={topShow} onPlay={handleShowClick} />
            <div className="px-4 md:px-12 -mt-20 relative z-10">
              <h2 className="text-2xl font-bold mb-6">Popular on Binaire</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8 gap-4">
                {shows.map((show) => (
                  <MovieCard key={show.id} show={show} onClick={handleShowClick} />
                ))}
              </div>
              <div ref={loadMoreRef} className="h-20 flex items-center justify-center mt-8">
                {loading && <div className="w-8 h-8 border-4 border-red-600 border-t-transparent rounded-full animate-spin" />}
              </div>
            </div>
          </>
        )}

        {searchQuery && (
          <div className="pt-32 px-4 md:px-12">
            <h2 className="text-2xl font-bold mb-8">Search Results for "{searchQuery}"</h2>
            {searchResults.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8 gap-4">
                {searchResults.map((show) => (
                  <MovieCard key={show.id} show={show} onClick={handleShowClick} />
                ))}
              </div>
            ) : (
              <div className="text-center py-20 text-gray-500">
                <Search size={48} className="mx-auto mb-4 opacity-20" />
                <p>No results found for your search.</p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'profile' && user && (
          <div className="pt-32 px-4 md:px-12 max-w-6xl mx-auto">
            <div className="flex flex-col md:flex-row items-center gap-8 mb-12">
              <Avatar className="h-32 w-32 border-4 border-gray-800">
                <AvatarImage src={user.photoURL || ''} />
                <AvatarFallback className="bg-red-600 text-4xl">{user.displayName?.charAt(0)}</AvatarFallback>
              </Avatar>
              <div className="text-center md:text-left">
                <h1 className="text-4xl font-bold">{user.displayName || 'Guest User'}</h1>
                <p className="text-gray-400 mt-2">{user.email}</p>
                <div className="flex gap-4 mt-6 justify-center md:justify-start">
                  <Button 
                    variant="outline" 
                    className="border-gray-700 hover:bg-white/10"
                    onClick={() => {
                      setEditName(user.displayName || '');
                      setEditPhoto(user.photoURL || '');
                      setIsEditProfileOpen(true);
                    }}
                  >
                    Edit Profile
                  </Button>
                  <Button variant="destructive" onClick={handleSignOut}>Sign Out</Button>
                </div>
              </div>
            </div>

            <Dialog open={isEditProfileOpen} onOpenChange={setIsEditProfileOpen}>
              <DialogContent className="bg-[#181818] border-gray-800 text-white">
                <DialogHeader>
                  <DialogTitle>Edit Profile</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleUpdateProfile} className="space-y-4 pt-4">
                  <div className="space-y-2">
                    <label className="text-sm text-gray-400">Display Name</label>
                    <Input 
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="bg-gray-900 border-gray-700"
                      placeholder="Your Name"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm text-gray-400">Profile Picture URL</label>
                    <Input 
                      value={editPhoto}
                      onChange={(e) => setEditPhoto(e.target.value)}
                      className="bg-gray-900 border-gray-700"
                      placeholder="https://..."
                    />
                  </div>
                  <div className="flex justify-end gap-3 pt-4">
                    <Button type="button" variant="ghost" onClick={() => setIsEditProfileOpen(false)}>
                      Cancel
                    </Button>
                    <Button type="submit" className="bg-red-600 hover:bg-red-700">
                      Save Changes
                    </Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>

            <Tabs defaultValue="watchlist" className="w-full">
              <TabsList className="bg-transparent border-b border-gray-800 w-full justify-start rounded-none h-auto p-0 gap-8 mb-8">
                <TabsTrigger value="watchlist" className="bg-transparent border-b-2 border-transparent data-[state=active]:border-red-600 data-[state=active]:bg-transparent rounded-none px-0 py-4 text-lg font-bold gap-2">
                  <Bookmark size={20} /> My Watchlist
                </TabsTrigger>
                <TabsTrigger value="history" className="bg-transparent border-b-2 border-transparent data-[state=active]:border-red-600 data-[state=active]:bg-transparent rounded-none px-0 py-4 text-lg font-bold gap-2">
                  <History size={20} /> Watch History
                </TabsTrigger>
              </TabsList>
              
              <TabsContent value="watchlist">
                {watchlist.length > 0 ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
                    {watchlist.map((item) => (
                      <MovieCard key={item.id} show={item.movieData} onClick={handleShowClick} />
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-20 text-gray-500 bg-gray-900/30 rounded-xl border border-dashed border-gray-800">
                    <Bookmark size={48} className="mx-auto mb-4 opacity-20" />
                    <p>Your watchlist is empty.</p>
                  </div>
                )}
              </TabsContent>
              
              <TabsContent value="history">
                {watchHistory.length > 0 ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
                    {watchHistory.map((item) => (
                      <MovieCard key={item.id} show={item.movieData} onClick={handleShowClick} />
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-20 text-gray-500 bg-gray-900/30 rounded-xl border border-dashed border-gray-800">
                    <History size={48} className="mx-auto mb-4 opacity-20" />
                    <p>You haven't watched anything yet.</p>
                  </div>
                )}
              </TabsContent>
            </Tabs>
          </div>
        )}

        {(activeTab === 'tv' || activeTab === 'movies' || activeTab === 'games') && (
          <div className="pt-32 px-4 md:px-12">
            <h2 className="text-3xl font-bold mb-8 capitalize">{activeTab === 'tv' ? 'TV Shows' : activeTab === 'movies' ? 'Movies' : 'Video Games'}</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8 gap-4">
              {activeTab === 'games' ? (
                // Mock games since TVMaze doesn't have them
                Array.from({ length: 12 }).map((_, i) => (
                  <div key={i} className="aspect-[2/3] bg-gray-900 rounded-md flex flex-col items-center justify-center p-4 text-center border border-gray-800">
                    <Gamepad2 size={48} className="text-gray-700 mb-4" />
                    <h3 className="text-sm font-bold text-gray-400">Game Title {i + 1}</h3>
                    <Badge variant="outline" className="mt-2 text-[10px] border-gray-700 text-gray-500">Coming Soon</Badge>
                  </div>
                ))
              ) : (
                shows
                  .filter(s => {
                    if (activeTab === 'tv') return s.type === 'Scripted' || s.type === 'Reality';
                    if (activeTab === 'movies') return s.type === 'Movie' || s.genres.includes('Action');
                    return true;
                  })
                  .map((show) => (
                    <MovieCard key={show.id} show={show} onClick={handleShowClick} />
                  ))
              )}
            </div>
          </div>
        )}
      </main>

      <PreviewModal 
        show={selectedShow} 
        isOpen={isPreviewOpen} 
        onClose={() => setIsPreviewOpen(false)}
        onAddToWatchlist={handleAddToWatchlist}
        onAddToHistory={handleAddToHistory}
        isInWatchlist={watchlist.some(item => item.movieId === selectedShow?.id.toString())}
      />
      
      {/* Footer */}
      <footer className="bg-[#141414] border-t border-gray-800 py-12 px-4 md:px-12">
        <div className="max-w-6xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-8 text-sm text-gray-500">
          <div className="space-y-4">
            <p className="hover:underline cursor-pointer">Audio Description</p>
            <p className="hover:underline cursor-pointer">Investor Relations</p>
            <p className="hover:underline cursor-pointer">Legal Notices</p>
          </div>
          <div className="space-y-4">
            <p className="hover:underline cursor-pointer">Help Center</p>
            <p className="hover:underline cursor-pointer">Jobs</p>
            <p className="hover:underline cursor-pointer">Cookie Preferences</p>
          </div>
          <div className="space-y-4">
            <p className="hover:underline cursor-pointer">Gift Cards</p>
            <p className="hover:underline cursor-pointer">Terms of Use</p>
            <p className="hover:underline cursor-pointer">Corporate Information</p>
          </div>
          <div className="space-y-4">
            <p className="hover:underline cursor-pointer">Media Center</p>
            <p className="hover:underline cursor-pointer">Privacy</p>
            <p className="hover:underline cursor-pointer">Contact Us</p>
          </div>
        </div>
        <div className="mt-12 text-center text-gray-600 text-xs">
          © 2026 Binaire Private Limited. All rights reserved.
        </div>
      </footer>
    </div>
  );
}
