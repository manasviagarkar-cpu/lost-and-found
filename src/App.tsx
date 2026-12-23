import { useCallback, useEffect, useRef, useState } from 'react';
import { AdminPanel } from './components/AdminPanel';
import { ConfirmDialog } from './components/ConfirmDialog';
import { LoginScreen } from './components/LoginScreen';
import { PhotoLightbox } from './components/PhotoLightbox';
import { SetupScreen } from './components/SetupScreen';
import { StudentPortal } from './components/StudentPortal';
import { ToastContainer } from './components/ToastContainer';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { isApiConfigured } from './lib/api';
import { isValidStudentBtId, normalizeBtId, parseHashRoute } from './lib/validation';
import {
  AdminItem,
  ConfirmDialogState,
  SESSION_STUDENT_KEY,
  ToastMessage,
  ToastTone,
} from './types';

function readStoredStudentId(): string | null {
  try {
    const raw = sessionStorage.getItem(SESSION_STUDENT_KEY);
    if (!raw) return null;
    const normalized = normalizeBtId(raw);
    return isValidStudentBtId(normalized) ? normalized : null;
  } catch {
    return null;
  }
}

export default function App() {
  const apiReady = isApiConfigured();
  const isOnline = useOnlineStatus();
  const toastSeqRef = useRef(0);

  const initialRoute = parseHashRoute(
    typeof window !== 'undefined' ? window.location.hash : ''
  );

  const [studentId, setStudentId] = useState<string | null>(() =>
    apiReady && !initialRoute.isAdmin ? readStoredStudentId() : null
  );
  const [adminKey, setAdminKey] = useState<string | null>(null);
  const [adminInitialItems, setAdminInitialItems] = useState<AdminItem[]>([]);
  const [loginMode, setLoginMode] = useState<'student' | 'admin'>(
    initialRoute.isAdmin ? 'admin' : 'student'
  );
  const [pendingItemId, setPendingItemId] = useState<string | null>(initialRoute.itemId);

  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogState | null>(null);
  const [lightbox, setLightbox] = useState<{ src: string; alt: string } | null>(null);

  const addToast = useCallback((text: string, tone: ToastTone = 'info') => {
    const id = ++toastSeqRef.current;
    setToasts((prev) => [...prev.slice(-3), { id, text, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, tone === 'error' ? 5000 : 3400);
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const handleZoomPhoto = useCallback((src: string, alt: string) => {
    if (!src) return;
    setLightbox({ src, alt });
  }, []);

  // Listen to hash changes (#admin, #item-ID)
  useEffect(() => {
    const onHashChange = () => {
      const route = parseHashRoute(window.location.hash);
      if (route.isAdmin) {
        if (!adminKey) {
          setStudentId(null);
          setLoginMode('admin');
        }
      } else if (route.itemId) {
        setPendingItemId(route.itemId);
      }
    };

    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [adminKey]);

  const handleStudentLogin = useCallback((id: string) => {
    try {
      sessionStorage.setItem(SESSION_STUDENT_KEY, id);
    } catch {
      // ignore storage quota errors
    }
    setAdminKey(null);
    setAdminInitialItems([]);
    setStudentId(id);
  }, []);

  const handleAdminLogin = useCallback((key: string, items: AdminItem[]) => {
    try {
      sessionStorage.removeItem(SESSION_STUDENT_KEY);
    } catch {
      // ignore
    }
    setStudentId(null);
    setAdminKey(key);
    setAdminInitialItems(items);
  }, []);

  const handleStudentLogout = useCallback(() => {
    try {
      sessionStorage.removeItem(SESSION_STUDENT_KEY);
      if (window.location.hash) {
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
      }
    } catch {
      // ignore
    }
    setStudentId(null);
    setPendingItemId(null);
    setLoginMode('student');
    addToast('Logged out.', 'info');
  }, [addToast]);

  const handleAdminLogout = useCallback(() => {
    // Wipe in-memory admin password immediately
    setAdminKey(null);
    setAdminInitialItems([]);
    setLoginMode('student');
    try {
      if (window.location.hash.toLowerCase() === '#admin') {
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
      }
    } catch {
      // ignore
    }
    addToast('Signed out of Admin Panel.', 'info');
  }, [addToast]);

  const handleClearPendingItem = useCallback(() => {
    setPendingItemId(null);
  }, []);

  if (!apiReady) {
    return <SetupScreen />;
  }

  const inStudentPortal = Boolean(studentId && !adminKey);
  const inAdminPanel = Boolean(adminKey);

  return (
    <>
      {inAdminPanel && adminKey ? (
        <AdminPanel
          adminKey={adminKey}
          initialItems={adminInitialItems}
          isOnline={isOnline}
          onLogout={handleAdminLogout}
          onToast={addToast}
          onConfirm={setConfirmDialog}
          onZoomPhoto={handleZoomPhoto}
        />
      ) : inStudentPortal && studentId ? (
        <StudentPortal
          studentId={studentId}
          isOnline={isOnline}
          pendingItemId={pendingItemId}
          onClearPendingItem={handleClearPendingItem}
          onLogout={handleStudentLogout}
          onToast={addToast}
          onConfirm={setConfirmDialog}
          onZoomPhoto={handleZoomPhoto}
        />
      ) : (
        <LoginScreen
          mode={loginMode}
          pendingItemId={pendingItemId}
          onModeChange={(nextMode) => {
            setLoginMode(nextMode);
            try {
              if (nextMode === 'admin') {
                window.history.replaceState(null, '', '#admin');
              } else if (window.location.hash.toLowerCase() === '#admin') {
                window.history.replaceState(
                  null,
                  '',
                  window.location.pathname + window.location.search
                );
              }
            } catch {
              // ignore
            }
          }}
          onStudentSuccess={handleStudentLogin}
          onAdminSuccess={handleAdminLogin}
        />
      )}

      <ToastContainer
        toasts={toasts}
        onDismiss={dismissToast}
        hasBottomBar={inStudentPortal}
      />

      <ConfirmDialog
        dialog={confirmDialog}
        onClose={() => setConfirmDialog(null)}
      />

      {lightbox && (
        <PhotoLightbox
          src={lightbox.src}
          alt={lightbox.alt}
          onClose={() => setLightbox(null)}
        />
      )}
    </>
  );
}
