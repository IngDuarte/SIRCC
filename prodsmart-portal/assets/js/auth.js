const users = {
  operario01: { pass: 'prodsmart', role: 'operario', name: 'Operario Planta' },
  cliente01: { pass: 'prodsmart', role: 'cliente', name: 'Cliente DIMAR' },
  admin01: { pass: 'prodsmart', role: 'admin', name: 'Admin IoT' },
};

const KEY = 'prodsmart_auth';

export function login(username, password) {
  const user = users[username];
  if (!user || user.pass !== password) throw new Error('Credenciales inválidas');
  const session = { token: `demo-${Date.now()}`, role: user.role, username, name: user.name };
  localStorage.setItem(KEY, JSON.stringify(session));
  return session;
}

export function logout() {
  localStorage.removeItem(KEY);
}

export function getSession() {
  try { return JSON.parse(localStorage.getItem(KEY) || 'null'); }
  catch { return null; }
}
