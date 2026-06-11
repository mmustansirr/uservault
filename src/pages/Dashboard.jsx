import { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { listUsers, deleteUser } from '../lib/api';
import {
  cap,
  formatDate,
  nameInitials,
  avatarColors,
  statusStyle,
  emailInitials,
} from '../lib/format';
import UserPanel from '../components/UserPanel';
import DeleteDialog from '../components/DeleteDialog';

const PER_PAGE = 6;

export default function Dashboard() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { toast } = useToast();

  const [users, setUsers] = useState([]);
  const [loadError, setLoadError] = useState('');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  const [sortKey, setSortKey] = useState('created');
  const [sortDir, setSortDir] = useState('desc');
  const [page, setPage] = useState(0);

  const [panelUser, setPanelUser] = useState(undefined); // undefined = closed, null = create, obj = edit
  const [confirmUser, setConfirmUser] = useState(null);

  // Debounce the search box → 300ms → server query.
  useEffect(() => {
    const id = setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => clearTimeout(id);
  }, [search]);

  const refresh = useCallback(async () => {
    try {
      const data = await listUsers(debouncedSearch);
      setUsers(data);
      setLoadError('');
    } catch (err) {
      setLoadError(err.message || 'Could not load users.');
    }
  }, [debouncedSearch]);

  // Fetch whenever the debounced search changes; reset to first page.
  useEffect(() => {
    setPage(0);
    refresh();
  }, [refresh]);

  function toggleSort(key) {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
    setPage(0);
  }

  const arrow = (key) => (sortKey === key ? (sortDir === 'asc' ? '↑' : '↓') : '');

  // Sort + paginate client-side over the fetched set.
  const sorted = useMemo(() => {
    const dir = sortDir === 'asc' ? 1 : -1;
    const valueOf = (u) =>
      sortKey === 'created' ? u.created_at : sortKey === 'role' ? u.role : sortKey === 'status' ? u.status : u.name;
    return [...users].sort((a, b) => String(valueOf(a)).localeCompare(String(valueOf(b))) * dir);
  }, [users, sortKey, sortDir]);

  const total = sorted.length;
  const pages = Math.max(1, Math.ceil(total / PER_PAGE));
  const safePage = Math.min(page, pages - 1);
  const start = safePage * PER_PAGE;
  const slice = sorted.slice(start, start + PER_PAGE);

  const activeCount = users.filter((u) => u.status === 'active').length;
  const countLabel = `${users.length} member${users.length === 1 ? '' : 's'} · ${activeCount} active`;
  const pageLabel = total === 0 ? '0 results' : `${start + 1}–${Math.min(start + PER_PAGE, total)} of ${total}`;

  async function handleSignOut() {
    await logout();
    navigate('/login', { replace: true });
  }

  function handleSaved(saved, wasEdit) {
    setPanelUser(undefined);
    refresh();
    toast(wasEdit ? 'Changes saved' : `${saved.name} added to the team`);
  }

  async function handleDelete() {
    const target = confirmUser;
    await deleteUser(target.id);
    setConfirmUser(null);
    await refresh();
    toast(`${target.name} removed`);
  }

  return (
    <div className="uv-dash" data-screen="dashboard">
      {/* Top bar */}
      <div className="uv-topbar">
        <div className="uv-topbar-inner">
          <div className="uv-topbar-left">
            <div className="uv-topbar-mark">U</div>
            <div className="uv-topbar-name">UserVault</div>
            <div className="uv-topbar-tag">Team console</div>
          </div>
          <div className="uv-topbar-right">
            <div className="uv-user-chip">
              <div className="uv-user-avatar">{emailInitials(user?.email)}</div>
              <div className="uv-user-email">{user?.email}</div>
            </div>
            <button className="uv-btn-ghost" onClick={handleSignOut}>
              Sign out
            </button>
          </div>
        </div>
      </div>

      <div className="uv-main">
        {/* Title row */}
        <div className="uv-title-row">
          <div>
            <div className="uv-h1">Users</div>
            <div className="uv-count">{countLabel}</div>
          </div>
          <div className="uv-title-actions">
            <input
              type="text"
              className="uv-search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, role…"
            />
            <button className="uv-btn-add" onClick={() => setPanelUser(null)}>
              + Add user
            </button>
          </div>
        </div>

        {/* Table card */}
        <div className="uv-card">
          <div className="uv-table-head">
            <button className="uv-th" onClick={() => toggleSort('name')}>
              Member {arrow('name')}
            </button>
            <button className="uv-th" onClick={() => toggleSort('role')}>
              Role {arrow('role')}
            </button>
            <button className="uv-th" onClick={() => toggleSort('status')}>
              Status {arrow('status')}
            </button>
            <button className="uv-th" onClick={() => toggleSort('created')}>
              Added {arrow('created')}
            </button>
            <div className="uv-th" />
          </div>

          {slice.map((u) => {
            const av = avatarColors(u.name);
            const st = statusStyle(u.status);
            return (
              <div className="uv-row" key={u.id}>
                <div className="uv-cell-member">
                  <div
                    className="uv-row-avatar"
                    style={{ background: av.bg, color: av.fg }}
                  >
                    {nameInitials(u.name)}
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div className="uv-row-name">{u.name}</div>
                    <div className="uv-row-email">{u.email}</div>
                  </div>
                </div>
                <div className="uv-cell-role">
                  <span className="uv-cell-label">Role</span>
                  {cap(u.role)}
                </div>
                <div className="uv-cell-status">
                  <span className="uv-cell-label">Status</span>
                  <span className="uv-pill" style={{ background: st.bg, color: st.fg }}>
                    <span className="uv-pill-dot" style={{ background: st.dot }} />
                    {cap(u.status)}
                  </span>
                </div>
                <div className="uv-cell-added">
                  <span className="uv-cell-label">Added</span>
                  {formatDate(u.created_at)}
                </div>
                <div className="uv-cell-actions">
                  <button className="uv-btn-row" onClick={() => setPanelUser(u)}>
                    Edit
                  </button>
                  <button className="uv-btn-row uv-btn-row--danger" onClick={() => setConfirmUser(u)}>
                    Remove
                  </button>
                </div>
              </div>
            );
          })}

          {total === 0 && (
            <div className="uv-empty">
              <div className="uv-empty-title">{loadError ? 'Could not load users' : 'No users found'}</div>
              <div className="uv-empty-msg">
                {loadError
                  ? loadError
                  : debouncedSearch
                    ? `Nothing matches "${debouncedSearch}" — try a different search.`
                    : 'Add your first team member to get started.'}
              </div>
            </div>
          )}

          {/* Pagination */}
          <div className="uv-pagination">
            <div className="uv-page-label">{pageLabel}</div>
            <div className="uv-page-btns">
              <button
                className="uv-btn-page"
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                disabled={safePage === 0}
              >
                ← Prev
              </button>
              <button
                className="uv-btn-page"
                onClick={() => setPage((p) => Math.min(pages - 1, p + 1))}
                disabled={safePage >= pages - 1}
              >
                Next →
              </button>
            </div>
          </div>
        </div>
      </div>

      {panelUser !== undefined && (
        <UserPanel
          user={panelUser}
          onClose={() => setPanelUser(undefined)}
          onSaved={handleSaved}
        />
      )}

      {confirmUser && (
        <DeleteDialog
          user={confirmUser}
          onCancel={() => setConfirmUser(null)}
          onConfirm={handleDelete}
        />
      )}
    </div>
  );
}
