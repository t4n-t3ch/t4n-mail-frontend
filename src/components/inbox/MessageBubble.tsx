'use client';

import DOMPurify from 'isomorphic-dompurify';
import { cn, fullDate, initials } from '../../lib/utils';
import type { Message } from '../../types/api';

export function MessageBubble({ message }: { message: Message }) {
  const isOutbound = message.direction === 'outbound';

  const safeHtml = message.htmlBody
    ? DOMPurify.sanitize(message.htmlBody, { FORBID_TAGS: ['script', 'style', 'iframe'] })
    : null;

  return (
    <div className={cn('flex gap-3 group', isOutbound && 'flex-row-reverse')}>
      {/* Avatar */}
      <div className={cn(
        'flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold',
        isOutbound ? 'bg-brand-100 text-brand-700' : 'bg-gray-200 text-gray-600'
      )}>
        {initials(message.fromEmail.split('@')[0] ?? '?')}
      </div>

      {/* Bubble */}
      <div className={cn('max-w-[75%] space-y-1', isOutbound && 'items-end flex flex-col')}>
        <div className={cn(
          'rounded-2xl px-4 py-3 text-sm',
          isOutbound
            ? 'bg-brand-600 text-white rounded-tr-sm'
            : 'bg-white border border-gray-200 text-gray-800 rounded-tl-sm'
        )}>
          {safeHtml ? (
            <div
              className="email-body"
              dangerouslySetInnerHTML={{ __html: safeHtml }}
            />
          ) : (
            <p className="whitespace-pre-wrap">{message.textBody ?? '(empty message)'}</p>
          )}
        </div>
        <p className="text-xs text-gray-400 px-1">{fullDate(message.createdAt)}</p>
      </div>
    </div>
  );
}
