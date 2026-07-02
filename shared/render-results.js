// Renders a RUN_SCAN response ({ violations } or { error }) into `container`.
// Shared by popup.js and panel.js so both surfaces look and behave the same.
function renderResults(container, data, callbacks) {
  callbacks = callbacks || {};
  container.innerHTML = '';

  if (data.error) {
    const err = document.createElement('div');
    err.className = 'a11y-results-error';
    err.textContent = data.error;
    container.appendChild(err);
    return;
  }

  const violations = data.violations || [];
  if (violations.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'a11y-results-empty';
    empty.textContent = 'No violations found.';
    container.appendChild(empty);
    return;
  }

  const impactOrder = ['critical', 'serious', 'moderate', 'minor'];
  const grouped = {};
  violations.forEach((v) => {
    const impact = v.impact || 'minor';
    (grouped[impact] = grouped[impact] || []).push(v);
  });

  const nodeCount = violations.reduce((sum, v) => sum + v.nodes.length, 0);
  const summary = document.createElement('div');
  summary.className = 'a11y-results-summary';
  summary.textContent = violations.length + ' rule(s) violated, ' + nodeCount + ' element(s) affected';
  container.appendChild(summary);

  impactOrder.forEach((impact) => {
    const rules = grouped[impact];
    if (!rules || rules.length === 0) return;

    const group = document.createElement('section');
    group.className = 'a11y-results-group a11y-results-group-' + impact;

    const heading = document.createElement('h2');
    heading.textContent = impact + ' (' + rules.length + ')';
    group.appendChild(heading);

    rules.forEach((rule) => group.appendChild(renderRule(rule, callbacks)));
    container.appendChild(group);
  });
}

function renderRule(rule, callbacks) {
  const ruleEl = document.createElement('div');
  ruleEl.className = 'a11y-rule';

  const title = document.createElement('div');
  title.className = 'a11y-rule-title';
  title.textContent = rule.id + ' — ' + rule.help;
  ruleEl.appendChild(title);

  const desc = document.createElement('div');
  desc.className = 'a11y-rule-desc';
  desc.textContent = rule.description;
  ruleEl.appendChild(desc);

  const link = document.createElement('a');
  link.href = rule.helpUrl;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.className = 'a11y-rule-link';
  link.textContent = 'Learn more';
  ruleEl.appendChild(link);

  const nodeList = document.createElement('ul');
  nodeList.className = 'a11y-node-list';
  rule.nodes.forEach((node) => nodeList.appendChild(renderNode(node, callbacks)));
  ruleEl.appendChild(nodeList);

  return ruleEl;
}

function renderNode(node, callbacks) {
  const li = document.createElement('li');
  li.className = 'a11y-node';
  li.tabIndex = 0;
  li.setAttribute('role', 'button');

  const target = document.createElement('code');
  target.className = 'a11y-node-target';
  target.textContent = node.target;
  li.appendChild(target);

  if (node.failureSummary) {
    const summaryText = document.createElement('div');
    summaryText.className = 'a11y-node-summary';
    summaryText.textContent = node.failureSummary;
    li.appendChild(summaryText);
  }

  const activate = () => {
    if (callbacks.onHighlightNode) callbacks.onHighlightNode(node.key);
  };
  li.addEventListener('click', activate);
  li.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      activate();
    }
  });

  return li;
}
