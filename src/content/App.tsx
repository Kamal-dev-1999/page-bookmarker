import React, { useState } from 'react';
import { useStorage, useTrackCurrentPage, useBookmarks } from '../lib/hooks';
import { ReadingStatus } from '../types/document';

/**
 * DocTrack Resume UI Component
 * 
 * This component:
 * - Displays a bookmark indicator at the top when page is bookmarked
 * - Shows resume notification for previously saved reading state
 * - Allows users to bookmark pages with animation
 * - Lets users mark reading status (reading, completed, not-started)
 * - Prevents infinite loops with session ID tracking
 * - Uses custom hooks for clean state management
 */
export default function App() {
  const domain = window.location.hostname;
  const currentUrl = window.location.href;

  // Track current page automatically
  useTrackCurrentPage();

  // Get reading state and manage it
  const { readingState, isLoading, updateStatus, clear } = useStorage(domain);
  
  // Get bookmark state and manage it
  const { isBookmarked, checkBookmark, addBookmark, removeBookmark } = useBookmarks();
  
  const [isVisible, setIsVisible] = useState(false);
  const [showBookmarkAnimation, setShowBookmarkAnimation] = useState(false);

  // Check if current page is bookmarked
  React.useEffect(() => {
    checkBookmark(currentUrl);
  }, [currentUrl, checkBookmark]);

  // Debug logging
  React.useEffect(() => {
    console.log('DocTrack Debug:', {
      domain,
      currentUrl,
      readingState,
      isLoading,
      isVisible,
      isBookmarked,
    });
  }, [domain, currentUrl, readingState, isLoading, isVisible, isBookmarked]);

  // Determine if we should show the resume notification
  React.useEffect(() => {
    if (isLoading || !readingState) {
      setIsVisible(false);
      return;
    }

    const isDifferentPage = readingState.lastVisitedUrl !== currentUrl;
    const isHomepage = window.location.pathname === '/';
    // Show notification UNLESS explicitly marked as 'completed'
    const isNotCompleted = readingState.status !== 'completed';

    setIsVisible(isDifferentPage && !isHomepage && isNotCompleted);
  }, [readingState, isLoading, currentUrl]);

  const handleDismiss = async () => {
    // Mark as completed when dismissed so it won't show again
    try {
      await updateStatus('completed');
    } catch (error) {
      console.error('DocTrack: Failed to mark as completed', error);
    }
    setIsVisible(false);
  };

  const handleIgnore = async () => {
    try {
      await clear();
      setIsVisible(false);
    } catch (error) {
      console.error('DocTrack: Failed to ignore reading state', error);
    }
  };

  const handleMarkAsStatus = async (status: ReadingStatus) => {
    try {
      await updateStatus(status);
      if (status === 'completed') {
        setIsVisible(false);
      }
    } catch (error) {
      console.error('DocTrack: Failed to update status', error);
    }
  };

  const handleBookmarkClick = async () => {
    try {
      if (isBookmarked) {
        await removeBookmark(currentUrl);
      } else {
        setShowBookmarkAnimation(true);
        setTimeout(() => setShowBookmarkAnimation(false), 600);
        await addBookmark(currentUrl, document.title, domain);
      }
    } catch (error) {
      console.error('DocTrack: Failed to toggle bookmark', error);
    }
  };

  const getStatusColor = (status: ReadingStatus) => {
    switch (status) {
      case 'completed':
        return 'text-green-400';
      case 'reading':
        return 'text-blue-400';
      default:
        return 'text-slate-400';
    }
  };

  const getStatusLabel = (status: ReadingStatus) => {
    switch (status) {
      case 'completed':
        return '✓ Completed';
      case 'reading':
        return '● Reading';
      default:
        return '○ Not Started';
    }
  };

  return (
    <>
      {/* Resume Notification Card (Bottom Right) */}
      {isVisible && readingState && (
        <div className="fixed bottom-6 right-6 z-[99999999] font-sans antialiased pointer-events-auto">
          <div className="bg-gradient-to-br from-slate-900 to-slate-800 border border-slate-700 shadow-2xl rounded-2xl p-5 max-w-md w-full flex flex-col gap-3 transform transition-all duration-300 hover:shadow-teal-500/20 hover:shadow-xl animate-slideInUp">
            {/* Header */}
            <div className="flex justify-between items-start">
              <div className="flex flex-col gap-1">
                <span className="text-xs font-semibold uppercase tracking-wider text-teal-400">
                  📚 DocTrack
                </span>
                <h3 className="text-white text-base font-medium leading-snug">
                  Resume Reading?
                </h3>
              </div>
              <button 
                onClick={handleDismiss}
                className="text-slate-400 hover:text-white transition-colors p-1 flex items-center justify-center"
                title="Dismiss"
                aria-label="Dismiss"
              >
                <svg 
                  xmlns="http://www.w3.org/2000/svg" 
                  width="18" 
                  height="18" 
                  viewBox="0 0 24 24" 
                  fill="none" 
                  stroke="currentColor" 
                  strokeWidth="2" 
                  strokeLinecap="round" 
                  strokeLinejoin="round"
                >
                  <path d="M18 6 6 18"/><path d="m6 6 12 12"/>
                </svg>
              </button>
            </div>

            {/* Status Badge */}
            <div className={`text-xs font-semibold ${getStatusColor(readingState.status)} flex items-center gap-1`}>
              {getStatusLabel(readingState.status)}
            </div>

            {/* Content */}
            <p className="text-slate-300 text-sm leading-relaxed">
              You previously were reading{' '}
              <strong className="text-teal-200 font-semibold block mt-1 truncate">
                {readingState.title || 'another page'}
              </strong>
            </p>

            {/* Last visited time */}
            <div className="text-xs text-slate-500 flex items-center gap-1">
              <span>⏱️ {formatTimeAgo(readingState.timestamp)}</span>
            </div>

            {/* Primary Action - Resume Button */}
            <div className="flex items-center gap-2 mt-2">
              <a 
                href={readingState.lastVisitedUrl}
                className="flex-1 bg-gradient-to-r from-teal-500 to-cyan-500 hover:from-teal-400 hover:to-cyan-400 active:from-teal-600 active:to-cyan-600 text-white font-medium py-2 px-4 rounded-xl text-center transition-all duration-200 flex items-center justify-center gap-2 shadow-lg hover:shadow-teal-500/50"
              >
                Resume Reading
                <svg 
                  xmlns="http://www.w3.org/2000/svg" 
                  width="16" 
                  height="16" 
                  viewBox="0 0 24 24" 
                  fill="none" 
                  stroke="currentColor" 
                  strokeWidth="2" 
                  strokeLinecap="round" 
                  strokeLinejoin="round"
                >
                  <path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>
                </svg>
              </a>
            </div>

            {/* Status Management Buttons */}
            <div className="grid grid-cols-3 gap-2 mt-2 pt-2 border-t border-slate-600">
              <button
                onClick={() => handleMarkAsStatus('reading')}
                className={`py-1.5 px-2 rounded-lg text-xs font-medium transition-colors ${
                  readingState.status === 'reading'
                    ? 'bg-blue-500/20 text-blue-300 border border-blue-500/50'
                    : 'hover:bg-slate-700 text-slate-400 hover:text-slate-200'
                }`}
                title="Mark as currently reading"
              >
                Reading
              </button>
              <button
                onClick={() => handleMarkAsStatus('completed')}
                className={`py-1.5 px-2 rounded-lg text-xs font-medium transition-colors ${
                  readingState.status === 'completed'
                    ? 'bg-green-500/20 text-green-300 border border-green-500/50'
                    : 'hover:bg-slate-700 text-slate-400 hover:text-slate-200'
                }`}
                title="Mark as completed"
              >
                Done
              </button>
              <button
                onClick={handleIgnore}
                className="py-1.5 px-2 hover:bg-slate-700 rounded-lg text-xs font-medium text-slate-400 hover:text-red-400 transition-colors"
                title="Clear this bookmark"
              >
                Clear
              </button>
            </div>

            {/* Footer hint */}
            <div className="text-xs text-slate-500 text-center mt-1">
              Powered by DocTrack
            </div>
          </div>
        </div>
      )}

      {/* Floating Bookmark Button (Top Right) */}
      <div className="fixed top-4 right-4 z-[99999997] pointer-events-auto">
        <button
          onClick={handleBookmarkClick}
          className={`p-3 rounded-full transition-all duration-300 shadow-lg hover:scale-110 ${
            isBookmarked
              ? 'bg-amber-500 text-white hover:bg-amber-600'
              : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
          } ${showBookmarkAnimation ? 'animate-bounce' : ''}`}
          title={isBookmarked ? 'Remove bookmark' : 'Add bookmark'}
          aria-label="Toggle bookmark"
        >
          <svg 
            className="w-5 h-5" 
            fill={isBookmarked ? 'currentColor' : 'none'}
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path 
              strokeLinecap="round" 
              strokeLinejoin="round" 
              strokeWidth={2} 
              d="M5 5a2 2 0 012-2h6a2 2 0 012 2v14l-5-2.5L5 19V5z" 
            />
          </svg>
        </button>
      </div>
    </>
  );
}

/**
 * Format a timestamp as relative time (e.g., "5 minutes ago").
 */
function formatTimeAgo(timestamp: number): string {
  const now = Date.now();
  const diffMs = now - timestamp;
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return 'just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;

  return new Date(timestamp).toLocaleDateString();
}
