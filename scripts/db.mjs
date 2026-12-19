// Setup and maintenance for the Found47 Supabase project. Needs SUPABASE_DB_URL
// (and OWNER_EMAIL for setup) in .env.local, which git ignores.
//
//   node scripts/db.mjs setup                       create/refresh tables, rules, storage
//   node scripts/db.mjs status                      row counts and team
//   node scripts/db.mjs make-owner <email>          promote an existing account to owner
//   node scripts/db.mjs test-user <email> <password> <role>   confirmed account for testing
//   node scripts/db.mjs delete-user <email>         remove an account (e.g. the test user)
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import pg from 'pg'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

function loadEnv(file) {
  const p = path.join(root, file)
  if (!fs.existsSync(p)) return
  for (const line of fs.readFileSync(p, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/)
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '')
  }
}
loadEnv('.env.local')
loadEnv('.env')

const { SUPABASE_DB_URL, OWNER_EMAIL, NEXT_PUBLIC_SUPABASE_URL: URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: KEY } = process.env
if (!SUPABASE_DB_URL) {
  console.error('Missing SUPABASE_DB_URL in .env.local')
  process.exit(1)
}

const client = new pg.Client({ connectionString: SUPABASE_DB_URL, ssl: { rejectUnauthorized: false } })
await client.connect()
const q = (sql, params) => client.query(sql, params)
const [cmd, ...args] = process.argv.slice(2)

try {
  if (cmd === 'setup') {
    await q(fs.readFileSync(path.join(root, 'supabase', 'setup.sql'), 'utf8'))
    if (OWNER_EMAIL) {
      await q(`insert into public.app_config (key, value) values ('owner_email', $1)
               on conflict (key) do update set value = excluded.value`, [OWNER_EMAIL])
      // If the owner already has an account, make sure it holds the owner role
      await q(`update public.profiles set role = 'owner' where lower(email) = lower($1)`, [OWNER_EMAIL])
    }
    console.log('Setup complete.', OWNER_EMAIL ? 'Owner email configured.' : 'No OWNER_EMAIL set.')
  } else if (cmd === 'status') {
    const tables = ['profiles', 'site_draft', 'site_versions', 'media', 'bookings', 'booking_notes', 'reminders', 'blocked_dates']
    for (const t of tables) {
      const { rows } = await q(`select count(*)::int as n from public.${t}`)
      console.log(t.padEnd(14), rows[0].n)
    }
    const { rows } = await q('select email, role from public.profiles order by created_at')
    console.log('team:', rows.map((r) => `${r.email} (${r.role ?? 'pending'})`).join(', ') || 'none')
  } else if (cmd === 'make-owner') {
    const r = await q(`update public.profiles set role = 'owner' where lower(email) = lower($1)`, [args[0]])
    console.log(r.rowCount ? 'Done.' : 'No account with that email yet.')
  } else if (cmd === 'test-user') {
    const [email, password, role] = args
    if (!['owner', 'admin', 'editor', 'pending'].includes(role)) throw new Error('role must be owner, admin, editor or pending')
    const res = await fetch(`${URL}/auth/v1/signup`, {
      method: 'POST',
      headers: { apikey: KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    })
    if (!res.ok && res.status !== 422) throw new Error(`Sign-up failed: ${res.status} ${await res.text()}`)
    await q(`update auth.users set email_confirmed_at = coalesce(email_confirmed_at, now()) where lower(email) = lower($1)`, [email])
    await q(`update public.profiles set role = $2 where lower(email) = lower($1)`, [email, role === 'pending' ? null : role])
    console.log(`Test user ready: ${email} (${role})`)
  } else if (cmd === 'delete-user') {
    const r = await q('delete from auth.users where lower(email) = lower($1)', [args[0]])
    console.log(r.rowCount ? 'Deleted.' : 'No such user.')
  } else {
    console.log('Commands: setup | status | make-owner <email> | test-user <email> <password> <role> | delete-user <email>')
  }
} finally {
  await client.end()
}
