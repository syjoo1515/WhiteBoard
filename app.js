/* ===================================================
   app.js — 앱 초기화, 화면 전환, 이벤트 바인딩
   =================================================== */

let currentUser = null
let currentWhiteboard = null
let currentCalYear = new Date().getFullYear()
let currentCalMonth = new Date().getMonth() + 1
let selectedEventDate = null

/* ===================================================
   화면 전환
   =================================================== */
function showScreen(screenName) {
  document.getElementById('auth-screen').classList.toggle('hidden', screenName !== 'auth')
  document.getElementById('app-screen').classList.toggle('hidden', screenName !== 'app')
}

function showMainTab(tabName) {
  document.querySelectorAll('[data-maintab]').forEach(btn => {
    const isActive = btn.dataset.maintab === tabName
    btn.classList.toggle('active', isActive)
    btn.setAttribute('aria-selected', isActive)
  })
  document.getElementById('calendar-section').classList.toggle('hidden', tabName !== 'calendar')
  document.getElementById('todo-section').classList.toggle('hidden', tabName !== 'todos')

  if (tabName === 'calendar') {
    renderCalendar(currentCalYear, currentCalMonth)
  } else if (tabName === 'todos') {
    renderTodoBoard()
  }
}

function showAuthTab(tabName) {
  document.querySelectorAll('[data-tab]').forEach(btn => {
    const isActive = btn.dataset.tab === tabName
    btn.classList.toggle('active', isActive)
    btn.setAttribute('aria-selected', isActive)
  })
  document.querySelectorAll('.tab-panel').forEach(panel => {
    panel.classList.toggle('active', panel.id === `tab-${tabName}`)
  })
}

/* ===================================================
   로딩/에러 UI
   =================================================== */
function showLoading(show) {
  document.getElementById('loading-overlay').classList.toggle('hidden', !show)
}

function showError(elementId, message) {
  const el = document.getElementById(elementId)
  if (el) el.textContent = message
}

function clearError(elementId) {
  const el = document.getElementById(elementId)
  if (el) el.textContent = ''
}

/* ===================================================
   앱 화면 초기화
   =================================================== */
async function initAppScreen(user) {
  currentUser = user
  document.getElementById('user-email').textContent = user.email

  showLoading(true)
  try {
    const whiteboards = await loadMyWhiteboards()
    renderWhiteboardList(whiteboards)
  } catch (err) {
    showError('wb-error', '화이트보드 목록을 불러오지 못했습니다.')
  } finally {
    showLoading(false)
  }

  showScreen('app')
}

/* ===================================================
   화이트보드 목록 렌더링
   =================================================== */
function renderWhiteboardList(whiteboards) {
  const list = document.getElementById('whiteboard-list')
  list.innerHTML = ''

  if (whiteboards.length === 0) {
    list.innerHTML = '<li style="font-size:12px;color:var(--color-text-muted);padding:8px">화이트보드가 없습니다</li>'
    return
  }

  whiteboards.forEach(wb => {
    const li = document.createElement('li')
    li.className = 'whiteboard-item'
    li.dataset.id = wb.id
    li.textContent = wb.name
    li.addEventListener('click', () => selectWhiteboard(wb))
    list.appendChild(li)
  })
}

async function selectWhiteboard(wb) {
  currentWhiteboard = wb

  document.querySelectorAll('.whiteboard-item').forEach(item => {
    item.classList.toggle('active', item.dataset.id === wb.id)
  })

  document.getElementById('no-whiteboard').classList.add('hidden')
  document.getElementById('wb-content').classList.remove('hidden')
  document.getElementById('wb-current-name').textContent = wb.name

  const isManager = wb.created_by === currentUser.id
  const teamPanel = document.getElementById('team-panel')
  teamPanel.classList.toggle('hidden', !isManager)

  if (isManager) {
    const members = await loadTeamMembers(wb.id)
    renderMemberList(members)
  }

  unsubscribeAll()
  subscribeWhiteboard(wb.id, {
    onCalendarChange: () => renderCalendar(currentCalYear, currentCalMonth),
    onTodoChange: () => renderTodoBoard(),
    onMemberChange: async () => {
      if (isManager) {
        const members = await loadTeamMembers(wb.id)
        renderMemberList(members)
      }
    }
  })

  showMainTab('calendar')
}

