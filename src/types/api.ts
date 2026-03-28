// ─── Auth ─────────────────────────────────────────────────────────────────────

export interface User {
  id: string;
  email: string;
  name: string;
  createdAt: string;
}

export interface AuthResponse {
  user: User;
  token: string;
}

// ─── Workspace ────────────────────────────────────────────────────────────────

export interface Workspace {
  id: string;
  name: string;
  slug: string;
  ownerId: string;
  createdAt: string;
}

export interface WorkspaceMember {
  id: string;
  role: 'owner' | 'admin' | 'member';
  user: Pick<User, 'id' | 'name' | 'email'>;
}

// ─── Mailbox ──────────────────────────────────────────────────────────────────

export interface Mailbox {
  id: string;
  workspaceId: string;
  emailAddress: string;
  displayName: string;
  provider: 'mailgun' | 'resend';
  createdAt: string;
}

// ─── Thread ───────────────────────────────────────────────────────────────────

export type ThreadStatus = 'open' | 'closed' | 'pending';

export interface Thread {
  id: string;
  workspaceId: string;
  mailboxId: string;
  subject: string;
  status: ThreadStatus;
  assignedTo: string | null;
  contactId: string | null;
  lastMessageAt: string | null;
  createdAt: string;
  contact?: Contact;
  assignee?: Pick<User, 'id' | 'name' | 'email'> | null;
  threadTags?: ThreadTag[];
  _count?: { messages: number };
}

export interface ThreadTag {
  threadId: string;
  tagId: string;
  tag: Tag;
}

// ─── Message ──────────────────────────────────────────────────────────────────

export type MessageDirection = 'inbound' | 'outbound';

export interface Message {
  id: string;
  threadId: string;
  fromEmail: string;
  toEmail: string;
  subject: string | null;
  htmlBody: string | null;
  textBody: string | null;
  direction: MessageDirection;
  providerId: string | null;
  createdAt: string;
}

// ─── Contact ──────────────────────────────────────────────────────────────────

export interface Contact {
  id: string;
  workspaceId: string;
  email: string;
  name: string | null;
  company: string | null;
  createdAt: string;
}

// ─── Tag ──────────────────────────────────────────────────────────────────────

export interface Tag {
  id: string;
  workspaceId: string;
  name: string;
  color: string;
}

// ─── Internal Note ────────────────────────────────────────────────────────────

export interface InternalNote {
  id: string;
  threadId: string;
  content: string;
  createdAt: string;
  author: Pick<User, 'id' | 'name' | 'email'>;
}

// ─── AI ───────────────────────────────────────────────────────────────────────

export interface AiResult {
  output: string;
  model: string;
}

// ─── Pagination ───────────────────────────────────────────────────────────────

export interface PaginatedResponse<T> {
  threads: T[];
  total: number;
  page: number;
  limit: number;
}
