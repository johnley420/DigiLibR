import { useState } from 'react';
import { LoaderCircle, LogOut } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useAuth } from '../../hooks/useAuth';
import { getApiErrorMessage } from '../../services/api';
import type { Role } from '../../types/auth';

export function LogoutButton({ role, onNavigate }: { role: Role; onNavigate?: () => void }) {
  const { logout, refresh } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  async function signOut() {
    setLoading(true);
    try {
      await logout();
      onNavigate?.();
      navigate(`/${role}/login`, { replace: true });
      toast.success('You have been signed out.');
    } catch (error) {
      toast.error(getApiErrorMessage(error));
      await refresh();
    } finally { setLoading(false); }
  }
  return <button className="sidebar-link w-full disabled:opacity-60" type="button" disabled={loading} aria-busy={loading || undefined} onClick={() => { void signOut(); }}>
    {loading ? <LoaderCircle size={18} className="animate-spin" aria-hidden="true" /> : <LogOut size={18} aria-hidden="true" />}{loading ? 'Signing out…' : 'Logout'}
  </button>;
}
