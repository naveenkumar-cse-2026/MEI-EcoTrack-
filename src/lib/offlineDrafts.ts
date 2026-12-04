import type { WasteCategory } from '@/types/domain';

export type OfflineDraftSyncState =
  | 'saved_offline'
  | 'waiting_sync'
  | 'uploading'
  | 'synced'
  | 'sync_failed';

export interface OfflineReportDraft {
  localId: string;
  studentId: string;
  wasteCategory: WasteCategory;
  buildingId: string | null;
  zoneId: string | null;
  description: string;
  latitude: number | null;
  longitude: number | null;
  photoBlob: Blob | null;
  photoFilename: string | null;
  photoMimeType: string | null;
  syncState: OfflineDraftSyncState;
  lastError: string | null;
  createdAt: string;
  updatedAt: string;
}

const DB_NAME = 'mei-ecotrack-offline';
const DB_VERSION = 1;
const STORE_NAME = 'report_drafts';

function openDraftsDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'localId' });
        store.createIndex('studentId', 'studentId', { unique: false });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export const offlineDraftsStore = {
  async saveDraft(draft: OfflineReportDraft): Promise<void> {
    const db = await openDraftsDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(draft);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  },

  async listByStudent(studentId: string): Promise<OfflineReportDraft[]> {
    const db = await openDraftsDb();
    const items = await new Promise<OfflineReportDraft[]>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const index = tx.objectStore(STORE_NAME).index('studentId');
      const req = index.getAll(studentId);
      req.onsuccess = () => resolve((req.result as OfflineReportDraft[]) || []);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async deleteDraft(localId: string): Promise<void> {
    const db = await openDraftsDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(localId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  },
};
