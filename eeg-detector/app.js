const latest = document.querySelector('#latest');
const log = document.querySelector('#log');
const status = document.querySelector('#load-status');
const filter = document.querySelector('#stage');
let experiments = [];
let publishedRuns = [];
let history = [];

function node(tag, content, className) {
  const element = document.createElement(tag);
  if (content) element.textContent = content;
  if (className) element.className = className;
  return element;
}

function metricsTable(metrics) {
  const wrapper = node('div', '', 'table-wrap');
  const table = node('table');
  table.append(node('caption', 'Rates are per eligible non-seizure hour. Paired values list the control first.'));
  const headings = table.createTHead().insertRow();
  for (const label of ['Mode or cohort', 'Detected', 'False alarms', 'False alarms/h', 'Delay']) {
    const head = node('th', label);
    head.scope = 'col';
    headings.append(head);
  }
  const body = table.createTBody();
  for (const metric of metrics) {
    const row = body.insertRow();
    const head = node('th', metric.mode);
    head.scope = 'row';
    row.append(head);
    for (const field of ['detected', 'alarms', 'rate', 'delay']) {
      row.append(node('td', metric[field] || '—'));
    }
  }
  wrapper.append(table);
  return wrapper;
}

function artifactPath(path) {
  return typeof path === 'string' && /^assets\/[a-z0-9][a-z0-9-]*\.(png|csv)$/.test(path);
}

function details(run, showImage) {
  const section = node('div', '', 'body');
  section.append(node('p', run.summary, 'intro'));
  if (run.metrics?.length) section.append(metricsTable(run.metrics));
  if (run.decision) section.append(node('p', run.decision, 'finding'));
  if (showImage && artifactPath(run.artifact?.image)) {
    const figure = node('figure', '', 'artifact');
    const img = node('img');
    img.src = run.artifact.image;
    img.alt = run.artifact.alt;
    img.loading = 'lazy';
    figure.append(img, node('figcaption', run.artifact.caption));
    section.append(figure);
  }
  if (artifactPath(run.artifact?.csv)) {
    const link = node('a', 'Download results CSV', 'download');
    link.href = run.artifact.csv;
    link.download = '';
    section.append(link);
  }
  return section;
}

function renderLatest() {
  const run = experiments[0];
  if (!run) return;
  const heading = node('h3', run.title);
  const context = [run.stage, run.date, run.cohort].filter(Boolean).join(' · ');
  const snapshot = node('div', '', 'snapshot');
  const first = run.metrics?.[0];
  if (first) {
    for (const [value, label] of [[first.detected, 'Seizures detected'], [first.rate, 'False alarms per eligible hour'], [first.delay, 'Detection delay']]) {
      const card = node('div');
      card.append(node('strong', value), node('span', label));
      snapshot.append(card);
    }
    snapshot.setAttribute('aria-label', first.mode);
  }
  latest.replaceChildren(node('p', context, 'meta'), heading);
  if (first) latest.append(node('p', first.mode, 'meta'), snapshot);
  latest.append(details(run, true));
}

function renderLog() {
  const open = new Set([...log.querySelectorAll('details[open]')].map(entry => entry.id));
  const visible = experiments.filter(run => filter.value === 'all' || run.stage === filter.value);
  log.replaceChildren();
  for (const run of visible) {
    const panel = node('details', '', 'entry');
    panel.id = `run-${run.id}`;
    panel.open = open.has(panel.id) || location.hash === `#${panel.id}`;
    const summary = node('summary');
    summary.append(node('strong', run.title), node('span', [run.stage, run.date, run.cohort].filter(Boolean).join(' · '), 'meta'));
    panel.append(summary, details(run, true));
    log.append(panel);
  }
  if (!visible.length) log.append(node('p', 'No experiments match this stage.'));
}

async function readLog(path) {
  const response = await fetch(path, { cache: 'no-store' });
  if (!response.ok) throw new Error(`${path} returned ${response.status}`);
  const data = await response.json();
  if (!Array.isArray(data.experiments)) throw new Error('Invalid experiment data');
  return data.experiments;
}

async function refresh() {
  try {
    if (!history.length) history = await readLog('data/history.json');
    const nextRuns = await readLog('data/runs.json');
    if (!experiments.length || JSON.stringify(nextRuns) !== JSON.stringify(publishedRuns)) {
      publishedRuns = nextRuns;
      const unique = new Map();
      for (const run of [...publishedRuns, ...history]) if (!unique.has(run.id)) unique.set(run.id, run);
      experiments = [...unique.values()];
      const value = filter.value;
      filter.replaceChildren(new Option('All stages', 'all'));
      for (const stage of new Set(experiments.map(run => run.stage))) filter.add(new Option(stage, stage));
      filter.value = [...filter.options].some(option => option.value === value) ? value : 'all';
      renderLatest();
      renderLog();
    }
    status.textContent = `${experiments.length} published results`;
  } catch {
    status.textContent = experiments.length ? 'Showing results from the last successful refresh.' : 'Results could not be loaded. Refresh to retry.';
  }
}

filter.addEventListener('change', renderLog);
refresh();
window.setInterval(refresh, 60_000);
