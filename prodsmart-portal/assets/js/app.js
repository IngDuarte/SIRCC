import { store } from './store.js';
import { login, logout, getSession } from './auth.js';
import { canAccess, menuByRole } from './permissions.js';
import { api } from './api.js';
import { startSimulator } from './simulator.js';
import { renderLine, renderBar } from './charts.js';
import { renderTable, toast, openModal, downloadText } from './ui.js';

const app = document.getElementById('app');
const nav = document.getElementById('sidebar-nav');
const breadcrumbs = document.getElementById('breadcrumbs');
const userChip = document.getElementById('user-chip');

function routeFromHash() {
  return (location.hash.replace('#/', '') || 'login').toLowerCase();
}

function setHash(route) { location.hash = `/${route}`; }

function renderMenu() {
  const role = store.getState().user?.role;
  nav.innerHTML = menuByRole(role).map((r) => `<a href="#/${r}" class="${routeFromHash() === r ? 'active' : ''}">${r.toUpperCase()}</a>`).join('');
}

async function loadPage(route) {
  const res = await fetch(`./pages/${route}.html`);
  if (!res.ok) throw new Error('No encontrada');
  return res.text();
}

function audit(action, meta = '') {
  const a = [{ ts: new Date().toISOString(), action, meta }, ...store.getState().audit].slice(0, 300);
  store.patch({ audit: a });
}

async function renderRoute() {
  let route = routeFromHash();
  const session = store.getState().user;
  if (!canAccess(session?.role, route)) route = session ? session.role : 'login';

  try { app.innerHTML = await loadPage(route); }
  catch { route = 'notfound'; app.innerHTML = await loadPage('notfound'); }

  breadcrumbs.textContent = `Inicio / ${route}`;
  store.patch({ route });
  renderMenu();
  bindPage(route);
  app.focus();
}

function bindLogin() {
  const form = document.getElementById('login-form');
  document.getElementById('demo-user')?.addEventListener('change', (e) => {
    if (!e.target.value) return;
    document.getElementById('username').value = e.target.value;
    document.getElementById('password').value = 'prodsmart';
  });
  form?.addEventListener('submit', (e) => {
    e.preventDefault();
    try {
      const session = login(form.username.value.trim(), form.password.value.trim());
      store.patch({ user: session });
      userChip.textContent = `${session.name} (${session.role})`;
      audit('login', session.username);
      setHash(session.role);
    } catch (err) { toast(err.message, 'crit'); }
  });
}

async function bindOperario() {
  const kpi = document.getElementById('kpi-operario');
  const eventLog = document.getElementById('event-log');
  const alertTable = document.getElementById('alert-table');

  const refresh = async () => {
    const range = document.getElementById('f-range')?.value || 60;
    const data = await api.getRealtimeTelemetry({ range });
    const k = await api.getKpis();
    const delta = (a, b) => (a - b).toFixed(2);
    kpi.innerHTML = [
      ['Temp (°C)', k.last.temp_c, delta(k.last.temp_c || 0, k.prev.temp_c || 0)],
      ['Corriente (A)', k.last.current_a, delta(k.last.current_a || 0, k.prev.current_a || 0)],
      ['Potencia (W)', k.last.power_w, delta(k.last.power_w || 0, k.prev.power_w || 0)],
      ['Energía (kWh)', k.last.energy_kwh, delta(k.last.energy_kwh || 0, k.prev.energy_kwh || 0)],
      ['Costo (COP)', k.last.cost_cop, delta(k.last.cost_cop || 0, k.prev.cost_cop || 0)],
      ['Nivel (cm)', k.last.level_cm, delta(k.last.level_cm || 0, k.prev.level_cm || 0)],
    ].map((i) => `<article class="kpi"><h4>${i[0]}</h4><strong>${i[1] ?? '-'}</strong><small>Δ ${i[2]}</small></article>`).join('');

    renderLine('chart-temp', 'Temp °C', data, 'temp_c', '#ff8552');
    renderLine('chart-current', 'Current A', data, 'current_a', '#23c1ff');
    renderLine('chart-power', 'Power W', data, 'power_w', '#b792ff');
    renderLine('chart-energy', 'Energy kWh', data, 'energy_kwh', '#2dc98c');

    const sev = document.getElementById('alert-severity')?.value;
    const eq = document.getElementById('alert-equipo')?.value;
    const alerts = store.getState().alerts.filter((a) => (!sev || a.severity === sev) && (!eq || a.equipo === eq));
    renderTable(alertTable,
      [{ key: 'severity', label: 'Sev', render: (v) => `<span class="pill ${v}">${v}</span>` }, { key: 'ts', label: 'Timestamp' }, { key: 'desc', label: 'Descripción' }, { key: 'variable', label: 'Variable' }, { key: 'value', label: 'Valor' }, { key: 'threshold', label: 'Umbral' }, { key: 'equipo', label: 'Equipo' }],
      alerts.slice(0, 40));

    renderTable(eventLog, [{ key: 'ts', label: 'Fecha' }, { key: 'type', label: 'Evento' }, { key: 'detail', label: 'Detalle' }], store.getState().events);

    if (alerts[0]?.severity === 'CRIT') toast(`Alerta crítica: ${alerts[0].desc}`, 'crit');
  };

  document.querySelectorAll('#operario-filters select,#alert-severity,#alert-equipo').forEach((el) => el.addEventListener('change', refresh));
  document.getElementById('btn-evento')?.addEventListener('click', () => {
    openModal(`<h3>Registrar evento</h3><form class="grid"><label>Tipo<select name="type"><option>Inicio turno</option><option>Parada</option><option>Ajuste umbral</option><option>Mantenimiento</option></select></label><label>Detalle<textarea name="detail" required></textarea></label><div class="filters"><button class="btn btn-primary" type="submit">Guardar</button><button type="button" data-close class="btn">Cancelar</button></div></form>`, (fd, close) => {
      const events = [{ ts: new Date().toISOString(), type: fd.get('type'), detail: fd.get('detail') }, ...store.getState().events].slice(0, 120);
      store.patch({ events });
      audit('evento', String(fd.get('type')));
      close();
      refresh();
    });
  });

  refresh();
  store.subscribe(() => { if (store.getState().route === 'operario') refresh(); });
}

