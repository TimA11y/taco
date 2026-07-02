const scopeRadios = document.querySelectorAll('input[name="scope"]');
const selectorInput = document.getElementById('selector-input');
const runButton = document.getElementById('run-scan');
const clearButton = document.getElementById('clear-highlights');
const resultsEl = document.getElementById('results');

const tabId = chrome.devtools.inspectedWindow.tabId;

function currentScope() {
  return document.querySelector('input[name="scope"]:checked').value;
}

function updateSelectorInputState() {
  selectorInput.disabled = currentScope() !== 'selector';
}
scopeRadios.forEach((radio) => radio.addEventListener('change', updateSelectorInputState));
updateSelectorInputState();

runButton.addEventListener('click', () => {
  resultsEl.textContent = 'Scanning…';
  chrome.runtime.sendMessage(
    { type: MSG.RUN_SCAN, tabId, scope: currentScope(), selector: selectorInput.value },
    (response) => {
      renderResults(resultsEl, response || {}, {
        onHighlightNode: (key) => {
          chrome.runtime.sendMessage({ type: MSG.HIGHLIGHT_ELEMENT, tabId, key });
        },
      });
    }
  );
});

clearButton.addEventListener('click', () => {
  chrome.runtime.sendMessage({ type: MSG.CLEAR_HIGHLIGHTS, tabId }, () => {
    resultsEl.innerHTML = '';
  });
});
