importScripts('../shared/messages.js');

// Tabs known to already have axe-core + the content script injected.
// Cleared on navigation and lost on service-worker restart; content.js
// guards its own re-injection so that's always safe, this is just an
// optimization to skip redundant executeScript calls.
const injectedTabs = new Set();

chrome.tabs.onRemoved.addListener((tabId) => injectedTabs.delete(tabId));
chrome.tabs.onUpdated.addListener((tabId, changeInfo) => {
  if (changeInfo.status === 'loading') injectedTabs.delete(tabId);
});

async function ensureInjected(tabId) {
  if (injectedTabs.has(tabId)) return;
  await chrome.scripting.executeScript({
    target: { tabId },
    files: ['shared/messages.js', 'lib/axe.min.js', 'content/content.js'],
  });
  await chrome.scripting.insertCSS({
    target: { tabId },
    files: ['content/overlay.css'],
  });
  injectedTabs.add(tabId);
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (!message || !message.tabId) return false;

  if (message.type === MSG.RUN_SCAN) {
    handleRunScan(message).then(sendResponse);
    return true;
  }

  if (message.type === MSG.HIGHLIGHT_ELEMENT || message.type === MSG.CLEAR_HIGHLIGHTS) {
    chrome.tabs.sendMessage(message.tabId, message).then(sendResponse).catch((err) => {
      sendResponse({ error: err.message || String(err) });
    });
    return true;
  }

  return false;
});

async function handleRunScan(message) {
  try {
    await ensureInjected(message.tabId);
    return await chrome.tabs.sendMessage(message.tabId, message);
  } catch (err) {
    return { type: MSG.SCAN_RESULTS, error: err.message || String(err) };
  }
}
