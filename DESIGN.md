# DocTrack Extension - Best Practices & Design Decisions

This document explains the architectural decisions and best practices implemented in DocTrack.

## 🏗️ Architecture Decisions

### 1. Manifest V3 (MV3) Over MV2

**Decision:** Use Manifest V3, the current standard for Chrome Extensions.

**Rationale:**
- ✅ MV2 is deprecated (end-of-life: January 2025)
- ✅ MV3 provides better security and privacy controls
- ✅ Better performance with Service Workers vs persistent background pages
- ✅ Future-proof for at least 5 years

**Trade-offs:**
- More complex event-driven architecture
- Service Worker can be terminated after 5 minutes of inactivity
- Requires different messaging patterns than MV2

### 2. Service Worker Pattern

**Decision:** Keep Service Worker minimal, push logic to Content Scripts.

**Rationale:**
- ✅ Content Scripts have direct access to `chrome.storage.local` in MV3
- ✅ Service Worker can be lightweight and hibernated
- ✅ Reduces IPC overhead (no message passing for every operation)
- ✅ Better performance and less complexity

**Implementation:**
- Service Worker: Only handles installation, logging, optional analytics
- Content Script: Handles storage operations directly
- No message-based storage operations (could be added for security if needed)

### 3. Direct Storage Access in Content Script

**Decision:** Content Scripts directly call `chrome.storage.local` instead of routing through Service Worker.

**Rationale:**
- ✅ MV3 allows this securely within sandboxed context
- ✅ Eliminates message passing overhead
- ✅ Simpler code and fewer race conditions
- ✅ Faster response times for users

**Security Note:**
- Content Script runs in isolated context (can't access page's window object)
- Storage operations are authenticated through extension ID
- Data is not exposed to host page

### 4. React for UI Component

**Decision:** Use React for the UI component instead of vanilla JS.

**Rationale:**
- ✅ Component state management is complex (hooks simplify this)
- ✅ Reusable hooks pattern (`useStorage`, `useTrackCurrentPage`)
- ✅ Fast re-rendering with virtual DOM
- ✅ Better developer experience and maintainability
- ✅ Type safety with TypeScript interfaces

**Trade-off:**
- React bundle adds ~40KB gzipped (acceptable for UI library)

### 5. Shadow DOM for UI Isolation

**Decision:** Inject React app into Shadow DOM instead of directly into page.

