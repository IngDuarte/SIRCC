import { store } from './store.js';

const USE_REAL_API = false;

async function adapter(url, fallback) {
  if (!USE_REAL_API) return fallback();
  const res = await fetch(url);
  if (!res.ok) throw new Error('Error API');
  return res.json();
}

export const api = {
  getRealtimeTelemetry: (scope = {}) => adapter('/api/operacion/realtime', () => {
    const mins = +(scope.range || 60);
    const since = Date.now() - mins * 60_000;
    return store.getState().telemetry.filter((t) => new Date(t.ts).getTime() >= since);
  }),
  getKpis: (scope = {}) => adapter('/api/cliente/resumen', () => {
    const list = store.getState().telemetry;
    const last = list[list.length - 1] || {};
    const prev = list[list.length - 2] || last;
    const daily = list.slice(-720);
    const consumo = daily.reduce((a, x) => a + x.power_w, 0) / 1000 / 30;
    const costo = daily.reduce((a, x) => a + x.cost_cop, 0) / Math.max(daily.length, 1);
    const within = daily.filter((x) => x.temp_c <= store.getState().thresholds.temp_max).length;
    return {
      last,
      prev,
      consumo_diario: +consumo.toFixed(2),
      costo_diario: +costo.toFixed(2),
      eficiencia: +(consumo / 24).toFixed(3),
      cumplimiento: +((within / Math.max(daily.length, 1)) * 100).toFixed(1),
    };
  }),
  getHealth: () => adapter('/api/admin/health', () => store.getState().health),
  updateThresholds: (payload) => adapter('/api/admin/config', () => {
    const thresholds = { ...store.getState().thresholds, ...payload };
    store.patch({ thresholds });
    return thresholds;
  }),
};
