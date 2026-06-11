import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ROLES, STATUSES } from '../lib/format';
import { createUser, updateUser, ApiError } from '../lib/api';

const schema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Name must be at least 2 characters.')
    .max(50, 'Name cannot exceed 50 characters.'),
  email: z.string().min(1, 'Email is required.').email('Enter a valid email address.'),
  role: z.enum(['admin', 'editor', 'viewer']),
  status: z.enum(['active', 'invited', 'suspended']),
});

// Slide-in panel for creating or editing a user. `user` is null for create.
export default function UserPanel({ user, onClose, onSaved }) {
  const isEdit = Boolean(user);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      name: user?.name ?? '',
      email: user?.email ?? '',
      role: user?.role ?? 'viewer',
      status: user?.status ?? (isEdit ? 'active' : 'invited'),
    },
  });

  async function onSubmit(values) {
    const body = { ...values, name: values.name.trim(), email: values.email.trim() };
    try {
      const saved = isEdit ? await updateUser(user.id, body) : await createUser(body);
      onSaved(saved, isEdit);
    } catch (err) {
      // Duplicate email comes back as 409 — surface it on the email field.
      if (err instanceof ApiError && err.status === 409) {
        setError('email', { message: 'A user with this email already exists.' });
        return;
      }
      // Server-side field validation (shouldn't normally happen post client check)
      if (err instanceof ApiError && err.status === 400 && err.details) {
        for (const [field, msgs] of Object.entries(err.details)) {
          if (Array.isArray(msgs) && msgs[0]) setError(field, { message: msgs[0] });
        }
        return;
      }
      setError('root', { message: err.message || 'Something went wrong. Please try again.' });
    }
  }

  return (
    <div className="uv-overlay" role="dialog" aria-modal="true">
      <div className="uv-overlay-bg" onClick={onClose} />
      <div className="uv-panel">
        <div className="uv-panel-head">
          <div>
            <div className="uv-panel-title">{isEdit ? 'Edit user' : 'Add user'}</div>
            <div className="uv-panel-sub">
              {isEdit ? 'Update member details' : 'Invite a new member to the workspace'}
            </div>
          </div>
          <button className="uv-panel-close" onClick={onClose} aria-label="Close panel">
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} style={{ display: 'contents' }}>
          <div className="uv-panel-body">
            <div>
              <label className="uv-label" htmlFor="f-name">
                Full name
              </label>
              <input
                id="f-name"
                type="text"
                placeholder="e.g. Ada Lovelace"
                className={`uv-input${errors.name ? ' uv-input--error' : ''}`}
                {...register('name')}
              />
              {errors.name && <div className="uv-field-error">{errors.name.message}</div>}
            </div>

            <div>
              <label className="uv-label" htmlFor="f-email">
                Email
              </label>
              <input
                id="f-email"
                type="text"
                placeholder="name@cadre.io"
                className={`uv-input${errors.email ? ' uv-input--error' : ''}`}
                {...register('email')}
              />
              {errors.email && <div className="uv-field-error">{errors.email.message}</div>}
            </div>

            <div className="uv-grid-2">
              <div>
                <label className="uv-label" htmlFor="f-role">
                  Role
                </label>
                <select id="f-role" className="uv-select" {...register('role')}>
                  {ROLES.map((r) => (
                    <option key={r.value} value={r.value}>
                      {r.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="uv-label" htmlFor="f-status">
                  Status
                </label>
                <select id="f-status" className="uv-select" {...register('status')}>
                  {STATUSES.map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="uv-hint">
              <strong>Roles —</strong> Admins manage members and billing. Editors can change
              content. Viewers have read-only access.
            </div>

            {errors.root && <div className="uv-field-error">{errors.root.message}</div>}
          </div>

          <div className="uv-panel-foot">
            <button type="button" className="uv-btn-cancel" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="uv-btn-save" disabled={isSubmitting}>
              {isSubmitting
                ? 'Saving…'
                : isEdit
                  ? 'Save changes'
                  : 'Add user'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
