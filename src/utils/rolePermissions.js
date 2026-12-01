/**
 * Centralized Role-Based Access Control (RBAC) configuration and helpers.
 *
 * Role permissions:
 * - Super Admin / Admin : Full access ('*')
 * - Sales Manager       : Customer, Sales
 * - Purchase Manager    : Vendors, Purchase, Inventory
 * - Floor Manager       : Inventory, Machine, Production (MO + Job Cards), Supply Chain, Calendar
 * - Operator            : Machine, Production (Job Cards only)
 * - Accountant          : Dashboard, Sales, Purchase, Accounting, Report
 */

export const ROLE_MODULES = {
  'super admin': ['*'],
  'admin': ['*'],
  'administrator': ['*'],
  'sales manager': ['customers', 'sales'],
  'purchase manager': ['vendors', 'purchase', 'inventory'],
  'floor manager': ['inventory', 'machine', 'production', 'supply_chain', 'calendar'],
  'operator': ['machine', 'production_jobs'],
  'accountant': ['dashboard', 'sales', 'purchase', 'accounting', 'report'],
};

const DEFAULT_ROUTE_ORDER = [
  { module: 'dashboard', path: '/' },
  { module: 'customers', path: '/customers' },
  { module: 'sales', path: '/sales' },
  { module: 'vendors', path: '/vendors' },
  { module: 'purchase', path: '/purchase' },
  { module: 'inventory', path: '/inventory' },
  { module: 'machine', path: '/machine' },
  { module: 'production_any', path: '/production' },
  { module: 'supply_chain', path: '/supply-chain' },
  { module: 'accounting', path: '/accounting' },
  { module: 'hrms', path: '/hrms' },
  { module: 'user_management', path: '/user-management' },
  { module: 'report', path: '/report' },
];

export function normalizeRoleName(role) {
  return String(role || '')
    .trim()
    .toLowerCase()
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ');
}

export function getUserRoles(user) {
  if (!user) return [];
  if (Array.isArray(user.roles) && user.roles.length > 0) {
    return user.roles.map(normalizeRoleName).filter(Boolean);
  }
  if (user.role) {
    return String(user.role)
      .split(',')
      .map(normalizeRoleName)
      .filter(Boolean);
  }
  return [];
}

export function getUserPermissions(user) {
  const roles = getUserRoles(user);
  const perms = new Set();

  for (const role of roles) {
    const allowed = ROLE_MODULES[role];
    if (Array.isArray(allowed)) {
      for (const mod of allowed) {
        perms.add(mod);
      }
    }
  }

  return perms;
}

export function hasModuleAccess(user, moduleKey) {
  if (!user) return false;
  const perms = getUserPermissions(user);
  if (perms.has('*')) return true;

  if (moduleKey === 'production_any') {
    return perms.has('production') || perms.has('production_jobs');
  }
  if (moduleKey === 'production_jobs') {
    return perms.has('production') || perms.has('production_jobs');
  }

  return perms.has(moduleKey);
}

export function isProductionJobOnly(user) {
  if (!user) return false;
  const perms = getUserPermissions(user);
  if (perms.has('*') || perms.has('production')) return false;
  return perms.has('production_jobs');
}

export function getDefaultRoute(user) {
  if (!user) return '/login';
  for (const entry of DEFAULT_ROUTE_ORDER) {
    if (hasModuleAccess(user, entry.module)) {
      return entry.path;
    }
  }
  return null;
}

export function canAccessPath(user, pathname) {
  if (!user || !pathname) return false;
  const p = String(pathname).toLowerCase();

  if (p === '/' || p === '') return hasModuleAccess(user, 'dashboard');
  if (p.startsWith('/customers')) return hasModuleAccess(user, 'customers');
  if (p.startsWith('/sales')) return hasModuleAccess(user, 'sales');
  if (p.startsWith('/vendors')) return hasModuleAccess(user, 'vendors');
  if (p.startsWith('/purchase')) return hasModuleAccess(user, 'purchase');
  if (p.startsWith('/inventory')) return hasModuleAccess(user, 'inventory');
  if (p.startsWith('/machine')) return hasModuleAccess(user, 'machine');
  if (p.startsWith('/production/manufacturing')) return hasModuleAccess(user, 'production');
  if (p.startsWith('/production')) return hasModuleAccess(user, 'production_any');
  if (p.startsWith('/supply-chain')) return hasModuleAccess(user, 'supply_chain');
  if (p.startsWith('/calendar')) return hasModuleAccess(user, 'calendar');
  if (p.startsWith('/user-management')) return hasModuleAccess(user, 'user_management');
  if (p.startsWith('/accounting')) return hasModuleAccess(user, 'accounting');
  if (p.startsWith('/hrms')) return hasModuleAccess(user, 'hrms');
  if (p.startsWith('/report')) return hasModuleAccess(user, 'report');

  return false;
}
