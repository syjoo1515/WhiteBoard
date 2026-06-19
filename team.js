/* ===================================================
   team.js — 화이트보드 생성/조회, 팀원 등록/삭제/조회
   =================================================== */

async function createWhiteboard(name) {
  const { data: { user } } = await _supabase.auth.getUser()
  const { error } = await _supabase
    .from('whiteboards')
    .insert({ name: name.trim(), created_by: user.id })
  if (error) throw error
}

async function loadMyWhiteboards() {
  const { data, error } = await _supabase
    .from('whiteboards')
    .select('*')
    .order('created_at', { ascending: false })
  if (error) throw error
  return data || []
}

async function addTeamMember(whiteboardId, email) {
  const { data: { user } } = await _supabase.auth.getUser()
  const { error } = await _supabase
    .from('team_members')
    .insert({ whiteboard_id: whiteboardId, email: email.trim().toLowerCase(), registered_by: user.id })
  if (error) {
    if (error.code === '23505') throw new Error('이미 등록된 이메일입니다.')
    throw error
  }
}

async function removeTeamMember(memberId) {
  const { error } = await _supabase
    .from('team_members')
    .delete()
    .eq('id', memberId)
  if (error) throw error
}

async function loadTeamMembers(whiteboardId) {
  const { data, error } = await _supabase
    .from('team_members')
    .select('*')
    .eq('whiteboard_id', whiteboardId)
    .order('registered_at', { ascending: true })
  if (error) throw error
  return data || []
}
