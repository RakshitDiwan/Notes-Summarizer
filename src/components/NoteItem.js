import React from 'react';
import { Pin } from 'lucide-react';

const extractTextForPreview = (content) => {
  if (!content) return '';
  
  // If it's old HTML string
  if (typeof content === 'string') {
    const doc = new DOMParser().parseFromString(content, 'text/html');
    return doc.body.textContent || "";
  }
  
  // If it's a BlockNote block array
  if (Array.isArray(content)) {
    // Find first block with text
    for (const block of content) {
      if (block.content && Array.isArray(block.content)) {
        const textContent = block.content.map(c => c.text || '').join('');
        if (textContent.trim()) return textContent;
      }
    }
  }
  
  return '';
};

const NoteItem = ({ note, isActive, onClick }) => {
  const formattedDate = new Date(note.updatedAt).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });

  const plainTextContent = extractTextForPreview(note.content);

  return (
    <div
      onClick={onClick}
      className={`p-3 mb-2 rounded-lg cursor-pointer transition-all duration-200 border ${
        isActive 
          ? 'bg-blue-50 border-blue-200 dark:bg-blue-900/40 dark:border-blue-800 shadow-sm relative overflow-hidden' 
          : 'bg-white border-transparent hover:border-gray-200 dark:bg-gray-800 dark:hover:border-gray-700 hover:shadow-sm'
      }`}
    >
      {isActive && (
        <div className="absolute left-0 top-0 bottom-0 w-1 bg-blue-500 rounded-l-lg"></div>
      )}
      
      <div className="flex justify-between items-start gap-2">
        <h3 className={`font-medium truncate flex-1 ${isActive ? 'text-blue-700 dark:text-blue-300' : 'text-gray-800 dark:text-gray-200'}`}>
          {note.title || 'Untitled Note'}
        </h3>
        {note.isPinned && <Pin size={14} className="text-blue-500 shrink-0 fill-blue-500" />}
      </div>
      
      <p className="text-sm text-gray-500 dark:text-gray-400 mt-1 line-clamp-2">
        {plainTextContent || 'No content...'}
      </p>
      
      {/* Category & Tags snippet */}
      <div className="mt-2 flex items-center justify-between">
        <div className="flex gap-1 overflow-hidden">
          <span className="text-[10px] px-2 py-0.5 bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 rounded-full font-medium">
            {note.category || 'General'}
          </span>
          {note.tags?.slice(0, 1).map(tag => (
            <span key={tag} className="text-[10px] px-2 py-0.5 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 rounded-full font-medium truncate max-w-[60px]">
              #{tag}
            </span>
          ))}
          {note.tags?.length > 1 && (
            <span className="text-[10px] text-gray-400 font-medium">+{note.tags.length - 1}</span>
          )}
        </div>
        <div className="text-[10px] text-gray-400 dark:text-gray-500 shrink-0">
          {formattedDate}
        </div>
      </div>
    </div>
  );
};

export default NoteItem;
