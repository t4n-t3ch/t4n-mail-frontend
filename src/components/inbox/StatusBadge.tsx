import { cn } from '../../lib/utils';
import type { ThreadStatus } from '../../types/api';

const styles: Record<ThreadStatus, string> = {
  open:    'bg-green-100 text-green-700',
  closed:  'bg-gray-100 text-gray-600',
  pending: 'bg-amber-100 text-amber-700',
};

export function StatusBadge({ status }: { status: ThreadStatus }) {
  return (
    <span className={cn('inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium', styles[status])}>
      {status}
    </span>
  );
}
