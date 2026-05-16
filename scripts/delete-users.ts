#!/usr/bin/env bun
import { supabaseAdmin } from '../src/integrations/supabase/client.server';

type Args = {
  emails?: string;
  domain?: string;
  confirm?: boolean;
  dryRun?: boolean;
};

function parseArgs(): Args {
  const argv = process.argv.slice(2);
  const out: any = { dryRun: true };
  for (const arg of argv) {
    if (arg.startsWith('--emails=')) out.emails = arg.split('=')[1];
    if (arg.startsWith('--domain=')) out.domain = arg.split('=')[1];
    if (arg === '--confirm') out.confirm = true;
    if (arg === '--no-dry-run') out.dryRun = false;
  }
  // if --confirm provided, run for real
  if (out.confirm) out.dryRun = false;
  return out;
}

async function listUsers() {
  const { data, error } = await supabaseAdmin.auth.admin.listUsers();
  if (error) throw error;
  return data.users || [];
}

async function main() {
  const args = parseArgs();

  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    console.error('Please set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in your environment.');
    process.exit(2);
  }

  console.log('Fetching users from Supabase (admin)...');
  const users = await listUsers();

  const filterEmails = args.emails ? args.emails.split(',').map((s) => s.trim().toLowerCase()) : null;
  const domain = args.domain?.toLowerCase() ?? null;

  const matched = users.filter((u: any) => {
    const email = (u.email || '').toLowerCase();
    if (filterEmails && filterEmails.includes(email)) return true;
    if (domain && email.endsWith(`@${domain}`)) return true;
    return false;
  });

  if (matched.length === 0) {
    console.log('No matching users found.');
    process.exit(0);
  }

  console.log(`Found ${matched.length} user(s) matching your criteria:`);
  matched.forEach((u: any) => console.log(`- ${u.id}  ${u.email}  created: ${u.created_at}`));

  if (args.dryRun) {
    console.log('\nDry-run mode: no deletions will be performed. Run with --confirm to delete.');
    process.exit(0);
  }

  console.log('\nProceeding to delete matched users and related data...');

  // Tables to clean that reference user_id
  const userTables = [
    'sessions',
    'speech_analysis_metrics',
    'streaks',
    'user_achievements',
    'exercise_progress',
    'recommended_exercises',
    'daily_challenge_progress',
    'parent_child_analytics',
    'match_events',
  ];

  for (const u of matched) {
    const userId = u.id;
    console.log(`\n-- Deleting data for ${userId} <${u.email}>`);
    for (const table of userTables) {
      try {
        const { error } = await supabaseAdmin.from(table).delete().eq('user_id', userId);
        if (error) console.warn(`  • ${table}:`, error.message || error);
        else console.log(`  • ${table}: rows deleted (if any)`);
      } catch (err: any) {
        console.warn(`  • ${table} error:`, err?.message ?? err);
      }
    }

    // Delete profile row if exists
    try {
      const { error } = await supabaseAdmin.from('profiles').delete().eq('id', userId);
      if (error) console.warn('  • profiles:', error.message || error);
      else console.log('  • profiles: deleted (if existed)');
    } catch (err: any) {
      console.warn('  • profiles error:', err?.message ?? err);
    }

    // Finally delete auth user
    try {
      const { error } = await supabaseAdmin.auth.admin.deleteUser(userId);
      if (error) console.warn('  • auth.deleteUser:', error.message || error);
      else console.log('  • auth: user deleted');
    } catch (err: any) {
      console.warn('  • auth.deleteUser error:', err?.message ?? err);
    }
  }

  console.log('\nDone.');
}

main().catch((err) => {
  console.error('Fatal error:', err.message ?? err);
  process.exit(1);
});
