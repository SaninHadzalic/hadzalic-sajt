// === SUPABASE CLIENT ===
var _supa = null;
function getSupa() {
  if (!_supa && window.supabase) {
    _supa = window.supabase.createClient('https://wkgawfioizvaajiwqycg.supabase.co', 'sb_publishable_Ad6w7mUrq5u2arw-WL3N-A_-bxCqzon');
    _supa.auth.onAuthStateChange(function(event) {
      if (event === 'SIGNED_OUT') {
        hcCloseAdmin();
        if (typeof _profileUser !== 'undefined') _profileUser = null;
        if (typeof _authUser !== 'undefined') _authUser = null;
      }
    });
  }
  return _supa;
}

// Save admin settings to Supabase
async function saveSettingsToCloud(settings) {
  if (!(await hcIsAdmin())) throw new Error('Nema administratorskog pristupa.');
  var db = getSupa();
  if (!db) throw new Error('Veza nije dostupna.');
  var result = await db.from('admin_settings').upsert({ id: 1, settings: settings, updated_at: new Date().toISOString() }).select('id').single();
  if (result.error) throw result.error;
}

// Load admin settings from Supabase
async function loadSettingsFromCloud() {
  var db = getSupa();
  if (!db) return null;
  try {
    var result = await db.from('admin_settings').select('settings').eq('id', 1).single();
    if (result.error) throw result.error;
    if (result.data && result.data.settings) return result.data.settings;
  } catch(e) { console.log('Supabase load error:', e); }
  return null;
}

// Save referral code to Supabase
async function saveRefCodeToCloud(code) {
  var db = getSupa();
  if (!db) return;
  try {
    var result = await db.from('referral_codes').upsert({ code: code, created_at: new Date().toISOString() }, { onConflict: 'code', ignoreDuplicates: true });
    if (result.error) throw result.error;
  } catch(e) { console.log('Supabase ref error:', e); }
}

// Load referral codes from Supabase
async function loadRefCodesFromCloud() {
  var db = getSupa();
  if (!db) return null;
  try {
    var result = await db.from('referral_codes').select('code, created_at').order('created_at', { ascending: false });
    if (result.error) throw result.error;
    if (result.data) return result.data;
  } catch(e) { console.log('Supabase ref load error:', e); }
  return null;
}

// Increment visit counter in Supabase
async function incrementVisitCloud() {
  var db = getSupa();
  if (!db) return;
  var result = await db.rpc('increment_visits');
  if (result.error) console.warn('Visit increment failed:', result.error.message);
}

// Track service click in Supabase
async function trackSvcCloud(key) {
  var db = getSupa();
  if (!db) return;
  try {
    var result = await db.rpc('hc_increment_service_click', { service_key: key });
    if (result.error) throw result.error;
  } catch(e) { console.warn('Service click not saved:', e.message); }
}

// Load stats from Supabase
async function loadStatsFromCloud() {
  var db = getSupa();
  if (!db) return null;
  try {
    var r = await db.from('site_stats').select('visits, service_clicks').eq('id', 1).single();
    if (r.error) throw r.error;
    return r.data;
  } catch(e) { return null; }
}

// Only server-managed app_metadata grants admin UI access. Profiles.role is a customer label.
// Database RLS and RPC authorization must enforce the same rule independently.
async function hcIsAdmin() {
  try {
    var db = getSupa();
    if (!db) return false;
    var result = await db.auth.getUser();
    var user = result.data && result.data.user;
    return !result.error && !!user && ['admin', 'vlasnik'].includes((user.app_metadata || {}).role);
  } catch (_) { return false; }
}
function hcCloseAdmin() {
  var controls = document.getElementById('adminControls');
  if (controls) controls.style.display = 'none';
  var login = document.getElementById('adminLogin');
  if (login) login.style.display = 'block';
  sessionStorage.removeItem('adminAuth');
  if (typeof _allUsers !== 'undefined') _allUsers = [];
  ['adminUserList','adminReviewsList','adminGalleryList','adminCommentsList','blogAdminList'].forEach(function(id) {
    var element = document.getElementById(id);
    if (element) element.replaceChildren();
  });
}
async function hcRequireAdmin() {
  if (await hcIsAdmin()) return true;
  hcCloseAdmin();
  return false;
}
