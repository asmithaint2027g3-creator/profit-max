import { GoogleSpreadsheet } from 'google-spreadsheet';
import { JWT } from 'google-auth-library';
import { hashPasswordWithSalt, verifyPasswordWithSalt } from './password.js';
import { normalizeRole, PlatformRole } from './rbac.js';

export const ADMIN_USERS_SHEET_TITLE = 'Admin_Users';
export const ADMIN_USERS_HEADERS = [
  'admin_id',
  'username',
  'password_hash',
  'password_salt',
  'role',
  'status',
  'created_at',
  'updated_at',
  'last_login',
  'created_by',
];

export interface AdminSheetConfig {
  spreadsheetId: string;
  clientEmail: string;
  privateKey: string;
}

export function getAdminSheetsConfig(): AdminSheetConfig | null {
  const spreadsheetId = (
    process.env.GOOGLE_SHEETS_SPREADSHEET_ID ||
    process.env.TRAFFIC_ANALYSIS_SPREADSHEET_ID ||
    ''
  ).trim();
  const clientEmail = (process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL || '').trim();
  const privateKey = (process.env.GOOGLE_PRIVATE_KEY || '').replace(/\\n/g, '\n').trim();

  if (!spreadsheetId || !clientEmail || !privateKey) {
    return null;
  }
  return { spreadsheetId, clientEmail, privateKey };
}

export function isAdminSheetsConfigured(): boolean {
  return getAdminSheetsConfig() !== null;
}

async function getAdminSheet() {
  const cfg = getAdminSheetsConfig();
  if (!cfg) {
    throw new Error(
      'Google Sheets Admin_Users configuration missing (GOOGLE_SHEETS_SPREADSHEET_ID, GOOGLE_SERVICE_ACCOUNT_EMAIL, GOOGLE_PRIVATE_KEY).'
    );
  }

  const serviceAccountAuth = new JWT({
    email: cfg.clientEmail,
    key: cfg.privateKey,
    scopes: ['https://www.googleapis.com/auth/spreadsheets'],
  });

  const doc = new GoogleSpreadsheet(cfg.spreadsheetId, serviceAccountAuth);
  await doc.loadInfo();

  let sheet = doc.sheetsByTitle[ADMIN_USERS_SHEET_TITLE];
  if (!sheet) {
    sheet = await doc.addSheet({
      title: ADMIN_USERS_SHEET_TITLE,
      headerValues: ADMIN_USERS_HEADERS,
    });
  } else {
    await sheet.loadHeaderRow().catch(async () => {
      await sheet.setHeaderRow(ADMIN_USERS_HEADERS);
    });
  }
  return sheet;
}

export async function verifyAdminFromSheets(
  username: string,
  password: string
): Promise<{
  configured: boolean;
  found: boolean;
  valid: boolean;
  inactive?: boolean;
  admin?: {
    adminId: string;
    username: string;
    role: PlatformRole;
    status: string;
  };
}> {
  if (!isAdminSheetsConfigured()) {
    return { configured: false, found: false, valid: false };
  }

  const cleanUsername = username.trim().toLowerCase();
  const sheet = await getAdminSheet();
  const rows = await sheet.getRows();

  const match = rows.find(
    (r) => String(r.get('username') || '').trim().toLowerCase() === cleanUsername
  );

  if (!match) {
    return { configured: true, found: false, valid: false };
  }

  const status = String(match.get('status') || '').trim().toUpperCase();
  if (status !== 'ACTIVE') {
    return { configured: true, found: true, valid: false, inactive: true };
  }

  const storedHash = String(match.get('password_hash') || '').trim();
  const storedSalt = String(match.get('password_salt') || '').trim();
  const passwordValid = await verifyPasswordWithSalt(password, storedSalt, storedHash);

  if (!passwordValid) {
    return { configured: true, found: true, valid: false };
  }

  const now = new Date().toISOString();
  match.set('last_login', now);
  match.set('updated_at', now);
  await match.save().catch(() => {});

  const role = normalizeRole(String(match.get('role') || 'USER'));

  return {
    configured: true,
    found: true,
    valid: true,
    admin: {
      adminId: String(match.get('admin_id') || ''),
      username: String(match.get('username') || cleanUsername),
      role,
      status,
    },
  };
}

export async function listAdminUsersFromSheets(): Promise<
  Array<{
    id: string;
    user_id: string;
    email: string;
    full_name: string;
    company: string;
    role: string;
    account_status: string;
    last_login_at: string | null;
    created_at: string;
  }>
> {
  if (!isAdminSheetsConfigured()) return [];

  const sheet = await getAdminSheet();
  const rows = await sheet.getRows();
  return rows.map((r) => ({
    id: String(r.get('admin_id') || ''),
    user_id: String(r.get('username') || ''),
    email: String(r.get('username') || ''),
    full_name: String(r.get('username') || ''),
    company: 'ProfitMachines Admin',
    role: normalizeRole(String(r.get('role') || 'ADMIN')),
    account_status:
      String(r.get('status') || 'ACTIVE').toUpperCase() === 'ACTIVE' ? 'Active' : 'Suspended',
    last_login_at: String(r.get('last_login') || '') || null,
    created_at: String(r.get('created_at') || new Date().toISOString()),
  }));
}

export async function createInitialSuperAdminInSheets(params: {
  username: string;
  password: string;
  createdBy?: string;
}): Promise<{ adminId: string; username: string; role: 'SUPER_ADMIN' }> {
  const sheet = await getAdminSheet();
  const rows = await sheet.getRows();

  const existingSuper = rows.find(
    (r) => String(r.get('role') || '').trim().toUpperCase() === 'SUPER_ADMIN'
  );
  if (existingSuper) {
    throw new Error('A SUPER_ADMIN already exists in Admin_Users.');
  }

  const cleanUsername = params.username.trim();
  const { salt, hash } = await hashPasswordWithSalt(params.password);
  const now = new Date().toISOString();
  const adminId = `PM-ADM-${Date.now()}`;

  await sheet.addRow({
    admin_id: adminId,
    username: cleanUsername,
    password_hash: hash,
    password_salt: salt,
    role: 'SUPER_ADMIN',
    status: 'ACTIVE',
    created_at: now,
    updated_at: now,
    last_login: '',
    created_by: params.createdBy || 'initial_provision_script',
  });

  return { adminId, username: cleanUsername, role: 'SUPER_ADMIN' };
}
