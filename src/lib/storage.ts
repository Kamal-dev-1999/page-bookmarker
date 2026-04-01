import { ExtensionStorage, ExtensionStorageSchema, ReadingState, ReadingStatus } from '../types/document';

const STORAGE_KEY = 'docTrackData';
const BOOKMARKS_KEY = 'bookmarks';

/**
 * Generate a unique session ID to track reading sessions.
 * Prevents infinite loops by identifying new reading sessions.
 */
const generateSessionId = (): string => {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
};

/**
 * Storage utility for DocTrack extension.
 * 
 * This wrapper provides:
 * - Zod schema validation to prevent data corruption
 * - Automatic error handling and fallbacks
 * - Domain-scoped operations for per-domain persistence
 * - Type safety with TypeScript
 * - Bookmark management
 */
export const storage = {
  /**
   * Reads and validates the entire extension storage data.
   * Returns default empty object if validation fails or storage is empty.
   */
  async get(): Promise<ExtensionStorage> {
    try {
      const data = await chrome.storage.local.get(STORAGE_KEY);
      const rawData = data[STORAGE_KEY] || {};
      
      // Validate using Zod schema before returning
      const parsed = ExtensionStorageSchema.safeParse({ docTrackData: rawData });
      
      if (parsed.success) {
        return parsed.data;
      } else {
        // Log validation errors without throwing
        console.warn('DocTrack: Storage validation failed', parsed.error.flatten());
        // Return default structure to prevent cascading failures
        return { docTrackData: {} };
      }
    } catch (error) {
      console.error('DocTrack: Error reading from storage', error);
      // Return default structure to ensure graceful degradation
      return { docTrackData: {} };
    }
  },

  /**
   * Retrieves the reading state for a specific domain.
   * Returns null if no state exists for the domain.
   */
  async getForDomain(domain: string): Promise<ReadingState | null> {
    try {
      const data = await this.get();
      const state = data.docTrackData[domain];
      
      if (!state) {
        return null;
      }

      // Validate individual state before returning
      const parsed = ExtensionStorageSchema.safeParse({ 
        docTrackData: { [domain]: state } 
      });

      if (parsed.success) {
        return state;
      }
      
      console.warn(`DocTrack: Invalid state for domain ${domain}`);
      return null;
    } catch (error) {
      console.error(`DocTrack: Error reading state for domain ${domain}`, error);
      return null;
    }
  },

  /**
   * Saves the reading state for a specific domain.
   * Automatically adds timestamp of the save operation.
   * Preserves sessionId unless explicitly creating a new session.
   */
  async saveForDomain(
    domain: string, 
    state: Omit<ReadingState, 'timestamp' | 'sessionId'> & { sessionId?: string }
  ): Promise<void> {
    try {
      const current = await this.get();
      const existingState = current.docTrackData[domain];
      
      // Preserve existing sessionId OR create new one if this is a new session
      const sessionId = state.sessionId || existingState?.sessionId || generateSessionId();
      
      // Create updated state with timestamp
      const newState: ReadingState = {
        ...state,
        sessionId,
        timestamp: Date.now(),
        status: state.status || 'reading', // Default to 'reading' if not specified
      };

      // Validate the new state before saving
      const parsed = ExtensionStorageSchema.safeParse({
        docTrackData: {
          ...current.docTrackData,
          [domain]: newState,
        },
      });

      if (!parsed.success) {
        console.error(`DocTrack: Cannot save invalid state for ${domain}`, parsed.error);
        throw new Error('Schema validation failed');
      }

      await chrome.storage.local.set({ 
        [STORAGE_KEY]: parsed.data.docTrackData 
      });
      
      console.debug(`DocTrack: Saved state for domain ${domain}`, newState);
    } catch (error) {
      console.error(`DocTrack: Error saving state for domain ${domain}`, error);
      throw error;
    }
  },

  /**
   * Update only the reading status for a domain (without changing URL).
   * Useful for "Mark as Reading", "Mark as Completed" buttons.
   */
  async updateStatus(domain: string, status: ReadingStatus): Promise<void> {
    try {
      const current = await this.get();
      const existingState = current.docTrackData[domain];

      if (!existingState) {
        console.warn(`DocTrack: No state found for domain ${domain}`);
        return;
      }

      const updated: ReadingState = {
        ...existingState,
        status,
        timestamp: Date.now(), // Update timestamp when status changes
      };

      const parsed = ExtensionStorageSchema.safeParse({
        docTrackData: {
          ...current.docTrackData,
          [domain]: updated,
        },
      });

      if (!parsed.success) {
        console.error(`DocTrack: Cannot update status for ${domain}`, parsed.error);
        throw new Error('Schema validation failed');
      }

      await chrome.storage.local.set({ [STORAGE_KEY]: parsed.data.docTrackData });
      console.debug(`DocTrack: Updated status for domain ${domain} to ${status}`);
    } catch (error) {
      console.error(`DocTrack: Error updating status for ${domain}`, error);
      throw error;
    }
  },

  /**
   * Clears reading state for a specific domain.
   * Silently succeeds if domain doesn't exist.
   */
  async clearForDomain(domain: string): Promise<void> {
    try {
      const current = await this.get();
      const updated = { ...current.docTrackData };
      delete updated[domain];
      
      // Validate before saving
      const parsed = ExtensionStorageSchema.safeParse({
        docTrackData: updated,
      });

      if (!parsed.success) {
        console.error(`DocTrack: Cannot clear invalid state for ${domain}`, parsed.error);
        throw new Error('Schema validation failed');
      }

      await chrome.storage.local.set({ [STORAGE_KEY]: parsed.data.docTrackData });
      console.debug(`DocTrack: Cleared state for domain ${domain}`);
    } catch (error) {
      console.error(`DocTrack: Error clearing state for domain ${domain}`, error);
      throw error;
    }
  },

  /**
   * Clears all reading state for all domains.
   * Be careful with this operation.
   */
  async clearAll(): Promise<void> {
    try {
      await chrome.storage.local.set({ [STORAGE_KEY]: {} });
      console.warn('DocTrack: Cleared all stored reading states');
    } catch (error) {
      console.error('DocTrack: Error clearing all storage', error);
      throw error;
    }
  },

  /**
   * Get all stored domains and their states.
   * Useful for debugging and migration.
   */
  async getAllDomains(): Promise<string[]> {
    try {
      const data = await this.get();
      return Object.keys(data.docTrackData);
    } catch (error) {
      console.error('DocTrack: Error getting all domains', error);
      return [];
    }
  },

  /**
   * Get storage statistics for debugging.
   * Returns count of tracked domains and approximate size.
   */
  async getStats(): Promise<{ domainCount: number; approximateSize: number }> {
    try {
      const data = await this.get();
      const domainCount = Object.keys(data.docTrackData).length;
      // Approximate size by JSON serialization
      const approximateSize = new Blob([JSON.stringify(data)]).size;
      
      return { domainCount, approximateSize };
    } catch (error) {
      console.error('DocTrack: Error getting storage stats', error);
      return { domainCount: 0, approximateSize: 0 };
    }
  },

  /**
   * Add a page to bookmarks.
   */
  async addBookmark(url: string, title: string, domain: string): Promise<void> {
    try {
      const data = await chrome.storage.local.get(BOOKMARKS_KEY);
      const bookmarks = data[BOOKMARKS_KEY] || { bookmarkedPages: [] };

      // Check if already bookmarked
      const alreadyBookmarked = bookmarks.bookmarkedPages.some(
        (b: any) => b.url === url
      );

      if (alreadyBookmarked) {
        console.debug(`DocTrack: ${url} is already bookmarked`);
        return;
      }

      bookmarks.bookmarkedPages.push({
        url,
        title,
        domain,
        timestamp: Date.now(),
      });

      await chrome.storage.local.set({ [BOOKMARKS_KEY]: bookmarks });
      console.debug(`DocTrack: Added bookmark for ${url}`);
    } catch (error) {
      console.error('DocTrack: Error adding bookmark', error);
      throw error;
    }
  },

  /**
   * Remove a page from bookmarks.
   */
  async removeBookmark(url: string): Promise<void> {
    try {
      const data = await chrome.storage.local.get(BOOKMARKS_KEY);
      const bookmarks = data[BOOKMARKS_KEY] || { bookmarkedPages: [] };

      bookmarks.bookmarkedPages = bookmarks.bookmarkedPages.filter(
        (b: any) => b.url !== url
      );

      await chrome.storage.local.set({ [BOOKMARKS_KEY]: bookmarks });
      console.debug(`DocTrack: Removed bookmark for ${url}`);
    } catch (error) {
      console.error('DocTrack: Error removing bookmark', error);
      throw error;
    }
  },

  /**
   * Check if a URL is bookmarked.
   */
  async isBookmarked(url: string): Promise<boolean> {
    try {
      const data = await chrome.storage.local.get(BOOKMARKS_KEY);
      const bookmarks = data[BOOKMARKS_KEY] || { bookmarkedPages: [] };

      return bookmarks.bookmarkedPages.some((b: any) => b.url === url);
    } catch (error) {
      console.error('DocTrack: Error checking bookmark', error);
      return false;
    }
  },

  /**
   * Get all bookmarks.
   */
  async getAllBookmarks(): Promise<Array<{ url: string; title: string; domain: string; timestamp: number }>> {
    try {
      const data = await chrome.storage.local.get(BOOKMARKS_KEY);
      const bookmarks = data[BOOKMARKS_KEY] || { bookmarkedPages: [] };
      return bookmarks.bookmarkedPages || [];
    } catch (error) {
      console.error('DocTrack: Error getting bookmarks', error);
      return [];
    }
  },
};

