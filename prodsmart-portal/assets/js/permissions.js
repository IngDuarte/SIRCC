const acl = {
  login: ['guest', 'operario', 'cliente', 'admin'],
  operario: ['operario', 'admin'],
  cliente: ['cliente', 'admin'],
  admin: ['admin'],
  notfound: ['guest', 'operario', 'cliente', 'admin'],
};

export function canAccess(role, route) {
  const r = role || 'guest';
  return (acl[route] || acl.notfound).includes(r);
}

export function menuByRole(role) {
  if (role === 'admin') return ['operario', 'cliente', 'admin'];
  if (role === 'operario') return ['operario'];
  if (role === 'cliente') return ['cliente'];
  return ['login'];
}
