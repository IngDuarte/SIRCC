const listeners = new Set();

const state = {
  user: null,
  route: 'login',
  telemetry: [],
  alerts: [],
  events: [{ ts: new Date().toISOString(), type: 'Inicio turno', detail: 'Sistema inicializado' }],
  audit: [],
  thresholds: { temp_max: 80, current_max: 12, level_min: 10, gap_max_s: 10, tariff_cop: 900 },
  health: [],
  online: true,
};

export const store = {
  getState: () => state,
  patch: (partial) => {
    Object.assign(state, partial);
    listeners.forEach((fn) => fn(state));
  },
  subscribe: (fn) => (listeners.add(fn), () => listeners.delete(fn)),
};
