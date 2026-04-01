# DocTrack Testing Guide

Complete testing procedures for the DocTrack Chrome Extension.

## Setup for Testing

### 1. Build the Extension

```bash
npm run build
```

### 2. Load in Chrome

1. Open `chrome://extensions/`
2. Enable **Developer mode** (toggle top-right)
3. Click **Load unpacked**
4. Select the `dist/` folder from this project
5. The **DocTrack** extension should appear in your extension list

### 3. Verify Installation

- ✅ Extension appears in `chrome://extensions/`
- ✅ No error messages in the extension details page
- ✅ Manifest version shows "3"

## Test Cases

### TC-1: Auto-Tracking on Page Visit

**Setup:**
- Navigate to https://react.dev/learn
- Open DevTools (F12)
- Go to Console tab

**Steps:**
1. Watch for message: "DocTrack: Saved state for domain react.dev"
2. Open DevTools → Application → Storage → Chrome storage → docTrackData
3. Verify data appears with structure:
   ```json
   {
     "docTrackData": {
       "react.dev": {
         "domain": "react.dev",
         "lastVisitedUrl": "https://react.dev/learn",
         "title": "Learn React",
         "timestamp": 1710835200000
       }
     }
   }
   ```

**Expected Result:** ✅ Data saved for the domain

### TC-2: Notification Display on Different Page

**Setup:**
- Previously visited https://react.dev/learn (from TC-1)
- Storage contains reading state for react.dev

**Steps:**
1. Navigate to https://react.dev/api (different page, same domain)
2. Page loads completely
3. Check bottom-right corner of page

**Expected Result:** ✅ Resume notification appears with:
- "DocTrack" header
- "Resume Reading?" title
- Previous page title ("Learn React") shown
- "Resume" and "Ignore" buttons visible

### TC-3: Resume Button Navigation

**Setup:**
- Resume notification visible (from TC-2)

**Steps:**
1. Click the "Resume" button (teal colored)
2. Page navigates to previous URL

**Expected Result:** ✅ Browser navigates to previously saved URL

### TC-4: Ignore/Clear Reading State

**Setup:**
- Resume notification visible

**Steps:**
1. Click the "Ignore" button
2. Navigate away from the domain
3. Return to the domain's different page

**Expected Result:** ✅ Notification does NOT appear (state was cleared)

### TC-5: Dismiss Notification

**Setup:**
- Resume notification visible

**Steps:**
1. Click the X button in top-right of notification
2. Navigate to another page on same domain
3. Return to step 2

**Expected Result:** 
- ✅ Notification dismisses (but state remains)
- ✅ On page reload, notification reappears

### TC-6: Per-Domain Isolation

**Setup:**
- Previous state: "react.dev" → /learn page

**Steps:**
1. Navigate to https://mdn.org/docs
2. Click on different page (e.g., /en-US/docs/Web/CSS)
3. Notification should appear
4. Navigate to https://react.dev/api (from earlier state)
5. Verify react.dev notification shows different page

**Expected Result:** ✅ Each domain maintains separate reading state

### TC-7: Homepage Exclusion

**Setup:**
- Saved state for react.dev → /learn

**Steps:**
1. Visit https://react.dev/
2. Check for notification

**Expected Result:** ✅ Notification does NOT appear on homepage

### TC-8: Document Ready State Handling

**Setup:**
- Have extension loaded

**Steps:**
1. Do a hard refresh (Ctrl+Shift+R) on a page with notification
2. Watch for flickering or layout shift

**Expected Result:** ✅ No flickering, notification appears smoothly

### TC-9: Shadow DOM Isolation

**Setup:**
- Resume notification visible

**Steps:**
1. Right-click notification area
2. Click "Inspect"
3. DevTools opens
4. Look for #shadow-root (document-fragment)
5. Expand shadow tree
6. Verify styles are isolated

**Expected Result:** ✅ Styles are contained in Shadow DOM

### TC-10: Storage Validation

**Setup:**
- Multiple bookmarks saved

