import crypto from 'node:crypto';
import dotenv from 'dotenv';
import { createInitialSuperAdminInSheets, isAdminSheetsConfigured } from '../api/_lib/google-sheets-admin.js';

dotenv.config({ path: '.env.local', quiet: true });
dotenv.config({ path: '.env', override: true, quiet: true });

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
  if (!isAdminSheetsConfigured()) {
    console.error(
      'Missing Google Sheets configuration: set GOOGLE_SCRIPT_URL or (GOOGLE_SHEETS_SPREADSHEET_ID + GOOGLE_SERVICE_ACCOUNT_EMAIL + GOOGLE_PRIVATE_KEY).'
    );
    process.exit(1);
  }

  const argIdx = process.argv.indexOf('--username');
  const username =
    (argIdx !== -1 && process.argv[argIdx + 1]) ||
    process.env.INITIAL_SUPER_ADMIN_USERNAME ||
    'pm_superadmin';

  const password = generateStrongPassword(20);
  const created = await createInitialSuperAdminInSheets({
    username,
    password,
    createdBy: 'provision-sheets-super-admin.mjs',
  });

  console.log('=== INITIAL SUPER_ADMIN PROVISIONED IN Admin_Users ===');
  console.log(`Admin ID : ${created.adminId}`);
  console.log(`Username : ${created.username}`);
  console.log(`Password : ${password}`);
  console.log('Save this password now; only the salted scrypt hash is stored.');
}

main().catch((err) => {
  console.error('Provisioning failed:', err.message || err);
  process.exit(1);
});
