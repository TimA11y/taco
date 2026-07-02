const scopeRadios = document.querySelectorAll('input[name="scope"]');
const selectorInput = document.getElementById('selector-input');
const runButton = document.getElementById('run-scan');
const clearButton = document.getElementById('clear-highlights');
const resultsEl = document.getElementById('results');

let activeTabId = null;
chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
  activeTabId = tabs[0] && tabs[0].id;
});

function currentScope() {
  return document.querySelector('input[name="scope"]:checked').value;
}

function updateSelectorInputState() {
  selectorInput.disabled = currentScope() !== 'selector';
}
scopeRadios.forEach((radio) => radio.addEventListener('change', updateSelectorInputState));
updateSelectorInputState();

runButton.addEventListener('click', () => {
  if (!activeTabId) return;
  resultsEl.textContent = 'Scanning…';
  chrome.runtime.sendMessage(
    { type: MSG.RUN_SCAN, tabId: activeTabId, scope: currentScope(), selector: selectorInput.value },
    (response) => {
      renderResults(resultsEl, response || {}, {
        onHighlightNode: (key) => {
          chrome.runtime.sendMessage({ type: MSG.HIGHLIGHT_ELEMENT, tabId: activeTabId, key });
        },
      });
    }
  );
});

clearButton.addEventListener('click', () => {
  if (!activeTabId) return;
  chrome.runtime.sendMessage({ type: MSG.CLEAR_HIGHLIGHTS, tabId: activeTabId }, () => {
    resultsEl.innerHTML = '';
  });
});
