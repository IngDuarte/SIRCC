import { store } from './store.js';

const nodes = ['marmita1', 'llenado1', 'energia1', 'peso1'];
let interval;
let lastTs = Date.now();
let temp = 25;
let energy = 0;
let level = 50;
let reconnects = 0;

const rnd = (a, b) => a + Math.random() * (b - a);

function tick() {
  const now = Date.now();
  const dtH = (now - lastTs) / 3600000;
  lastTs = now;
  temp += (75 - temp) * 0.04 + rnd(-0.4, 0.4);
  const current = Math.max(5, 8 + rnd(-1, 1) + (Math.random() < 0.06 ? rnd(2, 4) : 0));
  const power = 220 * current;
  energy += (power / 1000) * dtH;
  level += rnd(-0.8, 0.8);
  const s = store.getState();
  const cost = energy * s.thresholds.tariff_cop;

  const item = {
    ts: new Date(now).toISOString(),
    equipo: nodes[Math.floor(Math.random() * nodes.length)],
    temp_c: +temp.toFixed(2),
    current_a: +current.toFixed(2),
    power_w: +power.toFixed(2),
    energy_kwh: +energy.toFixed(4),
    level_cm: +level.toFixed(2),
    cost_cop: +cost.toFixed(2),
  };

  const telemetry = [...s.telemetry, item].slice(-1800);
  const health = nodes.map((n) => {
    const online = Math.random() > 0.03;
    if (Math.random() < 0.03) reconnects += 1;
    return {
      nodo: n,
      online,
      uptime: `${Math.floor(rnd(96, 99.99))}%`,
      rssi: Math.round(rnd(-80, -40)),
      latency_ms: Math.round(rnd(50, 500)),
      reconnects,
      last_data: item.ts,
      gap_s: online ? 0 : Math.round(rnd(11, 25)),
    };
  });

  const alerts = [...s.alerts];
  const addAlert = (severity, desc, variable, value, threshold) => alerts.unshift({ severity, ts: item.ts, desc, variable, value, threshold, equipo: item.equipo });
  if (item.temp_c > s.thresholds.temp_max) addAlert('CRIT', 'Temperatura alta', 'temp_c', item.temp_c, s.thresholds.temp_max);
  if (item.current_a > s.thresholds.current_max) addAlert('WARN', 'Pico de corriente', 'current_a', item.current_a, s.thresholds.current_max);
  health.filter((h) => h.gap_s > s.thresholds.gap_max_s).forEach((h) => addAlert('WARN', 'Gap de datos', 'gap_s', h.gap_s, s.thresholds.gap_max_s));

  store.patch({ telemetry, health, alerts: alerts.slice(0, 200), online: true });
}

export function startSimulator() {
  if (interval) return;
  interval = setInterval(tick, 2000);
  for (let i = 0; i < 120; i += 1) tick();
}
