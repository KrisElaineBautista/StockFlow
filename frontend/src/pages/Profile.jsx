import { useState } from 'react';
import { ImagePlus, Loader2, Trash2 } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import Avatar from '../components/Avatar';

export default function Profile() {
  const { user, updateUser } = useAuth();
  const { showToast } = useToast();
  const [uploading, setUploading] = useState(false);

  async function handleSelect(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const { url } = await api.uploadImage(file);
      const updated = await api.setAvatar(url);
      updateUser({ avatarUrl: updated.avatarUrl });
      showToast('Profile photo updated');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  }

  async function handleRemove() {
    try {
      const updated = await api.setAvatar(null);
      updateUser({ avatarUrl: updated.avatarUrl });
      showToast('Profile photo removed');
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  return (
    <div className="mx-auto max-w-sm">
      <h2 className="mb-5 text-xl font-semibold text-slate-900 dark:text-white">Profile</h2>

      <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-950">
        <div className="flex flex-col items-center text-center">
          <Avatar name={user?.name} avatarUrl={user?.avatarUrl} size="h-24 w-24" textSize="text-3xl" className="mb-4" />

          <p className="text-base font-medium text-slate-900 dark:text-white">{user?.name}</p>
          <p className="mb-4 text-sm text-slate-500 dark:text-slate-400">
            {user?.role === 'ADMIN' ? 'Administrator' : 'Staff'} · {user?.email}
          </p>

          <div className="flex gap-2">
            <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800">
              {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}
              {uploading ? 'Uploading...' : user?.avatarUrl ? 'Change photo' : 'Upload photo'}
              <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={handleSelect} disabled={uploading} className="hidden" />
            </label>

            {user?.avatarUrl && (
              <button
                onClick={handleRemove}
                className="flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-red-500 hover:bg-red-50 dark:border-slate-700 dark:hover:bg-red-500/10"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
