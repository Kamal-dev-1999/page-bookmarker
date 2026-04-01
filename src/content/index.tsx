import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import stylesText from './style.css?inline';

/**
 * Content Script Entry Point
 * 
 * Responsibilities:
 * - Inject React app into Shadow DOM to prevent CSS conflicts
 * - Handle document ready state correctly to prevent flickering
 * - Ensure component lifecycle matches document lifecycle
 */

// Prevent multiple injections
const INJECTION_KEY = 'doctrack-injected';

/**
 * Initialize the extension UI by injecting into Shadow DOM.
 * Handles all edge cases for document readiness and cleanup.
 */
const injectUI = () => {
  // Prevent double injection
  if (document.documentElement.getAttribute(INJECTION_KEY) === 'true') {
    console.debug('DocTrack: Already injected, skipping');
    return;
  }

  try {
    // Create container for shadow root
    const container = document.createElement('div');
    container.id = 'doctrack-root';
    
    // Style the container for perfect positioning
    Object.assign(container.style, {
      position: 'fixed',
      inset: '0',
      pointerEvents: 'none', // Critical: allows clicks to pass through to page
      zIndex: '2147483647', // Maximum z-index for overlay
      fontFamily: 'system-ui, -apple-system, sans-serif',
    });

    // Attach shadow root with open mode (allows external CSS inspection if needed)
    const shadowRoot = container.attachShadow({ mode: 'open' });

    // Inject Tailwind CSS + base styles into shadow DOM
    const styleSheet = document.createElement('style');
    styleSheet.textContent = stylesText;
    shadowRoot.appendChild(styleSheet);

    // Create React root container inside shadow DOM
    const reactRoot = document.createElement('div');
    reactRoot.id = 'doctrack-react-root';
    shadowRoot.appendChild(reactRoot);

    // Append shadow host to body
    document.body.appendChild(container);

    // Render React app
    const root = createRoot(reactRoot);
    root.render(
      <React.StrictMode>
        <App />
      </React.StrictMode>
    );

    // Mark as injected to prevent re-injection
    document.documentElement.setAttribute(INJECTION_KEY, 'true');

    console.debug('DocTrack: UI injected successfully');
  } catch (error) {
    console.error('DocTrack: Failed to inject UI', error);
  }
};

/**
 * Determine the best time to inject based on document state.
 * Prevents flickering and ensures DOM is ready for React.
 */
const initWhenReady = () => {
  // document.readyState values: 'loading', 'interactive', 'complete'
  if (document.readyState === 'loading') {
    // Document is still parsing, wait for DOMContentLoaded
    document.addEventListener('DOMContentLoaded', injectUI, { once: true });
  } else {
    // Document is ready (interactive or complete), inject immediately
    injectUI();
  }
};

// Start injection when this script loads
initWhenReady();

// Handle dynamic content (optional - for SPAs that change content)
// Uncomment if you want to re-track page after SPA navigation
/*
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) {
    console.debug('DocTrack: Page became visible, updating tracking');
    // Could re-track here if needed
  }
});
*/

export {};
