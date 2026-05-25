import React, { useState } from 'react';
import type { UserProfile } from '../types';
import { SteepModal } from './common/SteepModal';
import { Building } from 'lucide-react';

interface CreateWorkspaceModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: UserProfile;
  onCreate: (name: string) => void;
  onLogout: () => void;
}

export const CreateWorkspaceModal: React.FC<CreateWorkspaceModalProps> = ({
  isOpen,
  onClose,
  user,
  onCreate,
  onLogout,
}) => {
  const [name, setName] = useState('');

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!name.trim()) return;
    onCreate(name.trim());
    setName('');
    onClose();
  };

  return (
    <SteepModal
      isOpen={isOpen}
      onClose={onClose}
      title="Create workspace"
      description="Enter the name of your new workspace. This is typically your organization or brand name."
      primaryAction={{
        label: 'Create workspace',
        onClick: handleSubmit,
        disabled: !name.trim(),
      }}
      cancelAction={{
        label: 'Cancel',
        onClick: onClose,
      }}
      maxWidthClass="max-w-[480px]"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-[12px] text-[var(--fg-muted)] mb-1.5 font-medium">
            Workspace name
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Acme Corp"
            autoFocus
            className="w-full bg-[var(--app-input)] border border-[var(--edge-card)] focus:border-[#4f46e5] rounded-xl px-3.5 py-2.5 text-[13px] text-[var(--fg-primary)] placeholder-[var(--fg-placeholder)] outline-none select-text transition-colors"
          />
        </div>

        <div className="flex items-center justify-between pt-1">
          <div>
            <div className="text-[12.5px] font-medium text-[var(--fg-primary)]">Logo</div>
            <div className="text-[11px] text-[var(--fg-subtle)] mt-0.5">
              200×200px recommended. Max 5Mb.
            </div>
          </div>
          <button
            type="button"
            className="w-10 h-10 rounded-xl bg-[var(--app-input)] border border-[var(--edge-card)] hover:border-[var(--edge-input-hover)] flex items-center justify-center text-[var(--fg-muted)] hover:text-[var(--fg-primary)] transition-colors cursor-pointer"
            title="Upload logo"
          >
            <Building className="w-4 h-4" />
          </button>
        </div>

        {/* User Identity Footer */}
        <div className="pt-4 border-t border-[var(--edge-modal-sep)] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-full overflow-hidden bg-[var(--app-avatar-outer)] border border-[var(--edge-avatar-outer)] shrink-0">
              {user.avatarUrl ? (
                <img src={user.avatarUrl} alt={user.name} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-[10px] font-bold text-[var(--fg-primary)] bg-[var(--app-avatar-bg)]">
                  {user.name.charAt(0).toUpperCase()}
                </div>
              )}
            </div>
            <div className="min-w-0">
              <div className="text-[12px] font-medium text-[var(--fg-primary)]">{user.name}</div>
              <div className="text-[11px] text-[var(--fg-subtle)] truncate">{user.email}</div>
            </div>
          </div>

          <button
            type="button"
            onClick={onLogout}
            className="px-3 py-1 rounded-full bg-[var(--app-btn-muted)] hover:bg-[var(--app-btn-muted-hover)] text-[var(--fg-secondary)] hover:text-[var(--fg-primary)] text-[11.5px] transition-colors cursor-pointer"
          >
            Log out
          </button>
        </div>
      </form>
    </SteepModal>
  );
};
