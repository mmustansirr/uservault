import { useToast } from '../context/ToastContext';

// Renders the live toast stack. Mounted once at the app root so toasts survive
// route changes (e.g. the welcome toast fired on login persists into /).
export default function Toaster() {
  const { toasts } = useToast();
  return (
    <div className="uv-toasts">
      {toasts.map((t) => (
        <div key={t.id} className="uv-toast">
          <span className="uv-toast-check">✓</span>
          {t.msg}
        </div>
      ))}
    </div>
  );
}
