# DocTrack - Chrome Extension

> Resume reading your documentation exactly where you left off.

A production-ready Chrome Extension built with React, Vite, TypeScript, and Manifest V3 that helps users track their reading progress across documentation websites.

## 🎯 Features

- **Automatic Tracking**: Detects when you're on a documentation site and saves your current URL
- **Per-Domain Persistence**: Stores separate bookmarks for each domain (react.dev, mdn.org, etc.)
- **Smart Notifications**: Shows a clever overlay when you land on a different page of the same domain
- **Shadow DOM Isolation**: UI is injected via Shadow DOM to prevent CSS conflicts with host websites
- **Type-Safe**: Full TypeScript with Zod schema validation for data integrity
- **Zero Dependencies**: Minimal footprint with only essential libraries (React, React-DOM, Zod)

## 📁 Project Structure

```
doctrack-extension/
├── public/
│   └── manifest.json                 # Chrome extension manifest (MV3)
├── src/
│   ├── background/
│   │   └── index.ts                  # Service Worker (MV3)
│   ├── content/
│   │   ├── App.tsx                   # React UI component
│   │   ├── index.tsx                 # Content script entry point
│   │   └── style.css                 # Tailwind CSS for Shadow DOM
│   ├── lib/
│   │   ├── storage.ts                # Storage utility with Zod validation
│   │   ├── hooks.ts                  # Custom React hooks
│   │   └── utils.ts                  # URL and domain utilities
│   ├── types/
│   │   └── document.ts               # Zod schemas and TypeScript types
│   └── vite-env.d.ts                 # Vite type definitions
├── vite.config.ts                    # Vite configuration for extensions
├── tsconfig.json                     # TypeScript configuration
├── tailwind.config.js                # Tailwind CSS configuration
├── postcss.config.js                 # PostCSS configuration
├── package.json                      # Dependencies and scripts
└── README.md                         # This file
```

## 🏗️ Architecture

### Build Output Structure

When you run `npm run build`, Vite produces:

```
dist/
├── manifest.json                     # Copied from public/
├── src/content/index.js              # Content script (bundled)
├── src/background/index.js           # Service Worker (bundled)
└── assets/
    ├── styles.css                    # Extracted Tailwind CSS
    └── [chunk].js                    # Shared chunks
```

### Component Architecture

```
Background Service Worker (Service Worker)
    ↓ (message passing)
    ↓
Content Script (index.tsx)
    ↓ (renders)
    ↓
React App (App.tsx)
    ├── useTrackCurrentPage() hook     (auto-saves current URL)
    └── useStorage(domain) hook         (manages reading state)
        ├── storage.getForDomain()
        ├── storage.saveForDomain()
        └── storage.clearForDomain()
            ↓ (Zod schema validation)
            ↓
        chrome.storage.local
```

### Data Flow

1. **Page Load**: Content script injects React app into Shadow DOM
2. **Auto-Track**: `useTrackCurrentPage()` saves current URL for domain
3. **Check History**: `useStorage()` fetches previously saved URL
4. **Show UI**: If on different page, display resume notification
5. **User Action**: Resume → navigate to saved URL, or Ignore → clear history

## 🔧 Technical Stack

| Technology | Purpose | Version |
|-----------|---------|---------|
| **React** | UI library | 18.3.1 |
| **React DOM** | DOM rendering | 18.3.1 |
| **TypeScript** | Type safety | 5.5.3 |
| **Vite** | Build tool | 5.4.1 |
| **Tailwind CSS** | Styling | 3.4.10 |
| **Zod** | Schema validation | 3.23.8 |
| **Chrome APIs** | Extensions API | MV3 |

## 🚀 Getting Started

### Prerequisites

- Node.js 16+ and npm/yarn
- Chrome/Chromium browser
- Basic familiarity with Chrome extension concepts

### Installation

```bash
# Clone or download the project
cd doctrack-extension

# Install dependencies
npm install
```

### Development

```bash
# Watch mode - rebuilds on file changes
npm run dev

# Build once
npm run build

# Preview built extension
npm run preview

# Lint code
npm run lint
```

## 📦 Building for Chrome

### 1. Development (with hot reload)

```bash
npm run dev
```

Then load in Chrome:
1. Open `chrome://extensions/`
2. Enable **Developer mode** (toggle in top-right)
3. Click **Load unpacked**
4. Select the **`dist/`** folder
5. The extension will now appear and reload on code changes

### 2. Production Build

```bash
npm run build
```

This generates an optimized `dist/` folder ready for deployment.

## 📋 Manifest v3 Details

The extension uses **Manifest V3** (the latest standard):

```json
{
  "manifest_version": 3,
  "permissions": ["storage", "webNavigation"],
  "host_permissions": ["<all_urls>"],
  "background": {
    "service_worker": "src/background/index.js",
    "type": "module"
  },
  "content_scripts": [
    {
      "matches": ["<all_urls>"],
      "js": ["src/content/index.js"],
      "run_at": "document_idle"
    }
  ]
}
```

**Key differences from MV2:**
- ✅ Uses **Service Worker** instead of background page
- ✅ Service Worker modules support ES6 imports
- ✅ `run_at: "document_idle"` ensures DOM is ready
- ✅ No deprecated `background.scripts` array

## 🔐 Storage & Data Validation

The extension uses **Zod** for runtime schema validation:

```typescript
// Schema ensures data integrity
const ReadingStateSchema = z.object({
  domain: z.string(),
  lastVisitedUrl: z.string(),
  title: z.string().optional(),
  timestamp: z.number(),
});

// Stored in chrome.storage.local under key "docTrackData"
// Example structure:
{
  "docTrackData": {
    "react.dev": {
      "domain": "react.dev",
      "lastVisitedUrl": "https://react.dev/learn#hooks",
      "title": "React Hooks",
      "timestamp": 1710835200000
    }
  }
}
```

