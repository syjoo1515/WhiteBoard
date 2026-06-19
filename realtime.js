/* ===================================================
   realtime.js — Supabase Realtime 구독/동기화
   =================================================== */

let _realtimeChannel = null

function subscribeWhiteboard(whiteboardId, callbacks) {
  const { onCalendarChange, onTodoChange, onMemberChange } = callbacks

  _realtimeChannel = _supabase
    .channel(`whiteboard-${whiteboardId}`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'calendar_events', filter: `whiteboard_id=eq.${whiteboardId}` },
      () => { if (onCalendarChange) onCalendarChange() }
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'todos', filter: `whiteboard_id=eq.${whiteboardId}` },
      () => { if (onTodoChange) onTodoChange() }
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'team_members', filter: `whiteboard_id=eq.${whiteboardId}` },
      () => { if (onMemberChange) onMemberChange() }
    )
    .on('system', {}, payload => {
      if (payload.message === 'subscribed') {
        if (onCalendarChange) onCalendarChange()
        if (onTodoChange) onTodoChange()
      }
    })
    .subscribe()
}

function unsubscribeAll() {
  if (_realtimeChannel) {
    _supabase.removeChannel(_realtimeChannel)
    _realtimeChannel = null
  }
}
