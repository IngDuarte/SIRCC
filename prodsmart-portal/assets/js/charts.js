const registry = new Map();

function baseConfig(label, labels, data, color) {
  return {
    type: 'line',
    data: { labels, datasets: [{ label, data, borderColor: color, backgroundColor: `${color}22`, tension: 0.25, fill: true }] },
    options: { responsive: true, animation: false, plugins: { legend: { display: false } }, scales: { x: { ticks: { color: '#8b9bb4' } }, y: { ticks: { color: '#8b9bb4' } } } },
  };
}

export function renderLine(id, label, points, key, color = '#23c1ff') {
  const ctx = document.getElementById(id);
  if (!ctx) return;
  const labels = points.map((p) => new Date(p.ts).toLocaleTimeString());
  const data = points.map((p) => p[key]);
  if (registry.has(id)) {
    const ch = registry.get(id);
    ch.data.labels = labels;
    ch.data.datasets[0].data = data;
    ch.update('none');
    return;
  }
  const chart = new Chart(ctx, baseConfig(label, labels, data, color));
  registry.set(id, chart);
}

export function renderBar(id, label, labels, data, color = '#2dc98c') {
  const ctx = document.getElementById(id);
  if (!ctx) return;
  if (registry.has(id)) {
    const ch = registry.get(id);
    ch.data.labels = labels;
    ch.data.datasets[0].data = data;
    ch.update('none');
    return;
  }
  const chart = new Chart(ctx, { type: 'bar', data: { labels, datasets: [{ label, data, backgroundColor: color }] }, options: { responsive: true, animation: false } });
  registry.set(id, chart);
}
