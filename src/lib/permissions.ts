import type { UserRole } from '../types/unnati';

export type Permission =
  | 'merchant:read'
  | 'merchant:edit_profile'
  | 'shops:manage'
  | 'qr:create'
  | 'qr:edit'
  | 'qr:archive'
  | 'leads:read'
  | 'leads:update'
  | 'leads:export'
  | 'offers:manage'
  | 'offers:redeem'
  | 'loyalty:manage'
  | 'loyalty:stamp'
  | 'team:manage'
  | 'billing:manage'
  | 'admin:access'
  | 'admin:merchants'
  | 'admin:templates'
  | 'admin:plans'
  | 'admin:payments'
  | 'admin:audit'
  | 'admin:settings';

const ROLE_PERMISSIONS: Record<UserRole, Permission[]> = {
  public: [],
  customer: [],
  merchant_staff: [
    'merchant:read',
    'leads:read',
    'leads:update',
    'offers:redeem',
    'loyalty:stamp',
  ],
  merchant_manager: [
    'merchant:read',
    'shops:manage',
    'qr:create',
    'qr:edit',
    'leads:read',
    'leads:update',
    'leads:export',
    'offers:manage',
    'offers:redeem',
    'loyalty:manage',
    'loyalty:stamp',
  ],
  merchant_owner: [
    'merchant:read',
    'merchant:edit_profile',
    'shops:manage',
    'qr:create',
    'qr:edit',
    'qr:archive',
    'leads:read',
    'leads:update',
    'leads:export',
    'offers:manage',
    'offers:redeem',
    'loyalty:manage',
    'loyalty:stamp',
    'team:manage',
    'billing:manage',
  ],
  platform_support: [
    'admin:access',
    'admin:merchants',
    'admin:audit',
  ],
  super_admin: [
    'merchant:read',
    'merchant:edit_profile',
    'shops:manage',
    'qr:create',
    'qr:edit',
    'qr:archive',
    'leads:read',
    'leads:update',
    'leads:export',
    'offers:manage',
    'offers:redeem',
    'loyalty:manage',
    'loyalty:stamp',
    'team:manage',
    'billing:manage',
    'admin:access',
    'admin:merchants',
    'admin:templates',
    'admin:plans',
    'admin:payments',
    'admin:audit',
    'admin:settings',
  ],
};

export function hasPermission(role: UserRole, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role]?.includes(permission) ?? false;
}

export function canAccessMerchantPortal(role: UserRole): boolean {
  return role === 'merchant_owner' || role === 'merchant_manager' || role === 'merchant_staff' || role === 'super_admin';
}

export function canAccessAdminPortal(role: UserRole): boolean {
  return role === 'super_admin' || role === 'platform_support';
}

export function getRoleLabel(role: UserRole): string {
  switch (role) {
    case 'merchant_owner': return 'Merchant Owner';
    case 'merchant_manager': return 'Manager';
    case 'merchant_staff': return 'Staff';
    case 'platform_support': return 'Platform Support';
    case 'super_admin': return 'Super Admin';
    case 'customer': return 'Customer';
    default: return 'Visitor';
  }
}

export const ADMIN_EMAILS = ['admin@unnati.app', 'jeetendrakulkarni1@gmail.com'] as const;

export function isAdminEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  const normalized = email.trim().toLowerCase();
  return (ADMIN_EMAILS as readonly string[]).includes(normalized);
}
