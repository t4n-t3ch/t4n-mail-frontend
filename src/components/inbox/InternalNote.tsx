'use client';

import { useState } from 'react';
import { api } from '../../lib/api';
import { relativeTime, initials } from '../../lib/utils';
import type { InternalNote } from '../../types/api';

interface Props {
  workspaceId: string;
  threadId: string;
  notes: InternalNote[];
  currentUserId: string;
  onRefresh: () => void;
}

export function InternalNotes({ workspaceId, threadId, notes, currentUserId, onRefresh }: Props) {
  const [content, setContent] = useState('');
  const [saving, setSaving] = useState(false);

  async function addNote() {
    if (!content.trim()) return;
    setSaving(true);
    try {
      await api.post(`/api/workspaces/${workspaceId}/threads/${threadId}/notes`, { content });
      setContent('');
      onRefresh();
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  }

  async function deleteNote(noteId: string) {
    try {
      await api.delete(`/api/workspaces/${workspaceId}/threads/${threadId}/notes/${noteId}`);
      onRefresh();
    } catch (err) {
      console.error(err);
    }
  }

  return (
    <div className="space-y-3">
      <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Internal notes</h3>

      {notes.length === 0 && (
        <p className="text-xs text-gray-400 italic">No notes yet.</p>
      )}

      {notes.map(note => (
        <div key={note.id} className="bg-amber-50 border border-amber-200 rounded-lg px-3 py-2.5 group">
          <div className="flex items-start gap-2">
            <div className="w-6 h-6 rounded-full bg-amber-200 text-amber-800 flex items-center justify-center text-xs font-semibold flex-shrink-0 mt-0.5">
              {initials(note.author.name)}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs text-gray-700 whitespace-pre-wrap">{note.content}</p>
              <div className="flex items-center justify-between mt-1.5">
                <span className="text-xs text-gray-400">{note.author.name} · {relativeTime(note.createdAt)}</span>
                {note.author.id === currentUserId && (
                  <button
                    onClick={() => deleteNote(note.id)}
                    className="text-xs text-red-400 hover:text-red-600 opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    Delete
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      ))}

      {/* Add note */}
      <div className="space-y-1.5">
        <textarea
          value={content}
          onChange={e => setContent(e.target.value)}
          placeholder="Add a private note…"
          rows={2}
          className="w-full px-3 py-2 text-xs border border-gray-200 rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-brand-500"
        />
        <button
          onClick={addNote}
          disabled={saving || !content.trim()}
          className="w-full text-xs bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-white font-medium py-1.5 rounded-lg transition-colors"
        >
          {saving ? 'Saving…' : 'Add note'}
        </button>
      </div>
    </div>
  );
}
