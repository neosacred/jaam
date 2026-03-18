/* ============================================================
   JAAM — Shared Configuration
   Edit this file to update credentials across the entire app.
   ============================================================ */

const SUPABASE_URL     = 'https://duozgwtbuthwzvedljcd.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImR1b3pnd3RidXRod3p2ZWRsamNkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzEzNTM2NzMsImV4cCI6MjA4NjkyOTY3M30.gctwfy6txAoN0tPJrRP_jn1r3ckIHldSyKMrODtpzZs';
const ADMIN_EMAILS     = ['neo.sagrado@yahoo.com', 'jaamksa@gmail.com'];

/* ── Timezone ──────────────────────────────────────────────── */
// All event dates are stored in UTC. This offset corrects display
// and expiry logic for Saudi Arabia (UTC+3).
const LOCAL_TZ_OFFSET_HOURS = 3;

/* ── Shared utilities ──────────────────────────────────────── */

/** HTML-escape a value safely */
function esc(s) {
  return String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
}

/** Capitalise first letter */
function cap(s) {
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
}

/** Sign out and redirect to login */
function doLogout() {
  var client = window._jaamSb || null;
  if (client) {
    client.auth.signOut().then(function() { window.location.href = 'jaam-login.html'; });
  } else {
    window.location.href = 'jaam-login.html';
  }
}

/**
 * Initialise a Supabase client and store it on window._jaamSb.
 * Returns the client, or null if it fails.
 */
function initSupabase() {
  try {
    var client = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    window._jaamSb = client;
    return client;
  } catch(e) {
    console.error('[JAAM] Supabase init failed:', e);
    return null;
  }
}

/**
 * Show a toast notification.
 * Requires a <div class="toast" id="toast"></div> in the page
 * and the shared toast CSS (included in jaam-config.css or inline).
 * @param {string} msg
 * @param {'success'|'error'|'warn'|''} type
 * @param {number} [duration=3500]
 */
function showToast(msg, type, duration) {
  var t = document.getElementById('toast');
  if (!t) {
    // Fallback: create a toast element if not present
    t = document.createElement('div');
    t.id = 'toast';
    t.style.cssText = [
      'position:fixed;bottom:32px;right:32px;z-index:9000',
      'background:#141418;border:1px solid rgba(240,240,240,0.15)',
      'border-left:3px solid #FF7A2F;padding:14px 20px',
      'font-family:"Share Tech Mono",monospace;font-size:12px',
      'letter-spacing:0.08em;color:#fff;max-width:340px',
      'animation:slideIn 0.3s ease;display:none'
    ].join(';');
    document.body.appendChild(t);
  }
  clearTimeout(t._timer);
  t.textContent = msg;
  t.className = 'toast show' + (type ? ' ' + type : '');
  t.style.display = 'block';
  t._timer = setTimeout(function() {
    t.classList.remove('show');
    t.style.display = 'none';
  }, duration || 3500);
}

/**
 * Sanitise an email address into a safe storage path segment.
 * e.g. "john.doe@gmail.com" → "john_doe_gmail_com"
 */
function emailToPath(email) {
  return (email || '').toLowerCase().replace(/@/g, '_').replace(/\./g, '_').replace(/[^a-z0-9_]/g, '');
}

/**
 * Check whether a ticket/booking is expired, accounting for
 * a grace period after the event ends.
 * @param {object} booking  A bookings row (may have .expiry_at or .events.event_date)
 * @param {number} [graceHours=3]
 */
function isTicketExpired(booking, graceHours) {
  var grace = (graceHours === undefined ? 3 : graceHours);
  var raw = (booking && booking.expiry_at) ||
            (booking && booking.events && booking.events.event_date) || null;
  if (!raw) return false;
  // Parse date string safely with timezone awareness
  var base = parseDateLocal(raw);
  if (!base || isNaN(base)) return false;
  var expiry = new Date(base.getTime() + grace * 3600000);
  return Date.now() > expiry.getTime();
}

/**
 * Parse a date string that may be date-only (YYYY-MM-DD) or full ISO.
 * Date-only strings are treated as LOCAL midnight (not UTC midnight)
 * to avoid "expired 3 hrs early" in UTC+3.
 */
function parseDateLocal(raw) {
  if (!raw) return null;
  // Full ISO with time component — let the browser parse normally
  if (/T|\s\d\d:\d\d/.test(raw)) return new Date(raw);
  // Date-only "YYYY-MM-DD" — parse as local midnight
  var parts = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (parts) return new Date(+parts[1], +parts[2]-1, +parts[3], 0, 0, 0);
  return new Date(raw);
}

/**
 * Format a date/datetime string for display.
 * @param {string} raw
 * @param {object} [opts]  Intl.DateTimeFormat options
 */
function formatDate(raw, opts) {
  var d = parseDateLocal(raw);
  if (!d || isNaN(d)) return '—';
  return d.toLocaleDateString('en-US', opts || { year:'numeric', month:'long', day:'numeric' });
}
