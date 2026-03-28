'use client';

import { useState, useEffect } from 'react';
import { api } from '../../lib/api';
import type { Tag, ThreadTag } from '../../types/api';

interface Props {
  workspaceId: string;
  threadId: string;
  threadTags: ThreadTag[];
  onChanged: () => void;
}

export function TagPicker({ workspaceId, threadId, threadTags, onChanged }: Props) {
  const [allTags, setAllTags] = useState<Tag[]>([]);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    api.get<Tag[]>(`/api/workspaces/${workspaceId}/tags`)
      .then(setAllTags)
      .catch(console.error);
  }, [workspaceId]);

  const activeIds = new Set(threadTags.map(tt => tt.tagId));

  async function toggle(tagId: string) {
    try {
      if (activeIds.has(tagId)) {
        await api.delete(`/api/workspaces/${workspaceId}/threads/${threadId}/tags/${tagId}`);
      } else {
        await api.post(`/api/workspaces/${workspaceId}/threads/${threadId}/tags`, { tagId });
      }
      onChanged();
    } catch (err) {
      console.error(err);
    }
  }

  return (
    <div className="relative flex items-center gap-1.5">
      {/* Active tags */}
      {threadTags.map(tt => (
        <span
          key={tt.tagId}
          className="inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full"
          style={{ background: tt.tag.color + '22', color: tt.tag.color }}
        >
          {tt.tag.name}
        </span>
      ))}

      <button
        onClick={() => setOpen(o => !o)}
        className="text-xs text-gray-400 hover:text-gray-600 border border-dashed border-gray-300 rounded-full px-2 py-0.5 transition-colors"
      >
        + Tag
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div className="absolute left-0 top-full mt-1 w-48 bg-white border border-gray-200 rounded-xl shadow-lg z-20 py-1 overflow-hidden">
            {allTags.length === 0 && (
              <p className="text-xs text-gray-400 px-3 py-2">No tags yet. Create one in settings.</p>
            )}
            {allTags.map(tag => (
              <button
                key={tag.id}
                onClick={() => toggle(tag.id)}
                className="w-full text-left px-3 py-2 text-xs hover:bg-gray-50 flex items-center gap-2 transition-colors"
              >
                <span
                  className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                  style={{ background: tag.color }}
                />
                <span className="text-gray-700">{tag.name}</span>
                {activeIds.has(tag.id) && <span className="ml-auto text-brand-500">✓</span>}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
