import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { notificationService } from '@/services/notificationService';
import type { UserRole } from '@/types/domain';

export function NotificationBell({ role }: { role: UserRole }) {
  const { profile } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);

  const loadUnread = useCallback(async () => {
    if (!profile) return;
    try {
      const list = await notificationService.listForUser(profile.id, 30);
      setUnreadCount(list.filter((n) => !n.isRead).length);
    } catch {
      // ignore if offline or unconfigured
    }
  }, [profile]);

  useEffect(() => {
    void loadUnread();
    if (!profile) return;
    return notificationService.subscribeForUser(profile.id, () => {
      setUnreadCount((c) => c + 1);
    });
  }, [loadUnread, profile]);

  return (
    <Link
      to={`/${role}/notifications`}
      aria-label={`Notifications (${unreadCount} unread)`}
      className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-neutral-200/80 bg-white text-neutral-600 transition-colors hover:bg-neutral-50"
    >
      <Bell className="h-4 w-4" />
      {unreadCount > 0 && (
        <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-forest-700 px-1 text-[10px] font-semibold text-white">
          {unreadCount > 9 ? '9+' : unreadCount}
        </span>
      )}
    </Link>
  );
}