**Rationale:**
- ✅ Prevents CSS conflicts (host page CSS won't affect extension UI)
- ✅ Prevents extension CSS from affecting host page
- ✅ Protects against JavaScript injection from host page
- ✅ Cleaner HTML structure (no pollution of host DOM)
- ✅ No style reflow for host page

**Implementation:**
```typescript
const shadowRoot = container.attachShadow({ mode: 'open' });
shadowRoot.appendChild(styleSheet);     // Tailwind CSS stays in shadow
shadowRoot.appendChild(reactRoot);      // React app stays in shadow
document.body.appendChild(container);   // Only container added to host
```

### 6. Zod for Schema Validation

**Decision:** Use Zod for runtime schema validation of stored data.

**Rationale:**
- ✅ Prevents data corruption from malformed records
- ✅ Type safety: Zod infers TypeScript types automatically
- ✅ Clear error messages for debugging
- ✅ Tiny footprint (~8KB gzipped)
- ✅ No build-time validation errors (catches at runtime)

**Pattern:**
```typescript
const parsed = ExtensionStorageSchema.safeParse(data);
if (!parsed.success) {
  console.error('Validation failed:', parsed.error);
  // Gracefully fallback to defaults
}
```

### 7. Per-Domain Persistence

**Decision:** Store reading state with domain as the primary key.

**Rationale:**
- ✅ Users have different reading positions across documentation sites
- ✅ Simple, flat structure (no nested arrays/objects)
- ✅ Fast lookups: O(1) by domain name
- ✅ Easy to clear individual domains
- ✅ Easy to export/migrate

**Storage Structure:**
```json
{
  "docTrackData": {
    "react.dev": { "lastVisitedUrl": "...", ... },
    "mdn.org": { "lastVisitedUrl": "...", ... }
  }
}
```

### 8. Custom React Hooks

**Decision:** Extract storage logic into custom hooks (`useStorage`, `useTrackCurrentPage`).

**Rationale:**
- ✅ Separates concerns (storage logic vs UI logic)
- ✅ Reusable across multiple components
- ✅ Easier to test
- ✅ Clean component code (App.tsx is readable)
- ✅ Follows React best practices

### 9. Tailwind CSS in Shadow DOM

**Decision:** Use Tailwind CSS with `?inline` import to inject into Shadow DOM.

**Rationale:**
- ✅ Utility-first approach is fast to develop
- ✅ Small footprint with purging
- ✅ Inline CSS prevents timing issues with shadow DOM
- ✅ Vite's `?inline` handles this elegantly
- ✅ Full theme customization available

**Implementation:**
```typescript
import stylesText from './style.css?inline';  // Imports as string
const styleSheet = document.createElement('style');
styleSheet.textContent = stylesText;
shadowRoot.appendChild(styleSheet);
```

## 🔄 Data Flow

### Page Load Sequence

```
1. Content Script Loads (run_at: document_idle)
   ↓
2. Check document.readyState
   ├─ If 'loading': Wait for DOMContentLoaded
   └─ If 'interactive' or 'complete': Proceed
   ↓
3. Create Shadow DOM Container
   ↓
4. Inject Tailwind CSS into Shadow Root
   ↓
5. Render React App into Shadow Root
   ↓
6. App mounts useTrackCurrentPage() hook
   ├─ Gets current domain & URL
   ├─ Gets current page title
   └─ Saves to chrome.storage.local
   ↓
7. App mounts useStorage() hook
   ├─ Fetches previous reading state
   └─ Compares with current URL
   ↓
8. If (previous_url !== current_url):
   └─ Display resume notification
```

### User Action Flow

```
User clicks "Resume" button
   ↓
Click handler gets lastVisitedUrl
   ↓
Navigates via: window.location.href = url
   ↓
Page loads with new URL
   ↓
Content Script runs again
   ├─ StorageState updated to new URL
   └─ Notification doesn't show (same URL)
```

## 🔐 Security Considerations

### 1. Content Script Sandbox

**Implementation:**
- Content Scripts run in isolated world (separate `window` object)
- Cannot access page JavaScript variables
- Cannot be attacked by page's XSS vulnerabilities
- Communication via postMessage (not used in our case)

### 2. Storage is Extension-Scoped

**Implementation:**
- `chrome.storage.local` is only accessible to the extension
- Host page cannot read/write DocTrack data
- Data is encrypted on disk by Chrome
- User can clear via Chrome's clear browsing data

### 3. No External Network Calls

**Implementation:**
- All logic runs locally
- No analytics, telemetry, or API calls
- No external dependencies loaded
- Privacy-friendly (user data stays local)

### 4. Data Validation

**Implementation:**
```typescript
// Every read validates with Zod
const parsed = schema.safeParse(data);
if (!parsed.success) {
  // Reject malformed/corrupted data
}
```

### 5. URL Safety

**Implementation:**
- URLs are stored and retrieved as-is
- No sanitization needed (not used in HTML context)
- No eval() or innerHTML usage
- Safe DOM API usage

## ⚡ Performance Optimizations

### 1. Content Script Optimization

**Techniques:**
- Minimal code in global scope (wrapped in functions)
- Event listeners attached with `{ once: true }` for one-time events
- No polling or timers in content script
- Lazy loading of React app

### 2. Bundle Optimization

**Vite Configuration:**
```javascript
// Terser minification
terserOptions: {
  compress: { drop_console: false }  // Keep logs
}

// Optimal chunk splitting
chunkFileNames: 'assets/[name].[ext]'
```

### 3. CSS Optimization

**Techniques:**
- Tailwind CSS purging removes unused utilities
- Shadow DOM prevents style reflow for entire page
- Inline CSS avoids additional HTTP requests
- No animation libraries (pure CSS transitions)

### 4. Storage Optimization

**Techniques:**
- Flat JSON structure (no deep nesting)
- Minimal data per bookmark (domain, URL, title, timestamp)
- No redundant data duplication
- ~100 bytes per bookmark

### 5. DOM Optimization

**Techniques:**
- Single container element injected to page
- Content inside shadow root (hidden from page reflow)
- No DOM manipulation of host page
- Shadow DOM prevents paint reflow

## 🧪 Testing Strategy

### Unit Testing (Future)
```typescript
// Could be added for:
// - storage.ts utility functions
// - hooks logic (useStorage, useTrackCurrentPage)
// - utility functions (extractDomain, isHomepage)
```

### Integration Testing (Future)
```typescript
// Could be added for:
// - Content Script → Storage interactions
// - Service Worker message handling
// - React component rendering
```

### E2E Testing
- Manual testing documented in TESTING.md
- Browser-based tests via Chrome extensions API

## 📈 Scalability Considerations

### 1. Multiple Tabs

**Design:**
- Each tab runs its own content script instance
- Storage operations are synchronized via `chrome.storage.local`
- No cross-tab communication needed (storage is centralized)

### 2. Thousands of Domains

**Design:**
- Storage structure is flat (O(1) lookup time)
- 5MB quota supports ~50,000 bookmarks
- No performance degradation with large datasets
- Could implement pagination for UI if needed

### 3. Future Features

**Architecture supports:**
- Adding cloud sync (store to external DB)
- Adding analytics (Service Worker can relay data)
- Adding options page (separate React component)
- Adding keyboard shortcuts
- Adding right-click context menu

## 🚀 Future Improvements

### Phase 1: Polish
- [ ] Add options page for settings
- [ ] Add keyboard shortcut (Ctrl+Shift+R to resume)
- [ ] Add uninstall survey
- [ ] Add onboarding tutorial

### Phase 2: Features
- [ ] Cloud sync across devices
- [ ] Reading time statistics
- [ ] Custom domain allowlist
- [ ] Dark/light theme toggle
- [ ] Export reading history

### Phase 3: Scale
- [ ] Integrate with account system
- [ ] Add analytics (with privacy)
- [ ] Add A/B testing
- [ ] Add crash reporting

## 📚 References

- [Chrome Extension MV3 Docs](https://developer.chrome.com/docs/extensions/mv3/)
- [Content Scripts Security](https://developer.chrome.com/docs/extensions/mv3/content_scripts/)
- [Shadow DOM Explained](https://developer.mozilla.org/en-US/docs/Web/Web_Components/Using_shadow_DOM)
- [Zod Documentation](https://zod.dev)
- [React Hooks Pattern](https://react.dev/reference/react)

