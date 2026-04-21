import React, { useState, useEffect, useCallback } from 'react';
import Header from './components/Header';
import Sidebar from './components/Sidebar';
import NoteEditor from './components/NoteEditor';
import { 
    getNotes as fetchNotesApi, 
    createNote as createNoteApi, 
    updateNoteApi, 
    deleteNoteApi,
    loginUser,
    registerUser
} from './utils/api';
import { setTokens, clearTokens, isAuthenticated as checkAuth } from './utils/auth';
import { LogIn, UserPlus, Loader2 } from 'lucide-react';

function App() {
  const [notes, setNotes] = useState([]);
  const [selectedNoteId, setSelectedNoteId] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(checkAuth());
  
  // Auth Form State
  const [isRegistering, setIsRegistering] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Organization States
  const [viewMode, setViewMode] = useState('active'); 
  const [selectedCategory, setSelectedCategory] = useState('All');
  
  // Toast state
  const [toast, setToast] = useState({ show: false, message: '', type: 'info' });

  // 1. Fetch Notes from Backend
  const loadNotes = useCallback(async () => {
    try {
        const data = await fetchNotesApi();
        setNotes(data);
    } catch (err) {
        if (err.message.includes("401")) {
            handleLogout();
            showToast("Session expired. Please login again.", "warning");
        } else {
            showToast("Error loading notes. Please try again.", "error");
        }
    }
  }, []);

  // 2. Initial Setup
  useEffect(() => {
    if (isAuthenticated) {
        loadNotes();
    }

    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'dark' || (!savedTheme && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
      setIsDarkMode(true);
      document.documentElement.classList.add('dark');
    }
  }, [isAuthenticated, loadNotes]);

  const toggleTheme = () => {
    setIsDarkMode((prev) => {
      const newMode = !prev;
      if (newMode) {
        document.documentElement.classList.add('dark');
        localStorage.setItem('theme', 'dark');
      } else {
        document.documentElement.classList.remove('dark');
        localStorage.setItem('theme', 'light');
      }
      return newMode;
    });
  };

  const showToast = (message, type = 'info') => {
    setToast({ show: true, message, type });
    setTimeout(() => {
      setToast({ show: false, message: '', type: 'info' });
    }, 3000);
  };

  // --- Auth Handlers ---

  const handleLogin = async (e) => {
    e.preventDefault();
    setAuthLoading(true);
    try {
        const data = await loginUser(username, password);
        setTokens(data.access, data.refresh);
        setIsAuthenticated(true);
        showToast("Logged in successfully!", "success");
    } catch (err) {
        showToast(err.message, "error");
    } finally {
        setAuthLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setAuthLoading(true);
    try {
        await registerUser(username, email, password);
        // Prompt login or auto-login
        const data = await loginUser(username, password);
        setTokens(data.access, data.refresh);
        setIsAuthenticated(true);
        showToast("Registered and logged in!", "success");
    } catch (err) {
        showToast(err.message, "error");
    } finally {
        setAuthLoading(false);
    }
  };

  const handleLogout = () => {
    clearTokens();
    setIsAuthenticated(false);
    setNotes([]);
    setSelectedNoteId(null);
    showToast("Logged out.", "info");
  };

  // --- Note Handlers ---

  const handleAddNote = async () => {
    const freshNote = {
      title: '',
      content: [], 
      summary: '',
      is_pinned: false,
      status: 'active',
      category: 'General',
      tags: [],
      action_items: []
    };
    
    try {
        const savedNote = await createNoteApi(freshNote);
        setNotes([savedNote, ...notes]);
        setSelectedNoteId(savedNote.id);
        setViewMode('active');
        setSearchQuery('');
    } catch (err) {
        if (err.message.includes("401")) {
            handleLogout();
            showToast("Session expired. Please login again.", "warning");
        } else {
            showToast("Error creating note.", "error");
        }
    }
  };

  const handleUpdateNote = async (updatedNote) => {
    // Optimistic Update
    setNotes((prevNotes) => 
      prevNotes.map(n => n.id === updatedNote.id ? updatedNote : n)
    );

    try {
        await updateNoteApi(updatedNote.id, updatedNote);
    } catch (err) {
        if (err.message.includes("401")) {
            handleLogout();
            showToast("Session expired. Please login again.", "warning");
        } else {
            console.error("Sync error:", err);
        }
    }
  };

  const handleMoveToTrash = async (id) => {
    try {
        const updated = await updateNoteApi(id, { status: 'trash', is_pinned: false });
        setNotes((prevNotes) => prevNotes.map(n => n.id === id ? updated : n));
        if (selectedNoteId === id) setSelectedNoteId(null);
        showToast('Moved to trash', 'warning');
    } catch (err) {
        if (err.message.includes("401")) {
            handleLogout();
            showToast("Session expired. Please login again.", "warning");
        } else {
            showToast("Error moving to trash.", "error");
        }
    }
  };

  const handleRestoreNote = async (id) => {
    try {
        const updated = await updateNoteApi(id, { status: 'active' });
        setNotes((prevNotes) => prevNotes.map(n => n.id === id ? updated : n));
        showToast('Note restored', 'success');
    } catch (err) {
        showToast("Error restoring note.", "error");
    }
  };

  const handlePermanentDelete = async (id) => {
    try {
        await deleteNoteApi(id);
        setNotes(notes.filter(n => n.id !== id));
        if (selectedNoteId === id) setSelectedNoteId(null);
        showToast('Deleted permanently', 'info');
    } catch (err) {
        showToast("Error deleting note.", "error");
    }
  };

  const selectedNote = notes.find(n => n.id === selectedNoteId) || null;

  if (!isAuthenticated) {
    return (
      <div className={`min-h-screen flex items-center justify-center p-4 bg-gray-50 dark:bg-gray-900 ${isDarkMode ? 'dark' : ''}`}>
        <div className="w-full max-w-md bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-8 border border-gray-100 dark:border-gray-700 transition-all">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-purple-600 mb-2">
              AI Notes Summarizer
            </h1>
            <p className="text-gray-500 dark:text-gray-400">
              {isRegistering ? 'Create an account to get started' : 'Login to sync your notes'}
            </p>
          </div>

          <form onSubmit={isRegistering ? handleRegister : handleLogin} className="space-y-4 text-gray-900 dark:text-gray-100">
            <div>
              <label className="block text-sm font-medium mb-1">Username</label>
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full px-4 py-2 border rounded-lg bg-gray-50 dark:bg-gray-700 dark:border-gray-600 focus:ring-2 focus:ring-blue-500 outline-none transition-all"
              />
            </div>
            {isRegistering && (
              <div>
                <label className="block text-sm font-medium mb-1">Email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-4 py-2 border rounded-lg bg-gray-50 dark:bg-gray-700 dark:border-gray-600 focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                />
              </div>
            )}
            <div>
              <label className="block text-sm font-medium mb-1">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-2 border rounded-lg bg-gray-50 dark:bg-gray-700 dark:border-gray-600 focus:ring-2 focus:ring-blue-500 outline-none transition-all"
              />
            </div>

            <button
              type="submit"
              disabled={authLoading}
              className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold flex items-center justify-center gap-2 transition-all shadow-lg active:scale-95 disabled:opacity-50"
            >
              {authLoading ? <Loader2 className="animate-spin" /> : (isRegistering ? <UserPlus size={20} /> : <LogIn size={20} />)}
              {isRegistering ? 'Register' : 'Login'}
            </button>
          </form>

          <div className="mt-6 text-center">
            <button
              onClick={() => setIsRegistering(!isRegistering)}
              className="text-blue-600 hover:underline text-sm font-medium"
            >
              {isRegistering ? 'Already have an account? Login' : "Don't have an account? Register"}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen flex flex-col font-sans ${isDarkMode ? 'dark' : ''}`}>
      <Header isDarkMode={isDarkMode} toggleTheme={toggleTheme} onLogout={handleLogout} />
      
      <main className="flex-1 flex flex-col md:flex-row overflow-hidden bg-white dark:bg-gray-900 transition-colors duration-200">
        <Sidebar 
          notes={notes} 
          selectedNoteId={selectedNoteId} 
          onSelectNote={setSelectedNoteId} 
          onAddNote={handleAddNote}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          viewMode={viewMode}
          setViewMode={setViewMode}
          selectedCategory={selectedCategory}
          setSelectedCategory={setSelectedCategory}
        />
        
        <div className="flex-1 w-full relative">
          <NoteEditor 
            note={selectedNote} 
            onUpdateNote={handleUpdateNote}
            onMoveToTrash={handleMoveToTrash}
            onRestoreNote={handleRestoreNote}
            onPermanentDelete={handlePermanentDelete}
            showToast={showToast}
            isDarkMode={isDarkMode}
          />
        </div>
      </main>

      {/* Toast Notification */}
      {toast.show && (
        <div className="fixed bottom-4 right-4 z-50 animate-fade-in-up">
          <div className={`px-4 py-3 rounded-lg shadow-lg text-sm font-medium flex items-center gap-2
            ${toast.type === 'error' ? 'bg-red-500 text-white' : 
              toast.type === 'success' ? 'bg-green-500 text-white' : 
              toast.type === 'warning' ? 'bg-amber-500 text-white' :
              'bg-gray-800 text-white dark:bg-gray-200 dark:text-gray-900'}`}
          >
            {toast.message}
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
