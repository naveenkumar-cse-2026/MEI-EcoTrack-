import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, BellRing, Check, CheckCheck, Loader2 } from 'lucide-react';
import { AppShell, type NavItem } from '@/components/layout/AppShell';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { useAuth } from '@/contexts/AuthContext';
import { notificationService } from '@/services/notificationService';
import type { NotificationItem, UserRole } from '@/types/domain';

interface NotificationsPageProps {
  role: UserRole;
  navItems: NavItem[];
}

export function NotificationsPage({ role, navItems }: NotificationsPageProps) {
  const { profile } = useAuth();
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [pushSupported] = useState(typeof Notification !== 'undefined');
  const [pushPermission, setPushPermission] = useState<string>(
    typeof Notification !== 'undefined' ? Notification.permission : 'denied',
  );

  const loadNotifications = useCallback(async () => {
    if (!profile) return;
    setLoading(true);
    try {
      const list = await notificationService.listForUser(profile.id, 50);
      setItems(list);
    } finally {
      setLoading(false);
    }
  }, [profile]);

  useEffect(() => {
    void loadNotifications();
    if (!profile) return;
    return notificationService.subscribeForUser(profile.id, (newItem) => {
      setItems((prev) => [newItem, ...prev]);
    });
  }, [loadNotifications, profile]);

  async function handleMarkRead(id: string) {
    await notificationService.markAsRead(id);
    setItems((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
  }

  async function handleMarkAllRead() {
    if (!profile) return;
    await notificationService.markAllAsRead(profile.id);
    setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
  }

  async function requestBrowserPermission() {
    if (!pushSupported) return;
    const perm = await Notification.requestPermission();
    setPushPermission(perm);
  }

  return (
    <AppShell
      role={role}
      title="Notifications"
      subtitle="Realtime campus waste alerts and workflow updates."
      navItems={navItems}
    >
      <div className="space-y-4">
        <Card className="flex flex-wrap items-center justify-between gap-3 p-4">
          <div className="flex items-center gap-2">
            <Badge tone="forest">
              {items.filter((i) => !i.isRead).length} Unread
            </Badge>
            {pushSupported && pushPermission === 'default' && (
              <Button
                size="sm"
                variant="outline"
                icon={<BellRing className="h-3.5 w-3.5" />}
                onClick={() => void requestBrowserPermission()}
              >
                Enable Browser Alerts
              </Button>
            )}
          </div>
          <Button
            size="sm"
            variant="secondary"
            disabled={items.every((i) => i.isRead)}
            icon={<CheckCheck className="h-3.5 w-3.5" />}
            onClick={() => void handleMarkAllRead()}
          >
            Mark All Read
          </Button>
        </Card>

        <Card>
          {loading ? (
            <div className="flex items-center justify-center py-12 text-xs text-neutral-500">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Loading notifications…
            </div>
          ) : items.length === 0 ? (
            <EmptyState
              icon={<Bell className="h-5 w-5" />}
              title="No notifications yet"
              description="Realtime updates on reports, assignments, and verifications will appear here."
            />
          ) : (
            <div className="divide-y divide-neutral-100">
              {items.map((n) => (
                <div
                  key={n.id}
                  className={`flex flex-col justify-between gap-3 py-3.5 sm:flex-row sm:items-center ${
                    n.isRead ? 'opacity-70' : ''
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      {!n.isRead && <span className="h-2 w-2 rounded-full bg-forest-700" />}
                      <span className="text-sm font-semibold text-neutral-900">{n.title}</span>
                    </div>
                    <p className="text-xs text-neutral-600">{n.message}</p>
                    <p className="text-[11px] text-neutral-400">
                      {new Date(n.createdAt).toLocaleString()}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    {n.relatedReportId && (
                      <Link to={`/${role}/reports/${n.relatedReportId}`}>
                        <Button size="sm" variant="outline">
                          View Report
                        </Button>
                      </Link>
                    )}
                    {!n.isRead && (
                      <Button
                        size="sm"
                        variant="ghost"
                        icon={<Check className="h-3.5 w-3.5" />}
                        onClick={() => void handleMarkRead(n.id)}
                      >
                        Read
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </AppShell>
  );
}
