import { createContext, useContext, useState, useCallback, useRef } from 'react';

const ToastContext = createContext(null);

// Bottom-centre toasts that auto-dismiss after 2.6s, matching the design.
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const idRef = useRef(0);

  const dismiss = useCallback((id) => {
    setToasts((list) => list.filter((t) => t.id !== id));
  }, []);

  const toast = useCallback(
    (msg) => {
      const id = ++idRef.current;
      setToasts((list) => [...list, { id, msg }]);
      setTimeout(() => dismiss(id), 2600);
    },
    [dismiss]
  );

  return (
    <ToastContext.Provider value={{ toasts, toast, dismiss }}>{children}</ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within a ToastProvider');
  return ctx;
}
