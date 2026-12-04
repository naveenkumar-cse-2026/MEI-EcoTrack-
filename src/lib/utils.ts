export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ');
}

export function getAppEnv(): {
  appName: string;
  institutionName: string;
  env: string;
  hasSupabaseConfig: boolean;
} {
  const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
  const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

  return {
    appName: (import.meta.env.VITE_APP_NAME as string | undefined) || 'MEI EcoTrack',
    institutionName:
      (import.meta.env.VITE_INSTITUTION_NAME as string | undefined) ||
      'Mahendra Educational Institutions (MEI)',
    env: (import.meta.env.VITE_APP_ENV as string | undefined) || 'development',
    hasSupabaseConfig: Boolean(
      url &&
        anonKey &&
        !url.includes('your-project-ref') &&
        !anonKey.includes('your-public-anon-key'),
    ),
  };
}
