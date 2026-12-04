import { useEffect, useRef } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { offlineDraftsStore } from '@/lib/offlineDrafts';
import { reportService } from '@/services/reportService';

export function useOfflineSync() {
  const { profile } = useAuth();
  const syncingRef = useRef(false);

  useEffect(() => {
    if (!profile || profile.role !== 'student') return;

    async function syncPendingDrafts() {
      if (!profile || !navigator.onLine || syncingRef.current) return;
      syncingRef.current = true;
      try {
        const drafts = await offlineDraftsStore.listByStudent(profile.id);
        const candidates = drafts.filter(
          (d) => d.syncState === 'saved_offline' || d.syncState === 'waiting_sync',
        );

        for (const draft of candidates) {
          if (!draft.photoBlob) {
            await offlineDraftsStore.saveDraft({
              ...draft,
              syncState: 'sync_failed',
              lastError: 'Missing photograph.',
              updatedAt: new Date().toISOString(),
            });
            continue;
          }

          try {
            await offlineDraftsStore.saveDraft({
              ...draft,
              syncState: 'uploading',
              updatedAt: new Date().toISOString(),
            });

            const file = new File(
              [draft.photoBlob],
              draft.photoFilename || 'offline-draft.jpg',
              { type: draft.photoMimeType || 'image/jpeg' },
            );

            await reportService.createReport({
              studentId: profile.id,
              wasteCategory: draft.wasteCategory,
              buildingId: draft.buildingId,
              zoneId: draft.zoneId,
              description: draft.description,
              latitude: draft.latitude,
              longitude: draft.longitude,
              photoFile: file,
            });

            await offlineDraftsStore.deleteDraft(draft.localId);
          } catch (err) {
            await offlineDraftsStore.saveDraft({
              ...draft,
              syncState: 'sync_failed',
              lastError: err instanceof Error ? err.message : 'Sync failed',
              updatedAt: new Date().toISOString(),
            });
          }
        }
      } finally {
        syncingRef.current = false;
      }
    }

    void syncPendingDrafts();
    window.addEventListener('online', syncPendingDrafts);
    return () => window.removeEventListener('online', syncPendingDrafts);
  }, [profile]);
}
