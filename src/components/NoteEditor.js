import React, { useState, useEffect, useMemo } from 'react';
import { Save, Trash2, Sparkles, Copy, Download, Loader2, Pin, Tag, ListTodo, AlertTriangle, RefreshCw, Folder } from 'lucide-react';
import { BlockNoteView } from "@blocknote/mantine";
import "@blocknote/mantine/style.css";
import { useCreateBlockNote } from "@blocknote/react";
import html2pdf from 'html2pdf.js';
import { summarizeNote, generateTags, extractActionItems } from '../utils/api';

const NoteEditor = ({ note, onUpdateNote, onMoveToTrash, onRestoreNote, onPermanentDelete, showToast, isDarkMode }) => {
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [category, setCategory] = useState('General');
  const [isProcessingAI, setIsProcessingAI] = useState(false);

  // Sync prop changes to local state when note changes
  useEffect(() => {
    if (note) {
      setTitle(note.title || '');
      setSummary(note.summary || '');
      setCategory(note.category || 'General');
    }
  }, [note?.id]);

  // Determine initial content for BlockNote. Ensure it's either an array or undefined.
  const initialContent = useMemo(() => {
    if (!note) return undefined;
    if (Array.isArray(note.content) && note.content.length > 0) {
      return note.content;
    }
    return undefined;
  }, [note?.id]);

  const editor = useCreateBlockNote({
    initialContent
  }, [note?.id]); // Re-create editor when note changes

  // Auto-convert old HTML notes to BlockNote
  useEffect(() => {
    async function convertOldHTML() {
      if (editor && typeof note?.content === 'string' && note.content.trim() !== '') {
         const blocks = await editor.tryParseHTMLToBlocks(note.content);
         editor.replaceBlocks(editor.document, blocks);
         // Auto-save the newly parsed blocks
         onUpdateNote({ ...note, content: editor.document });
      }
    }
    if (note?.id) {
       convertOldHTML();
    }
  }, [note?.id, editor]);

  // Auto-save logic via debounce
  useEffect(() => {
    if (!note || note.status === 'trash') return;
    
    const timeoutId = setTimeout(() => {
      if (title !== note.title || summary !== note.summary || category !== note.category) {
        onUpdateNote({
          ...note,
          title,
          summary,
          category,
          content: editor ? editor.document : note.content
        });
      }
    }, 1000);

    return () => clearTimeout(timeoutId);
  }, [title, summary, category, note, onUpdateNote, editor]);

  const getPlainText = async () => {
    if (!editor) return "";
    return await editor.blocksToMarkdownLossy(editor.document);
  };

  const handleAIAction = async (actionType) => {
    const plainText = await getPlainText();
    if (!plainText || !plainText.trim()) {
      showToast('Please write some content first.', 'warning');
      return;
    }

    setIsProcessingAI(true);
    try {
      if (actionType === 'summarize') {
        const result = await summarizeNote(plainText);
        setSummary(result);
        onUpdateNote({ ...note, title, content: editor.document, summary: result, category });
        showToast('Summary generated!', 'success');
      } 
      else if (actionType === 'tags') {
        const result = await generateTags(plainText);
        onUpdateNote({ ...note, title, content: editor.document, summary, category, tags: result });
        showToast('Tags generated!', 'success');
      }
      else if (actionType === 'actionItems') {
        const result = await extractActionItems(plainText);
        onUpdateNote({ ...note, title, content: editor.document, summary, category, actionItems: [result] }); 
        showToast('Action items extracted!', 'success');
      }
    } catch (error) {
      showToast(`Failed to process AI request.`, 'error');
    } finally {
      setIsProcessingAI(false);
    }
  };

  const handleCopySummary = () => {
    if (summary) {
      navigator.clipboard.writeText(summary);
      showToast('Summary copied!', 'success');
    }
  };

  const handleDownloadPDF = async () => {
    if (!title && (!editor || editor.document.length === 0)) {
        showToast('Nothing to export.', 'warning');
        return;
    }
    showToast('Exporting PDF...', 'info');
    
    let htmlContent = "";
    if (editor) {
        htmlContent = await editor.blocksToHTMLLossy(editor.document);
    }
    
    const element = document.createElement('div');
    element.innerHTML = `
      <div style="font-family: sans-serif; padding: 20px;">
        <h1 style="border-bottom: 2px solid #eaeaea; padding-bottom: 10px;">${title || 'Untitled'}</h1>
        <div style="margin-top: 20px;">
          ${htmlContent}
        </div>
        ${summary ? `
          <div style="margin-top: 30px; background-color: #f3f4f6; padding: 15px; border-radius: 8px;">
            <h3 style="margin-top: 0;">Summary</h3>
            <p>${summary.replace(/\\n/g, '<br/>')}</p>
          </div>
        ` : ''}
      </div>
    `;
    
    html2pdf().from(element).save(`${title || 'Note'}.pdf`);
  };

  if (!note) {
    return (
      <div className="flex items-center justify-center h-full text-gray-500 dark:text-gray-400 bg-white dark:bg-gray-900">
        <div className="text-center">
          <FileTextIcon className="w-16 h-16 mx-auto mb-4 opacity-50" />
          <p>Select a note or create a new one to start writing.</p>
        </div>
      </div>
    );
  }

  const isTrash = note.status === 'trash';

  return (
    <div className="flex flex-col h-[calc(100vh-73px)] relative bg-white dark:bg-gray-900 transition-colors duration-200">
      
      {/* Trash Warning Banner */}
      {isTrash && (
        <div className="bg-red-50 dark:bg-red-900/40 text-red-700 dark:text-red-300 px-4 py-3 border-b border-red-200 dark:border-red-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertTriangle size={18} />
            <span className="text-sm font-medium">This note is in the Trash. It is read-only.</span>
          </div>
          <div className="flex items-center gap-3">
            <button onClick={() => onRestoreNote(note.id)} className="text-sm font-bold flex items-center gap-1 hover:text-red-800 dark:hover:text-red-200">
              <RefreshCw size={14} /> Restore
            </button>
            <button onClick={() => onPermanentDelete(note.id)} className="text-sm font-bold flex items-center gap-1 hover:text-red-800 dark:hover:text-red-200">
              <Trash2 size={14} /> Delete Permanently
            </button>
          </div>
        </div>
      )}

      {/* Editor Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
        <div className="flex flex-col flex-1 mr-4 gap-2">
          <div className="flex items-center gap-3">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              disabled={isTrash}
              placeholder="Note Title"
              className="text-2xl font-bold bg-transparent border-none focus:outline-none focus:ring-0 text-gray-900 dark:text-gray-100 flex-1 placeholder-gray-400 disabled:opacity-50"
            />
            {!isTrash && (
              <button 
                onClick={() => onUpdateNote({ ...note, title, content: editor.document, summary, category, isPinned: !note.isPinned })}
                className={`p-2 rounded-full transition-colors ${note.isPinned ? 'bg-blue-100 text-blue-600 dark:bg-blue-900/50 dark:text-blue-400' : 'text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'}`}
                title={note.isPinned ? "Unpin note" : "Pin note"}
              >
                <Pin size={18} className={note.isPinned ? "fill-current" : ""} />
              </button>
            )}
          </div>
          
          {!isTrash && (
            <div className="flex items-center gap-2">
              <Folder size={14} className="text-gray-400" />
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="text-xs bg-gray-50 border border-gray-200 text-gray-700 rounded-md py-1 px-2 focus:outline-none dark:bg-gray-800 dark:border-gray-700 dark:text-gray-300"
              >
                <option value="General">General</option>
                <option value="Work">Work</option>
                <option value="Personal">Personal</option>
                <option value="College">College</option>
              </select>
            </div>
          )}
        </div>
        
        {!isTrash && (
          <div className="flex items-center gap-2">
            <button
              onClick={handleDownloadPDF}
              className="p-2 text-gray-500 hover:text-green-600 hover:bg-green-50 dark:hover:text-green-400 dark:hover:bg-green-900/30 rounded-lg transition-colors"
              title="Export as PDF"
            >
              <Download size={20} />
            </button>
            <button
              onClick={() => onMoveToTrash(note.id)}
              className="p-2 text-gray-500 hover:text-red-600 hover:bg-red-50 dark:hover:text-red-400 dark:hover:bg-red-900/30 rounded-lg transition-colors"
              title="Move to trash"
            >
              <Trash2 size={20} />
            </button>
          </div>
        )}
      </div>

      {/* Editor Body */}
      <div className="flex-1 overflow-y-auto p-4 custom-scrollbar lg:flex lg:gap-6">
        <div className="flex-1 flex flex-col min-w-0 pb-16 lg:pb-0 relative">
          <div className={isTrash ? "opacity-60 pointer-events-none" : ""}>
             <BlockNoteView 
               editor={editor} 
               theme={isDarkMode ? 'dark' : 'light'} 
               onChange={() => {
                 onUpdateNote({
                   ...note,
                   title,
                   summary,
                   category,
                   content: editor.document
                 });
               }}
             />
             {!editor?.document?.length && (
                 <div className="absolute top-4 left-10 text-gray-400 pointer-events-none">
                     Type '/' to open the menu
                 </div>
             )}
          </div>
        </div>
        
        {/* Right Panel: AI & Extra Tools */}
        <div className="mt-8 lg:mt-0 lg:w-80 flex flex-col lg:border-l border-gray-100 dark:border-gray-800 lg:pl-6 shrink-0 gap-6">
           <div className="flex flex-col gap-3">
             <button
               onClick={() => handleAIAction('summarize')}
               disabled={isProcessingAI || isTrash}
               className="w-full flex items-center justify-center gap-2 py-2 rounded-lg font-medium transition-all shadow-sm bg-gradient-to-r from-purple-500 to-indigo-600 hover:from-purple-600 hover:to-indigo-700 text-white text-sm disabled:opacity-50"
             >
               {isProcessingAI ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
               <span>Summarize Note</span>
             </button>

             {summary && (
               <div className="bg-purple-50 dark:bg-purple-900/10 border border-purple-100 dark:border-purple-800/50 rounded-xl p-4 shadow-inner text-sm relative">
                 <button onClick={handleCopySummary} className="absolute top-2 right-2 p-1 text-purple-400 hover:text-purple-600 bg-white dark:bg-gray-800 rounded">
                    <Copy size={12} />
                 </button>
                 <div className="text-gray-700 dark:text-gray-300 whitespace-pre-wrap">{summary}</div>
               </div>
             )}
           </div>

           <div className="h-px bg-gray-200 dark:bg-gray-700 w-full rounded"></div>

           <div className="flex flex-col gap-3">
             <button
               onClick={() => handleAIAction('actionItems')}
               disabled={isProcessingAI || isTrash}
               className="w-full flex items-center justify-center gap-2 py-2 border border-blue-200 dark:border-blue-800 rounded-lg font-medium transition-all text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 text-sm disabled:opacity-50"
             >
               {isProcessingAI ? <Loader2 size={16} className="animate-spin" /> : <ListTodo size={16} />}
               <span>Extract Action Items</span>
             </button>

             {note?.actionItems && note.actionItems.length > 0 && (
               <div className="bg-blue-50 dark:bg-blue-900/10 border border-blue-100 dark:border-blue-800/50 rounded-xl p-4 text-sm text-gray-700 dark:text-gray-300">
                  <h4 className="font-bold mb-2 flex items-center gap-2 text-blue-700 dark:text-blue-300">
                    <ListTodo size={14} /> To-Dos Extract
                  </h4>
                  <div className="whitespace-pre-wrap">{note.actionItems[0]}</div>
               </div>
             )}
           </div>

           <div className="h-px bg-gray-200 dark:bg-gray-700 w-full rounded"></div>

           <div className="flex flex-col gap-3">
             <button
               onClick={() => handleAIAction('tags')}
               disabled={isProcessingAI || isTrash}
               className="w-full flex items-center justify-center gap-2 py-2 border border-emerald-200 dark:border-emerald-800 rounded-lg font-medium transition-all text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 text-sm disabled:opacity-50"
             >
               {isProcessingAI ? <Loader2 size={16} className="animate-spin" /> : <Tag size={16} />}
               <span>Auto-Tag Note</span>
             </button>

             {note?.tags && note.tags.length > 0 && (
               <div className="flex flex-wrap gap-2 mt-2">
                 {note.tags.map((tag, idx) => (
                   <span key={idx} className="bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 px-3 py-1 rounded-full text-xs font-medium border border-gray-200 dark:border-gray-700">
                     #{tag}
                   </span>
                 ))}
               </div>
             )}
           </div>
           
        </div>
      </div>
    </div>
  );
};

function FileTextIcon(props) {
  return (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
      <line x1="16" y1="13" x2="8" y2="13" />
      <line x1="16" y1="17" x2="8" y2="17" />
      <polyline points="10 9 9 9 8 9" />
    </svg>
  )
}

export default NoteEditor;
