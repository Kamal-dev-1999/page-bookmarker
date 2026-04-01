/**
 * Background Service Worker for DocTrack Extension.
 * 
 * Responsibilities:
 * - Listen for extension installation/updates
 * - Handle webNavigation events (optional for future analytics)
 * - Serve as a message relay for content scripts if needed
 * 
 * Note: In MV3, content scripts have direct access to chrome.storage.local,
 * so most business logic doesn't need the service worker. This keeps it lightweight.
 */

/**
 * Log extension lifecycle events for debugging.
 */
const log = (message: string, data?: unknown) => {
  const timestamp = new Date().toISOString();
  console.log(`[DocTrack ${timestamp}] ${message}`, data ? data : '');
};

/**
 * Initialize extension on first install.
 */
chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') {
    log('Extension installed', { version: chrome.runtime.getManifest().version });
    // Could open a setup page here if needed
    // chrome.tabs.create({ url: 'chrome://extensions/shortcuts' });
  } else if (details.reason === 'update') {
    log('Extension updated', { previousVersion: details.previousVersion });
    // Handle migration logic for storage schema changes if needed
  }
});

/**
 * Handle messages from content scripts (optional).
 * Useful for analytics or operations that require Service Worker context.
 */
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  log('Message received from content script', { 
    message, 
    url: sender.url,
  });

  // Example: Handle tracking events
  if (message.type === 'TRACK_PAGE_NAVIGATION') {
    log('Page navigation tracked', { domain: message.domain, url: message.url });
    // Could aggregate analytics here
    sendResponse({ success: true });
  }

  // Return true to indicate we'll send a response asynchronously
  return false;
});

/**
 * Optional: Track navigation events for analytics or debugging.
 * This is lightweight and doesn't interfere with content script functionality.
 */
chrome.webNavigation.onCompleted.addListener(
  (details) => {
    // Only track main frame navigations to avoid noise
    if (details.frameId === 0) {
      log('Main frame navigation completed', {
        tabId: details.tabId,
        url: details.url.substring(0, 100), // Truncate for logging
      });
    }
  },
  { url: [{ schemes: ['http', 'https'] }] }
);

export {};
