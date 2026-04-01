/**
 * Utility functions for URL and domain operations.
 * Ensures consistent domain extraction and normalization across the extension.
 */

/**
 * Extract the domain/hostname from a URL string.
 * Handles edge cases like localhost:3000, subdomains, etc.
 */
export const extractDomain = (urlOrHostname: string): string => {
  try {
    // If it's already just a hostname (no protocol), use directly
    if (!urlOrHostname.includes('://')) {
      return new URL(`https://${urlOrHostname}`).hostname;
    }
    return new URL(urlOrHostname).hostname;
  } catch (error) {
    console.warn('DocTrack: Failed to extract domain from', urlOrHostname, error);
    return urlOrHostname;
  }
};

/**
 * Get the base URL for a domain (protocol + hostname).
 * Useful for determining if user is on homepage or subpage.
 */
export const getBaseUrl = (url: string): string => {
  try {
    const parsed = new URL(url);
    return `${parsed.protocol}//${parsed.hostname}`;
  } catch (error) {
    console.warn('DocTrack: Failed to get base URL from', url, error);
    return url;
  }
};

/**
 * Check if a URL is the homepage of a domain.
 */
export const isHomepage = (url: string): boolean => {
  try {
    const parsed = new URL(url);
    const path = parsed.pathname;
    // Consider it homepage if path is /, /index.html, or just domain + port
    return path === '/' || path === '/index.html' || path === '';
  } catch (error) {
    console.warn('DocTrack: Failed to check if URL is homepage', url, error);
    return false;
  }
};

/**
 * Format a URL for display (remove protocol, shorten if needed).
 */
export const formatUrlForDisplay = (url: string, maxLength: number = 50): string => {
  try {
    const parsed = new URL(url);
    let display = parsed.hostname + parsed.pathname;
    if (display.length > maxLength) {
      return display.substring(0, maxLength - 3) + '...';
    }
    return display;
  } catch (error) {
    console.warn('DocTrack: Failed to format URL for display', url, error);
    return url;
  }
};
