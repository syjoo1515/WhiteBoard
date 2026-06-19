/* ===================================================
   auth.js — Supabase Auth 연동 (로그인, 로그아웃, 세션 관리)
   =================================================== */

async function signUpWithEmail(email, password) {
  const { error } = await _supabase.auth.signUp({ email, password })
  if (error) throw error
}

async function signInWithEmail(email, password) {
  const { error } = await _supabase.auth.signInWithPassword({ email, password })
  if (error) throw error
}

async function signInWithGitHub() {
  const { error } = await _supabase.auth.signInWithOAuth({
    provider: 'github',
    options: { redirectTo: window.location.href }
  })
  if (error) throw error
}

async function signOut() {
  const { error } = await _supabase.auth.signOut()
  if (error) throw error
}

async function getSession() {
  const { data, error } = await _supabase.auth.getSession()
  if (error) throw error
  return data.session
}

function onAuthStateChange(callback) {
  _supabase.auth.onAuthStateChange((event, session) => {
    callback(event, session)
  })
}
