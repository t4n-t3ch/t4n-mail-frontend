'use client';

import { useState, useEffect } from 'react';
import { api } from '../../lib/api';
import { initials } from '../../lib/utils';
import type { WorkspaceMember } from '../../types/api';

interface Props {
  workspaceId: string;
  threadId: string;
  assignedTo: string | null;
  onAssigned: () => void;
}

export function AssignDropdown({ workspaceId, threadId, assignedTo, onAssigned }: Props) {
  const [members, setMembers] = useState<WorkspaceMember[]>([]);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    api.get<WorkspaceMember[]>(`/api/workspaces/${workspaceId}/members`)
      .then(setMembers)
      .catch(console.error);
  }, [workspaceId]);

  async function assign(userId: string | null) {
    try {
      await api.patch(`/api/workspaces/${workspaceId}/threads/${threadId}`, { assignedTo: userId });
      onAssigned();
    } catch (err) {
      console.error(err);
    } finally {
      setOpen(false);
    }
  }

  const assigned = members.find(m => m.user.id === assignedTo);

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(o => !o)}
        className="flex items-center gap-1.5 text-xs text-gray-600 hover:text-gray-900 border border-gray-200 rounded-lg px-2.5 py-1.5 bg-white hover:bg-gray-50 transition-colors"
      >
        {assigned ? (
          <>
            <span className="w-5 h-5 rounded-full bg-brand-100 text-brand-700 text-xs flex items-center justify-center font-semibold">
              {initials(assigned.user.name)}
            </span>
            <span>{assigned.user.name}</span>
          </>
        ) : (
          <span className="text-gray-400">Unassigned</span>
        )}
        <span className="text-gray-400">▾</span>
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-full mt-1 w-52 bg-white border border-gray-200 rounded-xl shadow-lg z-20 py-1 overflow-hidden">
            <button
              onClick={() => assign(null)}
              className="w-full text-left px-3 py-2 text-xs text-gray-500 hover:bg-gray-50 transition-colors"
            >
              Unassign
            </button>
            <div className="border-t border-gray-100 my-1" />
            {members.map(m => (
              <button
                key={m.user.id}
                onClick={() => assign(m.user.id)}
                className="w-full text-left px-3 py-2 text-xs text-gray-700 hover:bg-brand-50 flex items-center gap-2 transition-colors"
              >
                <span className="w-6 h-6 rounded-full bg-brand-100 text-brand-700 text-xs flex items-center justify-center font-semibold">
                  {initials(m.user.name)}
                </span>
                <span>{m.user.name}</span>
                <span className="ml-auto text-gray-400 capitalize">{m.role}</span>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