function renderMemberList(members) {
  const list = document.getElementById('member-list')
  list.innerHTML = ''

  if (members.length === 0) {
    list.innerHTML = '<li style="font-size:12px;color:var(--color-text-muted);padding:4px">등록된 팀원이 없습니다</li>'
    return
  }

  members.forEach(m => {
    const li = document.createElement('li')
    li.className = 'member-item'
    li.innerHTML = `
      <span class="member-item-email" title="${m.email}">${m.email}</span>
      <button class="btn btn-icon" aria-label="${m.email} 팀원 삭제" data-id="${m.id}">✕</button>
    `
    li.querySelector('button').addEventListener('click', async () => {
      try {
        await removeTeamMember(m.id)
        const members = await loadTeamMembers(currentWhiteboard.id)
        renderMemberList(members)
      } catch {
        showError('member-error', '팀원 삭제에 실패했습니다.')
      }
    })
    list.appendChild(li)
  })
}

/* ===================================================
   이벤트 바인딩 — 인증
   =================================================== */
function bindAuthEvents() {
  // 탭 전환
  document.querySelectorAll('[data-tab]').forEach(btn => {
    btn.addEventListener('click', () => showAuthTab(btn.dataset.tab))
  })

  // 이메일 로그인
  document.getElementById('login-form').addEventListener('submit', async e => {
    e.preventDefault()
    clearError('login-error')
    const email = document.getElementById('login-email').value.trim()
    const password = document.getElementById('login-password').value
    showLoading(true)
    try {
      await signInWithEmail(email, password)
    } catch (err) {
      showError('login-error', err.message || '로그인에 실패했습니다.')
    } finally {
      showLoading(false)
    }
  })

  // 회원가입
  document.getElementById('signup-form').addEventListener('submit', async e => {
    e.preventDefault()
    clearError('signup-error')
    showError('signup-success', '')
    const email = document.getElementById('signup-email').value.trim()
    const password = document.getElementById('signup-password').value
    if (password.length < 6) {
      showError('signup-error', '비밀번호는 6자 이상이어야 합니다.')
      return
    }
    showLoading(true)
    try {
      await signUpWithEmail(email, password)
      document.getElementById('signup-success').textContent = '가입 확인 이메일을 발송했습니다. 이메일을 확인해주세요.'
      document.getElementById('signup-form').reset()
    } catch (err) {
      showError('signup-error', err.message || '회원가입에 실패했습니다.')
    } finally {
      showLoading(false)
    }
  })

  // GitHub 로그인
  document.getElementById('github-login-btn').addEventListener('click', async () => {
    clearError('social-error')
    try {
      await signInWithGitHub()
    } catch (err) {
      showError('social-error', err.message || 'GitHub 로그인에 실패했습니다.')
    }
  })
}

/* ===================================================
   이벤트 바인딩 — 앱
   =================================================== */
