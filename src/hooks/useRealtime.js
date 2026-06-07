import { useEffect, useRef } from 'react';
import { supabase } from '@/lib/supabase';

/**
 * Subscribe to Supabase Realtime changes on a table.
 */
export function useRealtime(table, userId, { onInsert, onUpdate, onDelete } = {}) {
  const channelRef = useRef(null);

  useEffect(() => {
    if (!userId || !table) return;

    const channel = supabase
      .channel(`${table}:${userId}:${Date.now()}`)
      .on('postgres_changes',
        { event: 'INSERT', schema: 'public', table, filter: `user_id=eq.${userId}` },
        (payload) => onInsert?.(payload.new)
      )
      .on('postgres_changes',
        { event: 'UPDATE', schema: 'public', table, filter: `user_id=eq.${userId}` },
        (payload) => onUpdate?.(payload.new, payload.old)
      )
      .on('postgres_changes',
        { event: 'DELETE', schema: 'public', table, filter: `user_id=eq.${userId}` },
        (payload) => onDelete?.(payload.old)
      )
      .subscribe();

    channelRef.current = channel;
    return () => { supabase.removeChannel(channel); };
  }, [table, userId]);
}
