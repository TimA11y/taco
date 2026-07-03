// Injected via chrome.scripting.executeScript, possibly more than once for
// the same page (e.g. the background service worker restarted and lost
// track of what it already injected). The guard below makes re-injection a
// safe no-op, and everything else lives inside the IIFE so a second
// injection never re-declares top-level bindings.
(function () {
  if (window.__a11yScannerInjected) return;
  window.__a11yScannerInjected = true;

  const OVERLAY_CONTAINER_ID = '__a11y-scanner-overlay-container';
  const SUMMARY_PANEL_ID = '__a11y-scanner-summary-panel';
  let lastNodes = []; // flat list of { element, impact }, index-aligned with the "key" shown to popup/panel

  function getOverlayContainer() {
    let el = document.getElementById(OVERLAY_CONTAINER_ID);
    if (!el) {
      el = document.createElement('div');
      el.id = OVERLAY_CONTAINER_ID;
      document.documentElement.appendChild(el);
    }
    return el;
  }

  function clearHighlights() {
    const container = document.getElementById(OVERLAY_CONTAINER_ID);
    if (container) container.innerHTML = '';
  }

  function drawOverlay(el, impact, key) {
    const rect = el.getBoundingClientRect();
    const box = document.createElement('div');
    box.className = 'a11y-scanner-box a11y-scanner-impact-' + (impact || 'minor');
    box.style.top = rect.top + window.scrollY + 'px';
    box.style.left = rect.left + window.scrollX + 'px';
    box.style.width = rect.width + 'px';
    box.style.height = rect.height + 'px';
    box.dataset.key = key;
    getOverlayContainer().appendChild(box);
  }

  function renderOverlays() {
    clearHighlights();
    lastNodes.forEach((n, i) => {
      if (n.element) drawOverlay(n.element, n.impact, String(i));
    });
  }

  let overlayUpdateScheduled = false;
  function scheduleOverlayUpdate() {
    if (overlayUpdateScheduled || lastNodes.length === 0) return;
    overlayUpdateScheduled = true;
    requestAnimationFrame(() => {
      overlayUpdateScheduled = false;
      renderOverlays();
    });
  }
  window.addEventListener('scroll', scheduleOverlayUpdate, true);
  window.addEventListener('resize', scheduleOverlayUpdate);

  function resolveTarget(target) {
    // node.target is an array of selectors; nested entries mean the node is
    // inside an iframe, which we don't try to highlight in v1.
    const selector = Array.isArray(target) ? target[target.length - 1] : target;
    if (Array.isArray(selector)) return null;
    try {
      return document.querySelector(selector);
    } catch (e) {
      return null;
    }
  }

  function simplifyResults(results) {
    const flatNodes = [];
    const violations = (results.violations || []).map((v) => ({
      id: v.id,
      impact: v.impact,
      description: v.description,
      help: v.help,
      helpUrl: v.helpUrl,
      tags: v.tags || [],
      nodes: v.nodes.map((n) => {
        const element = resolveTarget(n.target);
        const key = String(flatNodes.length);
        flatNodes.push({ element, impact: v.impact });
        return {
          key,
          html: n.html,
          target: Array.isArray(n.target) ? n.target.join(' ') : String(n.target),
          failureSummary: n.failureSummary,
        };
      }),
    }));
    lastNodes = flatNodes;
    return violations;
  }

  function removeSummaryPanel() {
    const existing = document.getElementById(SUMMARY_PANEL_ID);
    if (existing) existing.remove();
  }

  function formatWcagTags(tags) {
    return (tags || [])
      .filter((t) => /^wcag\d{3,}$/.test(t))
      .map((t) => {
        const digits = t.replace('wcag', '');
        return digits[0] + '.' + digits[1] + '.' + digits.slice(2);
      });
  }

  function createSummaryPanel(violations, nodeCount) {
    removeSummaryPanel();

    const panel = document.createElement('section');
    panel.id = SUMMARY_PANEL_ID;
    panel.setAttribute('aria-label', 'Accessibility issues summary');

    const heading = document.createElement('h2');
    heading.textContent = violations.length + ' rule(s) violated, ' + nodeCount + ' element(s) affected';
    panel.appendChild(heading);

    if (violations.length === 0) {
      const msg = document.createElement('p');
      msg.textContent = 'No violations found.';
      panel.appendChild(msg);
      document.body.prepend(panel);
      return;
    }

    const impactOrder = ['critical', 'serious', 'moderate', 'minor'];
    const grouped = {};
    violations.forEach((v) => {
      const impact = v.impact || 'minor';
      (grouped[impact] = grouped[impact] || []).push(v);
    });

    impactOrder.forEach((impact) => {
      const rules = grouped[impact];
      if (!rules || rules.length === 0) return;

      const severityDetails = document.createElement('details');
      severityDetails.open = true;
      const severitySummary = document.createElement('summary');
      severitySummary.textContent =
        impact.charAt(0).toUpperCase() + impact.slice(1) +
        ' (' + rules.length + ' rule' + (rules.length !== 1 ? 's' : '') + ')';
      severityDetails.appendChild(severitySummary);

      rules.forEach((rule) => {
        const ruleDetails = document.createElement('details');
        const ruleSummary = document.createElement('summary');
        const wcagTags = formatWcagTags(rule.tags);
        const wcagStr = wcagTags.length ? ' — WCAG ' + wcagTags.join(', ') : '';
        ruleSummary.textContent = rule.id + ' — ' + rule.help + wcagStr;
        ruleDetails.appendChild(ruleSummary);

        const nodeList = document.createElement('ul');
        rule.nodes.forEach((node) => {
          const li = document.createElement('li');

          const link = document.createElement('a');
          link.href = '#';
          link.textContent = node.target;
          link.addEventListener('click', (e) => {
            e.preventDefault();
            highlightElement(node.key);
          });
          li.appendChild(link);

          if (node.failureSummary) {
            const desc = document.createElement('span');
            desc.textContent = ' — ' + node.failureSummary.replace(/\n+/g, ' ');
            li.appendChild(desc);
          }

          nodeList.appendChild(li);
        });
        ruleDetails.appendChild(nodeList);
        severityDetails.appendChild(ruleDetails);
      });

      panel.appendChild(severityDetails);
    });

    document.body.prepend(panel);
  }

  function runScan(scope, selector) {
    let context = document;

    if (scope === 'selector') {
      const trimmed = (selector || '').trim();
      if (!trimmed) {
        return Promise.resolve({ error: 'Enter a CSS selector to scan.' });
      }
      let matches;
      try {
        matches = document.querySelectorAll(trimmed);
      } catch (e) {
        return Promise.resolve({ error: 'Invalid CSS selector: ' + trimmed });
      }
      if (matches.length === 0) {
        return Promise.resolve({ error: 'No elements match selector: ' + trimmed });
      }
      context = trimmed;
    }

    clearHighlights();
    removeSummaryPanel();
    return axe
      .run(context, {})
      .then((results) => {
        const violations = simplifyResults(results);
        const nodeCount = violations.reduce((sum, v) => sum + v.nodes.length, 0);
        createSummaryPanel(violations, nodeCount);
        renderOverlays();
        return { violations };
      })
      .catch((err) => ({ error: err.message || String(err) }));
  }

  function highlightElement(key) {
    const container = getOverlayContainer();
    container.querySelectorAll('.a11y-scanner-box').forEach((b) => b.classList.remove('a11y-scanner-flash'));
    const box = container.querySelector('[data-key="' + key + '"]');
    const node = lastNodes[Number(key)];
    if (node && node.element) {
      node.element.scrollIntoView({ behavior: 'smooth', block: 'center' });
      // Move keyboard focus to the violating element itself so a screen
      // reader announces it, not just a visual overlay box. Elements that
      // aren't natively focusable (e.g. a <div>) get a temporary tabindex,
      // removed on blur so we don't permanently alter the page's tab order.
      const addedTabIndex = !node.element.hasAttribute('tabindex');
      if (addedTabIndex) node.element.setAttribute('tabindex', '-1');
      node.element.focus({ preventScroll: true });
      if (addedTabIndex) {
        node.element.addEventListener(
          'blur',
          () => node.element.removeAttribute('tabindex'),
          { once: true }
        );
      }
    }
    if (box) box.classList.add('a11y-scanner-flash');
  }

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message.type === MSG.RUN_SCAN) {
      runScan(message.scope, message.selector).then((result) => {
        sendResponse(Object.assign({ type: MSG.SCAN_RESULTS }, result));
      });
      return true;
    }
    if (message.type === MSG.HIGHLIGHT_ELEMENT) {
      highlightElement(message.key);
      sendResponse({});
      return false;
    }
    if (message.type === MSG.CLEAR_HIGHLIGHTS) {
      clearHighlights();
      removeSummaryPanel();
      lastNodes = [];
      sendResponse({});
      return false;
    }
    return false;
  });
})();
