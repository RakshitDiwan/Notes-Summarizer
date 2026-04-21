import React from 'react';
import { Search, Plus, Trash2, FileText, Filter } from 'lucide-react';
import NoteItem from './NoteItem';

const Sidebar = ({ 
  notes, 
  selectedNoteId, 
  onSelectNote, 
  onAddNote, 
  searchQuery, 
  setSearchQuery,
  viewMode,
  setViewMode,
  selectedCategory,
  setSelectedCategory
}) => {
  
  // Calculate unique categories from all active notes to dynamically populate filter
  const categories = ['All', 'General', 'Work', 'Personal', 'College'];
  // We can add dynamically extracted categories if needed, but static is fine for BCA project.

  // 1. Filter by Status (Trash vs Active)
  let filteredNotes = notes.filter(note => note.status === viewMode);

  // 2. Filter by Category
  if (selectedCategory !== 'All' && viewMode === 'active') {
    filteredNotes = filteredNotes.filter(note => note.category === selectedCategory);
  }

  // 3. Filter by Search Query
  if (searchQuery) {
    const q = searchQuery.toLowerCase();
    filteredNotes = filteredNotes.filter(note => 
      (note.title || '').toLowerCase().includes(q) || 
      (note.content || '').toLowerCase().includes(q)
    );
  }

  // 4. Sort: Pinned notes first, then by latest updatedAt
  filteredNotes.sort((a, b) => {
    if (a.isPinned && !b.isPinned) return -1;
    if (!a.isPinned && b.isPinned) return 1;
    return new Date(b.updatedAt) - new Date(a.updatedAt);
  });

  return (
    <aside className="w-full md:w-80 border-r border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 flex flex-col h-[calc(100vh-73px)] transition-colors duration-200">
      <div className="p-4 flex flex-col gap-4 border-b border-gray-200 dark:border-gray-700">
        
        {/* Top Controls */}
        <div className="flex gap-2">
          <button
            onClick={() => setViewMode('active')}
            className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-lg font-medium text-sm transition-colors ${
              viewMode === 'active' 
                ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-300' 
                : 'text-gray-600 hover:bg-gray-200 dark:text-gray-400 dark:hover:bg-gray-700'
            }`}
          >
            <FileText size={16} /> Active
          </button>
          <button
            onClick={() => setViewMode('trash')}
            className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-lg font-medium text-sm transition-colors ${
              viewMode === 'trash' 
                ? 'bg-red-100 text-red-700 dark:bg-red-900/50 dark:text-red-300' 
                : 'text-gray-600 hover:bg-gray-200 dark:text-gray-400 dark:hover:bg-gray-700'
            }`}
          >
            <Trash2 size={16} /> Trash
          </button>
        </div>

        {viewMode === 'active' && (
          <button
            onClick={onAddNote}
            className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white py-2 px-4 rounded-lg font-medium transition-colors shadow-sm active:scale-95"
          >
            <Plus size={18} />
            <span>New Note</span>
          </button>
        )}

        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search size={16} className="text-gray-400" />
          </div>
          <input
            type="text"
            placeholder="Search notes..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all text-sm"
          />
        </div>

        {/* Category Filter */}
        {viewMode === 'active' && (
          <div className="flex items-center gap-2 overflow-x-auto custom-scrollbar-horizontal pb-1">
            <Filter size={14} className="text-gray-400 shrink-0" />
            {categories.map(cat => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${
                  selectedCategory === cat
                    ? 'bg-gray-800 text-white dark:bg-gray-200 dark:text-gray-900'
                    : 'bg-gray-200 text-gray-600 hover:bg-gray-300 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-3 custom-scrollbar">
        {filteredNotes.length > 0 ? (
          filteredNotes.map(note => (
            <NoteItem
              key={note.id}
              note={note}
              isActive={selectedNoteId === note.id}
              onClick={() => onSelectNote(note.id)}
            />
          ))
        ) : (
          <div className="text-center text-gray-500 dark:text-gray-400 mt-8">
            <p className="text-sm">
               {viewMode === 'trash' ? 'Trash is empty.' : 'No notes found.'}
            </p>
          </div>
        )}
      </div>
    </aside>
  );
};

export default Sidebar;
