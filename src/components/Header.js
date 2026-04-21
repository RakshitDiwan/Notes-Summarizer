import React from 'react';
import { Moon, Sun, BookOpen, LogOut } from 'lucide-react';

const Header = ({ isDarkMode, toggleTheme, onLogout }) => {
  return (
    <header className="flex items-center justify-between p-4 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 shadow-sm transition-colors duration-200">
      <div className="flex items-center gap-2">
        <div className="p-2 bg-blue-100 dark:bg-blue-900 rounded-lg text-blue-600 dark:text-blue-300">
          <BookOpen size={24} />
        </div>
        <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-purple-600 dark:from-blue-400 dark:to-purple-400">
          AI Notes
        </h1>
      </div>
      
      <div className="flex items-center gap-4">
        <button
            onClick={toggleTheme}
            className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-300 transition-colors"
            aria-label="Toggle Dark Mode"
        >
            {isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
        </button>
        
        {onLogout && (
            <button
                onClick={onLogout}
                className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                aria-label="Logout"
            >
                <LogOut size={18} />
                <span className="hidden sm:inline">Logout</span>
            </button>
        )}
      </div>
    </header>
  );
};

export default Header;