async function bindCliente() {
  const k = await api.getKpis();
  const tele = await api.getRealtimeTelemetry({ range: 60 });
  document.getElementById('kpi-cliente').innerHTML = [
    ['Consumo diario (kWh)', k.consumo_diario], ['Costo diario (COP)', k.costo_diario], ['Eficiencia (kWh/h)', k.eficiencia], ['Cumplimiento (%)', k.cumplimiento],
  ].map((a) => `<article class="kpi"><h4>${a[0]}</h4><strong>${a[1]}</strong></article>`).join('');

  const byHour = Array.from({ length: 24 }, (_, h) => ({ h, v: 0, c: 0 }));
  tele.forEach((t) => { const h = new Date(t.ts).getHours(); byHour[h].v += t.power_w / 1000; byHour[h].c += t.cost_cop; });
  renderBar('chart-consumo-hora', 'kWh', byHour.map((x) => `${x.h}:00`), byHour.map((x) => +(x.v / 30).toFixed(2)));
  renderLine('chart-costo', 'Costo COP', tele, 'cost_cop', '#f1b54b');

  renderTable(document.getElementById('cliente-table'), [{ key: 'ts', label: 'Hora' }, { key: 'power_w', label: 'W' }, { key: 'energy_kwh', label: 'kWh' }, { key: 'cost_cop', label: 'COP' }], tele.slice(-50));

  document.getElementById('btn-export-csv')?.addEventListener('click', () => {
    const rows = ['ts,power_w,energy_kwh,cost_cop', ...tele.map((r) => `${r.ts},${r.power_w},${r.energy_kwh},${r.cost_cop}`)];
    downloadText(`prodsmart-dataset-${Date.now()}.csv`, rows.join('\n'), 'text/csv');
    audit('export_csv', 'cliente');
    toast('CSV generado');
  });
  document.getElementById('btn-export-summary')?.addEventListener('click', () => {
    downloadText(`resumen-${Date.now()}.json`, JSON.stringify(k, null, 2), 'application/json');
    audit('download_summary', 'cliente');
  });
}

async function bindAdmin() {
  const health = await api.getHealth();
  renderTable(document.getElementById('health-table'), [
    { key: 'nodo', label: 'Nodo' }, { key: 'online', label: 'Estado', render: (v) => `<span class="pill ${v ? 'INFO' : 'CRIT'}">${v ? 'online' : 'offline'}</span>` },
    { key: 'uptime', label: 'Uptime' }, { key: 'rssi', label: 'RSSI' }, { key: 'latency_ms', label: 'Latencia(ms)' }, { key: 'reconnects', label: 'Reconnects' }, { key: 'last_data', label: 'Último dato' }, { key: 'gap_s', label: 'Gap(s)' },
  ], health);

  const th = store.getState().thresholds;
  document.getElementById('threshold-view').innerHTML = `<pre>${JSON.stringify(th, null, 2)}</pre>`;
  renderTable(document.getElementById('audit-log'), [{ key: 'ts', label: 'Fecha' }, { key: 'action', label: 'Acción' }, { key: 'meta', label: 'Meta' }], store.getState().audit);

  document.getElementById('btn-threshold')?.addEventListener('click', () => {
    openModal(`<h3>Editar umbrales</h3><form class="grid">${Object.entries(store.getState().thresholds).map(([k, v]) => `<label>${k}<input name="${k}" value="${v}" type="number" step="0.1"/></label>`).join('')}<div class="filters"><button class="btn btn-primary" type="submit">Guardar</button><button type="button" data-close class="btn">Cancelar</button></div></form>`, async (fd, close) => {
      const payload = Object.fromEntries([...fd.entries()].map(([k, v]) => [k, Number(v)]));
      await api.updateThresholds(payload);
      audit('update_thresholds', JSON.stringify(payload));
      close();
      bindAdmin();
    });
  });
}

function bindPage(route) {
  if (route === 'login') bindLogin();
  if (route === 'operario') bindOperario();
  if (route === 'cliente') bindCliente();
  if (route === 'admin') bindAdmin();
}

function bootstrap() {
  startSimulator();
  const session = getSession();
  if (session) {
    store.patch({ user: session });
    userChip.textContent = `${session.name} (${session.role})`;
  }

  document.getElementById('logout-btn').addEventListener('click', () => {
    if (store.getState().user) audit('logout', store.getState().user.username);
    logout();
    store.patch({ user: null });
    userChip.textContent = 'Invitado';
    setHash('login');
  });
  document.getElementById('toggle-sidebar').addEventListener('click', () => document.getElementById('sidebar').classList.toggle('collapsed'));

  window.addEventListener('hashchange', renderRoute);
  if (!location.hash) setHash(session ? session.role : 'login');
  renderRoute();
  if (window.lucide) window.lucide.createIcons();
}

bootstrap();
