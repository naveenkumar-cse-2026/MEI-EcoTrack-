import { supabase } from '@/lib/supabase';

export type PrivateBucket = 'waste-before-photos' | 'waste-after-photos' | 'user-avatars';

function requireSupabase() {
  if (!supabase) {
    throw new Error('Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.');
  }
  return supabase;
}

export const storageService = {
  async uploadPrivateImage(params: {
    bucket: PrivateBucket;
    userId: string;
    folderId: string;
    file: File;
  }): Promise<{ storagePath: string }> {
    const client = requireSupabase();
    const safeName = params.file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const storagePath = `${params.userId}/${params.folderId}/${Date.now()}-${safeName}`;

    const { error } = await client.storage.from(params.bucket).upload(storagePath, params.file, {
      contentType: params.file.type,
      upsert: false,
    });

    if (error) throw error;
    return { storagePath };
  },

  async getSignedUrl(
    bucket: PrivateBucket,
    storagePath: string,
    expiresInSeconds = 3600,
  ): Promise<string | null> {
    if (!supabase || !storagePath) return null;
    const { data, error } = await supabase.storage
      .from(bucket)
      .createSignedUrl(storagePath, expiresInSeconds);

    if (error) return null;
    return data.signedUrl;
  },
};
