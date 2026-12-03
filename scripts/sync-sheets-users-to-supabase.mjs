import crypto from 'node:crypto';
import dotenv from 'dotenv';
import { isAdminSheetsConfigured, listAdminUsersFromSheets } from '../api/_lib/google-sheets-admin.js';
import { hashPasswordSecure } from '../api/_lib/password.js';
import { isSupabaseConfigured, sbInsert, sbSelect } from '../api/_lib/supabase-admin.js';

dotenv.config({ path: '.env.local', quiet: true });
dotenv.config({ path: '.env', override: true, quiet: true });

const applyChanges = process.argv.includes('--apply');

async function main() {
  if (!isSupabaseConfigured()) {
    console.error('SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be configured.');
    process.exit(1);
  }
  if (!isAdminSheetsConfigured()) {
    console.error('GOOGLE_SCRIPT_URL is not configured.');
    process.exit(1);
  }

  const admins = await listAdminUsersFromSheets();
  const existingRes = await sbSelect('platform_users', '?select=id,user_id,email,role,updated_at&limit=1000');
  if (!existingRes.ok) {
    console.error('Unable to query Supabase platform_users (ensure migrations 20261202000000 & 20261203000000 are applied).');
    process.exit(1);
  }

  const existingByUserId = new Map();
  for (const row of existingRes.data || []) {
    existingByUserId.set(String(row.user_id || '').trim().toLowerCase(), row);
  }

  const report = {
    mode: applyChanges ? 'APPLY' : 'DRY_RUN',
    totalSheetAdmins: admins.length,
    matchedExisting: [],
    toInsert: [],
    inserted: [],
    errors: [],
  };

  for (const adm of admins) {
    const uid = String(adm.username || adm.user_id || '').trim();
    if (!uid) continue;
    if (existingByUserId.has(uid.toLowerCase())) {
      report.matchedExisting.push(uid);
      continue;
    }

    report.toInsert.push({ user_id: uid, role: adm.role || 'ADMIN' });
    if (applyChanges) {
      // Never migrate legacy hashes blindly; assign a random unguessable placeholder hash
      // until the admin resets/sets a Supabase password or signs in via Admin_Users.
      const randomSecret = crypto.randomBytes(24).toString('hex');
      const placeholderHash = await hashPasswordSecure(randomSecret);
      const ins = await sbInsert('platform_users', {
        user_id: uid,
        email: `${uid}@admin.profitmachines.local`,
        full_name: uid,
        role: adm.role || 'ADMIN',
        account_status:
          String(adm.status || '').trim().toUpperCase() === 'ACTIVE' ? 'Active' : 'Suspended',
        email_verified: true,
        password_hash: placeholderHash,
        auth_provider: 'google_sheets_sync',
        last_login_at: adm.last_login || null,
      });
      if (ins.ok) {
        report.inserted.push(uid);
      } else {
        report.errors.push({ user_id: uid, error: ins.error || 'Insert failed' });
      }
    }
  }

  console.log('=== PROFITMACHINES SHEETS -> SUPABASE SAFE SYNC REPORT ===');
  console.log(JSON.stringify(report, null, 2));
}

main().catch((err) => {
  console.error('Sync failed:', err?.message || err);
  process.exit(1);
});
