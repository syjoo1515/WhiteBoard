/* ===================================================
   todos.js — 할 일 CRUD, 보드 렌더링, 드래그앤드롭
   =================================================== */

let _draggingId = null

async function loadTodos(whiteboardId) {
  const { data, error } = await _supabase
    .from('todos')
    .select('*')
    .eq('whiteboard_id', whiteboardId)
    .order('sort_order', { ascending: true })
  if (error) throw error
  return data || []
}

async function addTodo(whiteboardId, title, priority) {
  const { data: { user } } = await _supabase.auth.getUser()
  const { data: existing } = await _supabase
    .from('todos')
    .select('sort_order')
    .eq('whiteboard_id', whiteboardId)
    .eq('priority', priority)
    .order('sort_order', { ascending: false })
    .limit(1)

  const maxOrder = existing && existing.length > 0 ? existing[0].sort_order + 1 : 0

  const { error } = await _supabase
    .from('todos')
    .insert({ whiteboard_id: whiteboardId, title: title.trim(), priority, sort_order: maxOrder, created_by: user.id })
  if (error) throw error
}

async function updateTodoPriority(todoId, newPriority, newSortOrder) {
  const { error } = await _supabase
    .from('todos')
    .update({ priority: newPriority, sort_order: newSortOrder })
    .eq('id', todoId)
  if (error) throw error
}

async function deleteTodo(todoId) {
  const { error } = await _supabase
    .from('todos')
    .delete()
    .eq('id', todoId)
  if (error) throw error
}

async function renderTodoBoard() {
  if (!currentWhiteboard) return

  const priorities = ['high', 'mid', 'low']
  let todos = []
  try {
    todos = await loadTodos(currentWhiteboard.id)
  } catch {
    todos = []
  }

  priorities.forEach(priority => {
    const list = document.getElementById(`todo-list-${priority}`)
    if (!list) return
    list.innerHTML = ''

    const filtered = todos.filter(t => t.priority === priority)
    if (filtered.length === 0) {
      const empty = document.createElement('li')
      empty.style.cssText = 'font-size:12px;color:var(--color-text-muted);padding:8px;text-align:center'
      empty.textContent = '없음'
      list.appendChild(empty)
      return
    }

    filtered.forEach(todo => {
      const card = createTodoCard(todo)
      list.appendChild(card)
    })
  })

  bindDragAndDrop()
}

function createTodoCard(todo) {
  const li = document.createElement('li')
  li.className = 'todo-card'
  li.draggable = true
  li.dataset.id = todo.id
  li.dataset.priority = todo.priority
  li.setAttribute('role', 'listitem')
  li.setAttribute('aria-label', `${todo.title}, ${todo.priority} 우선순위`)

  li.innerHTML = `
    <span class="todo-card-title">${escapeHtml(todo.title)}</span>
    <button class="btn btn-icon" aria-label="${escapeHtml(todo.title)} 삭제" style="flex-shrink:0">✕</button>
  `

  li.querySelector('button').addEventListener('click', async e => {
    e.stopPropagation()
    if (confirm(`"${todo.title}"을(를) 삭제할까요?`)) {
      try {
        await deleteTodo(todo.id)
        await renderTodoBoard()
      } catch {
        showError('todo-error', '할 일 삭제에 실패했습니다.')
      }
    }
  })

  return li
}

function bindDragAndDrop() {
  // 카드 드래그 이벤트
  document.querySelectorAll('.todo-card').forEach(card => {
    card.addEventListener('dragstart', e => {
      _draggingId = card.dataset.id
      card.classList.add('dragging')
      e.dataTransfer.effectAllowed = 'move'
    })

    card.addEventListener('dragend', () => {
      card.classList.remove('dragging')
      _draggingId = null
      document.querySelectorAll('.todo-col').forEach(col => col.classList.remove('drag-over'))
    })
  })

  // 컬럼 드롭 이벤트
  document.querySelectorAll('.todo-col').forEach(col => {
    col.addEventListener('dragover', e => {
      e.preventDefault()
      e.dataTransfer.dropEffect = 'move'
    })

    col.addEventListener('dragenter', e => {
      e.preventDefault()
      col.classList.add('drag-over')
    })

    col.addEventListener('dragleave', e => {
      if (!col.contains(e.relatedTarget)) {
        col.classList.remove('drag-over')
      }
    })

    col.addEventListener('drop', async e => {
      e.preventDefault()
      col.classList.remove('drag-over')

      if (!_draggingId) return

      const newPriority = col.dataset.priority
      const list = col.querySelector('.todo-list')
      const existingCards = list.querySelectorAll('.todo-card')
      const newSortOrder = existingCards.length

      try {
        await updateTodoPriority(_draggingId, newPriority, newSortOrder)
        await renderTodoBoard()
      } catch {
        showError('todo-error', '우선순위 변경에 실패했습니다.')
      }
    })
  })
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}