### Storage Quota

Chrome provides **5MB** of storage per extension, more than enough for thousands of bookmarks.

## 🎨 Shadow DOM Isolation

The UI is injected into a **Shadow DOM** to prevent CSS conflicts:

```typescript
// Host page CSS cannot affect our component
const shadowRoot = container.attachShadow({ mode: 'open' });
shadowRoot.appendChild(styleSheet);  // Tailwind CSS
shadowRoot.appendChild(reactRoot);   // React app
```

**Benefits:**
- ✅ Styles don't bleed from host site
- ✅ Host site styles don't affect extension
- ✅ Clean HTML structure
- ✅ Maximum z-index isolation (2147483647)

## 🪝 Custom Hooks

### `useStorage(domain)`

Manages reading state for a specific domain:

```typescript
const { readingState, isLoading, error, save, clear } = useStorage(domain);

// Save reading state
await save({
  domain: 'react.dev',
  lastVisitedUrl: 'https://react.dev/learn',
  title: 'React Learn',
});

// Clear saved state
await clear();
```

### `useTrackCurrentPage()`

Automatically tracks the current page:

```typescript
// Call this in your component, it auto-saves current URL
useTrackCurrentPage();
```

## 🛠️ Storage Utility API

```typescript
// Get all data
const all = await storage.get();

// Get state for specific domain
const state = await storage.getForDomain('react.dev');

// Save/update state
await storage.saveForDomain('react.dev', {
  domain: 'react.dev',
  lastVisitedUrl: 'https://...',
  title: 'Learn React',
});

// Clear state for domain
await storage.clearForDomain('react.dev');

// Clear all data
await storage.clearAll();

// Get statistics
const { domainCount, approximateSize } = await storage.getStats();

// Get all tracked domains
const domains = await storage.getAllDomains();
```

## 📊 Debugging

### View Storage in Chrome DevTools

1. Open any visited documentation site
2. Right-click → **Inspect**
3. Open **Console** tab
4. Run: `chrome.storage.local.get(null, console.log)`

### Service Worker Logs

1. Go to `chrome://extensions/`
2. Find **DocTrack** extension
3. Click **Details**
4. Click **Background page** link
5. View **Console** for logs

### Content Script Logs

1. On any documentation site
2. Right-click → **Inspect**
3. Open **Console** tab
4. Look for "DocTrack:" messages

## 🚢 Deployment

### For Chrome Web Store

1. **Build production version**:
   ```bash
   npm run build
   ```

2. **Create ZIP archive**:
   ```bash
   cd dist
   zip -r doctrack-extension.zip .
   ```

3. **Upload to Chrome Web Store Dashboard**:
   - Go to https://chrome.google.com/webstore/developer/dashboard
   - Create new item
   - Upload ZIP file
   - Fill in store listing details
   - Submit for review

### For Manual Distribution

1. Build the extension
2. Compress the `dist/` folder as ZIP
3. Users can load unpacked or install via ZIP (with some limitations on user's side)

## ⚡ Performance Optimizations

- **Lightweight Content Script**: Only ~5KB gzipped
- **Shadow DOM Isolation**: No CSS reflow/repaint for host page
- **Lazy Evaluation**: Checks stored state only when needed
- **Minimal Dependencies**: React, React-DOM, Zod only
- **Code Splitting**: Vite automatically creates optimal chunks
- **Terser Minification**: Production builds are heavily optimized

## 🧪 Testing

### Manual Testing Workflow

1. **Setup**:
   - Load extension in Chrome DevTools
   - Visit `https://react.dev`

2. **Test Auto-Tracking**:
   - Navigate to `/learn` page
   - Check DevTools Console for "DocTrack: Saved state for domain react.dev"
   - Verify in `chrome.storage.local.get()`

3. **Test Notification**:
   - Navigate to different page on same domain (e.g., `/api`)
   - Should see resume notification in bottom-right

4. **Test Actions**:
   - Click "Resume" → navigates to saved URL ✅
   - Click "Ignore" → clears state and hides notification ✅
   - Close notification → dismisses (state remains) ✅

5. **Test Multiple Domains**:
   - Repeat on `https://docs.aws.amazon.com`
   - Should maintain separate state per domain

## 🐛 Troubleshooting

### Notification not showing?

1. Check if you're on homepage (`/`) - notification is hidden
2. Verify storage has data: `chrome.storage.local.get(null, console.log)`
3. Ensure content script runs: look for "DocTrack: UI injected successfully"

### Storage not persisting?

1. Verify `chrome.storage.local.get()` is actually storing data
2. Check Zod validation errors in console
3. Ensure extension has `"storage"` permission in manifest

### Styles look wrong?

1. Shadow DOM should isolate styles - if not, check browser console
2. Verify Tailwind CSS is being injected
3. Clear cache and reload extension

## 📝 License

MIT License - feel free to modify and distribute.

## 💡 Future Enhancements

- [ ] Cloud sync across devices
- [ ] Custom domain allowlist
- [ ] Reading time statistics
- [ ] Export/import reading history
- [ ] Multi-language support
- [ ] Options page for settings
- [ ] Keyboard shortcuts

## 📚 Resources

- [Chrome Extension Documentation](https://developer.chrome.com/docs/extensions/)
- [Manifest V3 Migration Guide](https://developer.chrome.com/docs/extensions/mv3/)
- [React Documentation](https://react.dev)
- [Zod Documentation](https://zod.dev)
- [Tailwind CSS Documentation](https://tailwindcss.com)
