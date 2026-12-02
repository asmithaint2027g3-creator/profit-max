import crypto from 'node:crypto';
import dotenv from 'dotenv';
import { GoogleSpreadsheet } from 'google-spreadsheet';
import { JWT } from 'google-auth-library';
import { promisify } from 'node:util';

dotenv.config({ path: '.env.local' });
dotenv.config({ path: '.env' });

const scryptAsync = promisify(crypto.scrypt);
const ADMIN_USERS_TITLE = 'Admin_Users';
const HEADERS = [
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

function generateStrongPassword(length = 20) {
  const charset = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%^&*_-';
  const bytes = crypto.randomBytes(length);
  let out = '';
  for (let i = 0; i < length; i++) {
    out += charset[bytes[i] % charset.length];
  }
  return out;
}

async function main() {
  const spreadsheetId = (
    process.env.GOOGLE_SHEETS_SPREADSHEET_ID ||
    process.env.TRAFFIC_ANALYSIS_SPREADSHEET_ID ||
    ''
  ).trim();
  const clientEmail = (process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL || '').trim();
  const privateKey = (process.env.GOOGLE_PRIVATE_KEY || '').replace(/\\n/g, '\n').trim();

  if (!spreadsheetId || !clientEmail || !privateKey) {
    console.error(
      'Missing required env vars: GOOGLE_SHEETS_SPREADSHEET_ID (or TRAFFIC_ANALYSIS_SPREADSHEET_ID), GOOGLE_SERVICE_ACCOUNT_EMAIL, GOOGLE_PRIVATE_KEY'
    );
    process.exit(1);
  }

  const argIdx = process.argv.indexOf('--username');
  const username =
    (argIdx !== -1 && process.argv[argIdx + 1]) ||
    process.env.INITIAL_SUPER_ADMIN_USERNAME ||
    'pm_superadmin';

  const auth = new JWT({
    email: clientEmail,
    key: privateKey,
    scopes: ['https://www.googleapis.com/auth/spreadsheets'],
  });

  const doc = new GoogleSpreadsheet(spreadsheetId, auth);
  await doc.loadInfo();

  let sheet = doc.sheetsByTitle[ADMIN_USERS_TITLE];
  if (!sheet) {
    sheet = await doc.addSheet({ title: ADMIN_USERS_TITLE, headerValues: HEADERS });
  } else {
    await sheet.loadHeaderRow().catch(async () => {
      await sheet.setHeaderRow(HEADERS);
    });
  }

  const rows = await sheet.getRows();
  const existing = rows.find(
    (r) => String(r.get('role') || '').trim().toUpperCase() === 'SUPER_ADMIN'
  );
  if (existing) {
    console.error('SUPER_ADMIN already exists in Admin_Users. Aborting.');
    process.exit(1);
  }

  const password = generateStrongPassword(20);
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = await scryptAsync(password, salt, 64, { N: 16384, r: 8, p: 1 });
  const hash = Buffer.from(derived).toString('hex');
  const now = new Date().toISOString();
  const adminId = `PM-ADM-${Date.now()}`;

  await sheet.addRow({
    admin_id: adminId,
    username,
    password_hash: hash,
    password_salt: salt,
    role: 'SUPER_ADMIN',
    status: 'ACTIVE',
    created_at: now,
    updated_at: now,
    last_login: '',
    created_by: 'provision-sheets-super-admin.mjs',
  });

  console.log('=== INITIAL SUPER_ADMIN PROVISIONED IN Admin_Users ===');
  console.log(`Admin ID : ${adminId}`);
  console.log(`Username : ${username}`);
  console.log(`Password : ${password}`);
  console.log('Save this password now; only the salted scrypt hash is stored.');
}

main().catch((err) => {
  console.error('Provisioning failed:', err.message || err);
  process.exit(1);
});