function bindAppEvents() {
  // 로그아웃
  document.getElementById('logout-btn').addEventListener('click', async () => {
    unsubscribeAll()
    await signOut()
    currentUser = null
    currentWhiteboard = null
    document.getElementById('whiteboard-list').innerHTML = ''
    document.getElementById('no-whiteboard').classList.remove('hidden')
    document.getElementById('wb-content').classList.add('hidden')
    showScreen('auth')
  })

  // 사이드바 토글
  document.getElementById('sidebar-toggle').addEventListener('click', () => {
    const sidebar = document.getElementById('sidebar')
    const isOpen = sidebar.classList.toggle('open')
    document.getElementById('sidebar-toggle').setAttribute('aria-expanded', isOpen)
  })

  // 화이트보드 생성
  document.getElementById('create-wb-form').addEventListener('submit', async e => {
    e.preventDefault()
    clearError('wb-error')
    const name = document.getElementById('wb-name-input').value.trim()
    if (!name) return
    showLoading(true)
    try {
      await createWhiteboard(name)
      document.getElementById('wb-name-input').value = ''
      const whiteboards = await loadMyWhiteboards()
      renderWhiteboardList(whiteboards)
    } catch (err) {
      showError('wb-error', err.message || '화이트보드 생성에 실패했습니다.')
    } finally {
      showLoading(false)
    }
  })

  // 팀원 등록
  document.getElementById('add-member-form').addEventListener('submit', async e => {
    e.preventDefault()
    clearError('member-error')
    const email = document.getElementById('member-email-input').value.trim()
    if (!email || !currentWhiteboard) return
    showLoading(true)
    try {
      await addTeamMember(currentWhiteboard.id, email)
      document.getElementById('member-email-input').value = ''
      const members = await loadTeamMembers(currentWhiteboard.id)
      renderMemberList(members)
    } catch (err) {
      showError('member-error', err.message || '팀원 등록에 실패했습니다.')
    } finally {
      showLoading(false)
    }
  })

  // 메인 탭 전환
  document.querySelectorAll('[data-maintab]').forEach(btn => {
    btn.addEventListener('click', () => showMainTab(btn.dataset.maintab))
  })

  // 캘린더 네비게이션
  document.getElementById('cal-prev').addEventListener('click', () => {
    currentCalMonth--
    if (currentCalMonth < 1) { currentCalMonth = 12; currentCalYear-- }
    renderCalendar(currentCalYear, currentCalMonth)
  })

  document.getElementById('cal-next').addEventListener('click', () => {
    currentCalMonth++
    if (currentCalMonth > 12) { currentCalMonth = 1; currentCalYear++ }
    renderCalendar(currentCalYear, currentCalMonth)
  })

  // 일정 모달 — 날짜 셀 클릭은 calendar.js에서 위임
  document.getElementById('event-modal-close').addEventListener('click', closeEventModal)
  document.getElementById('event-modal-cancel').addEventListener('click', closeEventModal)
  document.getElementById('event-modal').addEventListener('click', e => {
    if (e.target === document.getElementById('event-modal')) closeEventModal()
  })

  document.getElementById('event-form').addEventListener('submit', async e => {
    e.preventDefault()
    clearError('event-error')
    const title = document.getElementById('event-title').value.trim()
    const date = document.getElementById('event-date').value
    const time = document.getElementById('event-time').value
    const desc = document.getElementById('event-desc').value.trim()
    if (!title || !date) return
    showLoading(true)
    try {
      await addEvent(currentWhiteboard.id, { title, event_date: date, event_time: time || null, description: desc || null })
      closeEventModal()
      renderCalendar(currentCalYear, currentCalMonth)
    } catch (err) {
      showError('event-error', err.message || '일정 저장에 실패했습니다.')
    } finally {
      showLoading(false)
    }
  })

  // 할 일 추가
  document.getElementById('add-todo-form').addEventListener('submit', async e => {
    e.preventDefault()
    clearError('todo-error')
    const title = document.getElementById('todo-title-input').value.trim()
    const priority = document.getElementById('todo-priority-select').value
    if (!title || !currentWhiteboard) return
    showLoading(true)
    try {
      await addTodo(currentWhiteboard.id, title, priority)
      document.getElementById('todo-title-input').value = ''
      await renderTodoBoard()
    } catch (err) {
      showError('todo-error', err.message || '할 일 추가에 실패했습니다.')
    } finally {
      showLoading(false)
    }
  })
}

/* ===================================================
   모달 헬퍼
   =================================================== */
function openEventModal(date) {
  selectedEventDate = date
  document.getElementById('event-date').value = date
  document.getElementById('event-title').value = ''
  document.getElementById('event-time').value = ''
  document.getElementById('event-desc').value = ''
  clearError('event-error')
  document.getElementById('event-modal').classList.remove('hidden')
  document.getElementById('event-title').focus()
}

function closeEventModal() {
  document.getElementById('event-modal').classList.add('hidden')
  selectedEventDate = null
}

/* ===================================================
   DOMContentLoaded — 앱 부트스트랩
   =================================================== */
document.addEventListener('DOMContentLoaded', async () => {
  bindAuthEvents()
  bindAppEvents()

  // 세션 변화 감지 → 화면 자동 전환
  onAuthStateChange(async (event, session) => {
    if (session && session.user) {
      await initAppScreen(session.user)
    } else {
      showScreen('auth')
    }
  })

  // 초기 세션 확인
  showLoading(true)
  try {
    const session = await getSession()
    if (session && session.user) {
      await initAppScreen(session.user)
    } else {
      showScreen('auth')
    }
  } catch {
    showScreen('auth')
  } finally {
    showLoading(false)
  }
})
