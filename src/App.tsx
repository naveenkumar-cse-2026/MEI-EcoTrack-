import { InstallPwaBanner } from '@/components/pwa/InstallPwaBanner';
import { AuthProvider } from '@/contexts/AuthContext';
import { useOfflineSync } from '@/hooks/useOfflineSync';
import { AppRouter } from '@/routes/AppRouter';

function AppInner() {
  useOfflineSync();
  return (
    <>
      <AppRouter />
      <InstallPwaBanner />
    </>
  );
}

export function App() {
  return (
    <AuthProvider>
      <AppInner />
    </AuthProvider>
  );
}

export default App;
