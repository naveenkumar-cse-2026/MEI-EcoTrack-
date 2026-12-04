import { supabase } from '@/lib/supabase';
import type { NotificationItem } from '@/types/domain';

interface NotificationRow {
  id: string;
  user_id: string;
  title: string;
  message: string;
  notification_type: string;
  related_report_id: string | null;
  is_read: boolean;
  created_at: string;
}

function mapNotification(r: NotificationRow): NotificationItem {
  return {
    id: r.id,
    userId: r.user_id,
    title: r.title,
    message: r.message,
    notificationType: r.notification_type,
    relatedReportId: r.related_report_id,
    isRead: r.is_read,
    createdAt: r.created_at,
  };
}

export const notificationService = {
  async listForUser(userId: string, limit = 40): Promise<NotificationItem[]> {
    if (!supabase) return [];
    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(limit)
      .returns<NotificationRow[]>();

    if (error) throw error;
    return (data ?? []).map(mapNotification);
  },

  async markAsRead(notificationId: string): Promise<void> {
    if (!supabase) return;
    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('id', notificationId);
    if (error) throw error;
  },

  async markAllAsRead(userId: string): Promise<void> {
    if (!supabase) return;
    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('user_id', userId)
      .eq('is_read', false);
    if (error) throw error;
  },

  subscribeForUser(
    userId: string,
    onNewNotification: (item: NotificationItem) => void,
  ): () => void {
    if (!supabase) return () => {};
    const channel = supabase
      .channel(`notifications-${userId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          const item = mapNotification(payload.new as NotificationRow);
          onNewNotification(item);

          if (
            typeof Notification !== 'undefined' &&
            Notification.permission === 'granted' &&
            document.visibilityState === 'hidden'
          ) {
            new Notification(item.title, { body: item.message, icon: '/favicon.svg' });
          }
        },
      )
      .subscribe();

    return () => {
      void supabase?.removeChannel(channel);
    };
  },
};
