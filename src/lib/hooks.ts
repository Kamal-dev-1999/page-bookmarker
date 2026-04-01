import { useEffect, useState, useCallback } from 'react';
import { storage } from './storage';
import { ReadingState, ReadingStatus } from '../types/document';

/**
 * Custom hook for managing reading state from chrome storage.
 * Provides reactive updates and automatic persistence.
 */
export const useStorage = (domain: string) => {
  const [readingState, setReadingState] = useState<ReadingState | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch the current reading state
  useEffect(() => {
    const fetchState = async () => {
      try {
        setIsLoading(true);
        const state = await storage.getForDomain(domain);
        setReadingState(state);
        setError(null);
      } catch (err) {
        const errorMsg = err instanceof Error ? err.message : 'Unknown error';
        setError(errorMsg);
        console.error('DocTrack: Failed to fetch reading state', err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchState();
  }, [domain]);

  // Save reading state
  const save = useCallback(
    async (state: Omit<ReadingState, 'timestamp' | 'sessionId'> & { sessionId?: string }) => {
      try {
        await storage.saveForDomain(domain, state);
        // Refetch to update local state with sessionId
        const updated = await storage.getForDomain(domain);
        if (updated) {
          setReadingState(updated);
        }
        setError(null);
      } catch (err) {
        const errorMsg = err instanceof Error ? err.message : 'Unknown error';
        setError(errorMsg);
        console.error('DocTrack: Failed to save reading state', err);
      }
    },
    [domain]
  );

  // Update reading status (without changing URL)
  const updateStatus = useCallback(
    async (status: ReadingStatus) => {
      try {
        await storage.updateStatus(domain, status);
        const updated = await storage.getForDomain(domain);
        if (updated) {
          setReadingState(updated);
        }
        setError(null);
      } catch (err) {
        const errorMsg = err instanceof Error ? err.message : 'Unknown error';
        setError(errorMsg);
        console.error('DocTrack: Failed to update status', err);
      }
    },
    [domain]
  );

  // Clear reading state for domain
  const clear = useCallback(async () => {
    try {
      await storage.clearForDomain(domain);
      setReadingState(null);
      setError(null);
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Unknown error';
      setError(errorMsg);
      console.error('DocTrack: Failed to clear reading state', err);
    }
  }, [domain]);

  return { readingState, isLoading, error, save, clear, updateStatus };
};

/**
 * Custom hook for bookmark management.
 */
export const useBookmarks = () => {
  const [isBookmarked, setIsBookmarked] = useState(false);

  const checkBookmark = useCallback(async (url: string) => {
    try {
      const bookmarked = await storage.isBookmarked(url);
      setIsBookmarked(bookmarked);
    } catch (error) {
      console.error('DocTrack: Failed to check bookmark', error);
    }
  }, []);

  const addBookmark = useCallback(async (url: string, title: string, domain: string) => {
    try {
      await storage.addBookmark(url, title, domain);
      setIsBookmarked(true);
    } catch (error) {
      console.error('DocTrack: Failed to add bookmark', error);
    }
  }, []);

  const removeBookmark = useCallback(async (url: string) => {
    try {
      await storage.removeBookmark(url);
      setIsBookmarked(false);
    } catch (error) {
      console.error('DocTrack: Failed to remove bookmark', error);
    }
  }, []);

  return { isBookmarked, checkBookmark, addBookmark, removeBookmark };
};

/**
 * Custom hook for tracking current page in storage.
 * Automatically updates storage with current URL on mount and when URL changes.
 */
export const useTrackCurrentPage = () => {
  const domain = window.location.hostname;
  const currentUrl = window.location.href;
  const { save } = useStorage(domain);

  useEffect(() => {
    const trackPage = async () => {
      try {
        await save({
          domain,
          lastVisitedUrl: currentUrl,
          title: document.title,
          status: 'not-started', // Auto-tracked pages don't auto-resume - user must explicitly mark as reading
          isBookmarked: false, // Auto-tracked pages are not bookmarked by default
        });
      } catch (err) {
        console.error('DocTrack: Failed to track current page', err);
      }
    };

    trackPage();
  }, [currentUrl, domain, save]);
};
