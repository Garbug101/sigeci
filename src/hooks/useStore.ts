// ============================================================
// SIGECI – Hook para suscribirse al store global
// Fuerza re-render cuando el store cambia
// ============================================================
import { useState, useEffect } from 'react';
import { appStore } from '../store/appStore';

export function useStore() {
  const [, setTick] = useState(0);

  useEffect(() => {
    // Suscribirse al store y re-renderizar cuando cambia
    const unsub = appStore.subscribe(() => setTick(t => t + 1));
    return unsub;
  }, []);

  return appStore;
}
