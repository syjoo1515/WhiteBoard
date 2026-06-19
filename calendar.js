/* ===================================================
   calendar.js — 캘린더 렌더링 및 일정 CRUD
   =================================================== */

let _calEvents = []

async function loadEvents(whiteboardId, year, month) {
  const startDate = `${year}-${String(month).padStart(2, '0')}-01`
  const lastDay = new Date(year, month, 0).getDate()
  const endDate = `${year}-${String(month).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`

  const { data, error } = await _supabase
    .from('calendar_events')
    .select('*')
    .eq('whiteboard_id', whiteboardId)
    .gte('event_date', startDate)
    .lte('event_date', endDate)
    .order('event_date', { ascending: true })

  if (error) throw error
  return data || []
}

async function addEvent(whiteboardId, eventData) {
  const { data: { user } } = await _supabase.auth.getUser()
  const { error } = await _supabase
    .from('calendar_events')
    .insert({
      whiteboard_id: whiteboardId,
      title: eventData.title,
      description: eventData.description || null,
      event_date: eventData.event_date,
      event_time: eventData.event_time || null,
      created_by: user.id
    })
  if (error) throw error
}

async function deleteEvent(eventId) {
  const { error } = await _supabase
    .from('calendar_events')
    .delete()
    .eq('id', eventId)
  if (error) throw error
}

async function renderCalendar(year, month) {
  const titleEl = document.getElementById('cal-title')
  if (!titleEl) return

  titleEl.textContent = `${year}년 ${month}월`

  const grid = document.getElementById('calendar-grid')
  grid.innerHTML = ''

  if (!currentWhiteboard) return

  try {
    _calEvents = await loadEvents(currentWhiteboard.id, year, month)
  } catch {
    _calEvents = []
  }

  const firstDay = new Date(year, month - 1, 1).getDay()
  const lastDate = new Date(year, month, 0).getDate()
  const today = new Date()
  const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`

  // 이전 달 빈 칸
  const prevLastDate = new Date(year, month - 1, 0).getDate()
  for (let i = firstDay - 1; i >= 0; i--) {
    const cell = createDayCell(prevLastDate - i, true, null)
    grid.appendChild(cell)
  }

  // 현재 달 날짜
  for (let d = 1; d <= lastDate; d++) {
    const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`
    const isToday = dateStr === todayStr
    const events = _calEvents.filter(e => e.event_date === dateStr)
    const cell = createDayCell(d, false, dateStr, isToday, events)
    grid.appendChild(cell)
  }

  // 다음 달 빈 칸 (6주 채우기)
  const totalCells = firstDay + lastDate
  const remainder = totalCells % 7
  const nextDays = remainder === 0 ? 0 : 7 - remainder
  for (let i = 1; i <= nextDays; i++) {
    const cell = createDayCell(i, true, null)
    grid.appendChild(cell)
  }
}

function createDayCell(day, isOtherMonth, dateStr, isToday, events) {
  const cell = document.createElement('div')
  cell.className = 'day-cell' + (isOtherMonth ? ' other-month' : '') + (isToday ? ' today' : '')
  cell.setAttribute('role', 'gridcell')
  if (dateStr) cell.setAttribute('aria-label', `${dateStr}${events && events.length ? `, 일정 ${events.length}개` : ''}`)

  const numEl = document.createElement('div')
  numEl.className = 'day-number'
  numEl.textContent = day
  cell.appendChild(numEl)

  if (!isOtherMonth && dateStr) {
    cell.style.cursor = 'pointer'
    cell.addEventListener('click', e => {
      if (e.target.classList.contains('event-badge')) return
      openEventModal(dateStr)
    })

    if (events) {
      events.forEach(ev => {
        const badge = document.createElement('span')
        badge.className = 'event-badge'
        badge.textContent = ev.event_time ? `${ev.event_time.slice(0, 5)} ${ev.title}` : ev.title
        badge.title = ev.title + (ev.description ? '\n' + ev.description : '')
        badge.setAttribute('role', 'button')
        badge.setAttribute('aria-label', `일정: ${ev.title} 삭제`)
        badge.addEventListener('click', async e => {
          e.stopPropagation()
          if (confirm(`"${ev.title}" 일정을 삭제할까요?`)) {
            try {
              await deleteEvent(ev.id)
              await renderCalendar(currentCalYear, currentCalMonth)
            } catch {
              alert('일정 삭제에 실패했습니다.')
            }
          }
        })
        cell.appendChild(badge)
      })
    }
  }

  return cell
}
