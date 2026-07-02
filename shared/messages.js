// Loaded as a plain classic script in multiple contexts (background service
// worker via importScripts, content script via executeScript files[], and
// popup/panel pages via <script src>). Uses `var` so re-injecting this file
// into the same page (e.g. after the service worker restarts and re-runs
// executeScript) never throws a "already declared" redeclaration error.
var MSG = {
  RUN_SCAN: 'RUN_SCAN',
  SCAN_RESULTS: 'SCAN_RESULTS',
  HIGHLIGHT_ELEMENT: 'HIGHLIGHT_ELEMENT',
  CLEAR_HIGHLIGHTS: 'CLEAR_HIGHLIGHTS',
};