**Steps:**
1. Open DevTools Console
2. Run: 
   ```javascript
   chrome.storage.local.get('docTrackData', (data) => {
     console.log(JSON.stringify(data, null, 2));
   });
   ```
3. Manually corrupt the data (change a URL to invalid value)
4. Refresh page
5. Check console for validation errors

**Expected Result:** ✅ Invalid data is rejected, defaults to {}

### TC-11: Multiple Domains

**Setup:**
- Test on at least 3 different documentation sites

**Domains to Test:**
- https://react.dev
- https://developer.mozilla.org
- https://nodejs.org/docs
- https://docs.aws.amazon.com

**Steps:**
1. Visit each domain and navigate between pages
2. Verify independent notifications for each
3. Check storage has separate entries for each domain

**Expected Result:** ✅ Each domain maintains independent state

### TC-12: Edge Cases

#### Localhost Development Sites

**Steps:**
1. Run local dev server on http://localhost:3000
2. Navigate between pages
3. Verify tracking works

**Expected Result:** ✅ Works with localhost

#### Single Page Applications (SPAs)

**Steps:**
1. Navigate to React.dev (React-based SPA)
2. Use in-page navigation
3. Check if URL updates

**Expected Result:** URL changes trigger storage updates

#### Very Long URLs

**Steps:**
1. Navigate to page with extremely long URL
2. Verify truncation in notification display

**Expected Result:** ✅ Very long URLs don't break layout

## Performance Testing

### TC-P1: Page Load Impact

**Setup:**
- Page with extension loaded
- Open DevTools Performance tab

**Steps:**
1. Hard refresh page
2. Record performance metrics
3. Disable extension in chrome://extensions/
4. Hard refresh and record again
5. Compare metrics

**Expected Result:** ✅ < 50ms impact on page load time

### TC-P2: Memory Usage

**Setup:**
- Multiple tabs open with DocTrack loaded

**Steps:**
1. Open Task Manager (Shift+Esc)
2. Find Chrome process
3. Check memory usage
4. Compare before/after enabling extension

**Expected Result:** ✅ < 5MB additional memory per tab

## Debugging Tips

### View Service Worker Logs

```bash
# In extension details page, click "Background Page" link
# View Console for background service worker logs
```

### View Content Script Logs

```bash
# On any page with extension:
# F12 → Console
# Filter for "DocTrack:" messages
```

### Export Storage Data

```javascript
// In DevTools Console:
chrome.storage.local.get('docTrackData', (data) => {
  const blob = new Blob([JSON.stringify(data, null, 2)], 
    { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'doctrack-data.json';
  a.click();
});
```

### Clear All Extension Data

```javascript
// WARNING: This deletes all bookmarks!
chrome.storage.local.clear(() => {
  console.log('DocTrack data cleared');
});
```

### Query Specific Domain

```javascript
// View saved state for a domain:
chrome.storage.local.get('docTrackData', (data) => {
  console.log(data.docTrackData['react.dev']);
});
```

## Checklist Before Release

- [ ] All test cases pass
- [ ] No console errors or warnings
- [ ] Performance acceptable (< 100ms load impact)
- [ ] Storage properly validates data
- [ ] Shadow DOM fully isolates styles
- [ ] Multiple domains work correctly
- [ ] LocalStorage quota not exceeded
- [ ] Production build optimized
- [ ] TypeScript strict mode passes
- [ ] ESLint passes all checks

## Browser Compatibility

### Tested Browsers

- ✅ Chrome 90+
- ✅ Edge 90+
- ⚠️ Brave (works but may have different storage paths)
- ⚠️ Opera (works but limited testing)

### Known Issues

None currently known. Report issues with:
- Browser version
- Steps to reproduce
- Console errors
- Storage state (run export command above)

## Reporting Issues

When reporting a bug, include:

1. Browser version: `chrome://version/`
2. DocTrack version: Check extension details
3. Steps to reproduce
4. Expected behavior
5. Actual behavior
6. Console errors (F12 → Console)
7. Storage state (export via script above)
8. Screenshots if applicable
