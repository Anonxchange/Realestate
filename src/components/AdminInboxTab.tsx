import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  FileSignature,
  Inbox,
  Mail,
  Plus,
  Search,
  Send,
  UserCheck,
} from 'lucide-react';
import {
  useFirebase,
  type PortalMessageRecord,
  type SentLegalDocumentRecord,
} from '../context/FirebaseContext';
import { LegalDocumentSignModal } from './LegalDocumentSignModal';

interface ClientThreadSummary {
  email: string;
  name: string;
  uid?: string;
  budgetRange?: string;
  preferredRegions?: string;
  messages: PortalMessageRecord[];
  unreadCount: number;
  lastMessageAt: number;
}

interface AdminInboxTabProps {
  initialClientEmail?: string;
  initialClientName?: string;
  onDraftLegalDocForClient?: (client: { email: string; name: string }) => void;
  onComposeEmailForClient?: (client: { email: string; name: string }) => void;
}

export function AdminInboxTab({
  initialClientEmail = '',
  initialClientName = '',
  onDraftLegalDocForClient,
  onComposeEmailForClient,
}: AdminInboxTabProps) {
  const {
    allAdminClients,
    allAdminInquiries,
    allAdminMessages,
    allAdminLegalDocuments,
    sendPortalMessage,
    markPortalThreadRead,
  } = useFirebase();

  const [search, setSearch] = useState('');
  const [selectedEmail, setSelectedEmail] = useState(
    initialClientEmail.toLowerCase()
  );
  const [newRecipientMode, setNewRecipientMode] = useState(false);
  const [customEmail, setCustomEmail] = useState('');
  const [customName, setCustomName] = useState('');

  const [subject, setSubject] = useState('');
  const [propertyTitle, setPropertyTitle] = useState('');
  const [messageBody, setMessageBody] = useState('');
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [inspectDoc, setInspectDoc] = useState<SentLegalDocumentRecord | null>(
    null
  );
  const threadEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (initialClientEmail) {
      setSelectedEmail(initialClientEmail.toLowerCase());
      setNewRecipientMode(false);
    }
  }, [initialClientEmail]);

  const legalDocById = useMemo(() => {
    const map = new Map<string, SentLegalDocumentRecord>();
    for (const d of allAdminLegalDocuments) {
      map.set(d.id, d);
    }
    return map;
  }, [allAdminLegalDocuments]);

  const threads = useMemo<ClientThreadSummary[]>(() => {
    const map = new Map<string, ClientThreadSummary>();

    const ensureEntry = (
      rawEmail: string,
      fallbackName: string,
      extra?: { uid?: string; budgetRange?: string; preferredRegions?: string }
    ) => {
      const email = rawEmail.trim().toLowerCase();
      if (!email) return null;
      const existing = map.get(email);
      if (existing) {
        if (!existing.uid && extra?.uid) existing.uid = extra.uid;
        if (!existing.budgetRange && extra?.budgetRange)
          existing.budgetRange = extra.budgetRange;
        if (!existing.preferredRegions && extra?.preferredRegions)
          existing.preferredRegions = extra.preferredRegions;
        if (
          existing.name === email.split('@')[0] &&
          fallbackName &&
          fallbackName !== 'Private Client'
        ) {
          existing.name = fallbackName;
        }
        return existing;
      }
      const created: ClientThreadSummary = {
        email,
        name: fallbackName || email.split('@')[0] || 'Private Client',
        uid: extra?.uid,
        budgetRange: extra?.budgetRange,
        preferredRegions: extra?.preferredRegions,
        messages: [],
        unreadCount: 0,
        lastMessageAt: 0,
      };
      map.set(email, created);
      return created;
    };

    for (const client of allAdminClients) {
      ensureEntry(client.email, client.displayName, {
        uid: client.uid,
        budgetRange: client.budgetRange,
        preferredRegions: client.preferredRegions,
      });
    }

    for (const inq of allAdminInquiries) {
      ensureEntry(inq.email, inq.fullName);
    }

    if (initialClientEmail) {
      ensureEntry(initialClientEmail, initialClientName || 'Private Client');
    }

    for (const msg of allAdminMessages) {
      const entry = ensureEntry(msg.clientEmail, msg.clientName, {
        uid: msg.clientUid,
      });
      if (!entry) continue;
      entry.messages.push(msg);
      if (msg.senderRole === 'client' && !msg.readByAdmin) {
        entry.unreadCount += 1;
      }
      const ts = msg.createdAt?.toMillis() ?? 0;
      if (ts > entry.lastMessageAt) entry.lastMessageAt = ts;
    }

    return Array.from(map.values()).sort((a, b) => {
      if (b.unreadCount !== a.unreadCount) return b.unreadCount - a.unreadCount;
      if (b.lastMessageAt !== a.lastMessageAt) {
        return b.lastMessageAt - a.lastMessageAt;
      }
      return a.name.localeCompare(b.name);
    });
  }, [
    allAdminClients,
    allAdminInquiries,
    allAdminMessages,
    initialClientEmail,
    initialClientName,
  ]);

  const filteredThreads = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return threads;
    return threads.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.email.toLowerCase().includes(q) ||
        (t.preferredRegions || '').toLowerCase().includes(q)
    );
  }, [threads, search]);

  const activeThread = useMemo(
    () => threads.find((t) => t.email === selectedEmail) || null,
    [threads, selectedEmail]
  );

  // Auto-select first thread if none selected and not composing to a new client
  useEffect(() => {
    if (!selectedEmail && !newRecipientMode && threads.length > 0) {
      setSelectedEmail(threads[0].email);
    }
  }, [selectedEmail, newRecipientMode, threads]);

  // Mark active thread read when opened
  useEffect(() => {
    if (activeThread && activeThread.unreadCount > 0) {
      void markPortalThreadRead(activeThread.email);
    }
  }, [activeThread, markPortalThreadRead]);

  useEffect(() => {
    if (threadEndRef.current) {
      threadEndRef.current.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [activeThread?.messages.length, selectedEmail]);

  async function handleSendMessage(e: React.FormEvent) {
    e.preventDefault();
    setNotice(null);

    const targetEmail = newRecipientMode
      ? customEmail.trim().toLowerCase()
      : activeThread?.email || '';
    const targetName = newRecipientMode
      ? customName.trim() || targetEmail.split('@')[0] || 'Private Client'
      : activeThread?.name || 'Private Client';

    if (!targetEmail || !targetEmail.includes('@')) {
      setNotice({
        type: 'error',
        text: 'Select a client or enter a valid client email address.',
      });
      return;
    }
    if (!messageBody.trim()) {
      setNotice({ type: 'error', text: 'Write a message before sending.' });
      return;
    }

    setSending(true);
    try {
      await sendPortalMessage({
        clientUid: newRecipientMode ? undefined : activeThread?.uid,
        clientEmail: targetEmail,
        clientName: targetName,
        subject: subject.trim(),
        propertyTitle: propertyTitle.trim(),
        body: messageBody.trim(),
        senderRole: 'admin',
      });
      setMessageBody('');
      setSubject('');
      setPropertyTitle('');
      if (newRecipientMode) {
        setSelectedEmail(targetEmail);
        setNewRecipientMode(false);
        setCustomEmail('');
        setCustomName('');
      }
      setNotice({
        type: 'success',
        text: `Delivered straight to ${targetName}'s Client Portal Inbox.`,
      });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to deliver message.',
      });
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="veloras-inbox-studio">
      <div className="veloras-docstudio-header">
        <div>
          <h2 className="veloras-docstudio-title">
            Client Portal Inbox &amp; Direct Advisory Messaging
          </h2>
          <p className="veloras-docstudio-sub">
            Send private messages directly to any client&apos;s in-app portal
            inbox, respond to client inquiries, and track dispatched POA
            signatures in one ledger.
          </p>
        </div>

        <button
          type="button"
          className="veloras-portal-primary-btn"
          onClick={() => {
            setNewRecipientMode(true);
            setNotice(null);
          }}
        >
          <Plus size={15} />
          <span>Message Any Client</span>
        </button>
      </div>

      {notice && (
        <p
          className={
            notice.type === 'error'
              ? 'veloras-portal-error'
              : 'veloras-saved-notice'
          }
          style={{ marginTop: 0, maxWidth: 'none' }}
          role="status"
        >
          {notice.text}
        </p>
      )}

      <div className="veloras-inbox-layout">
        {/* Left Pane: Client Directory & Conversations */}
        <aside className="veloras-inbox-rail" aria-label="Client conversations">
          <div className="veloras-inbox-search">
            <Search size={14} />
            <input
              type="text"
              placeholder="Search client or email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="veloras-inbox-thread-list">
            {filteredThreads.length === 0 ? (
              <p className="veloras-docstudio-rail-empty">
                No matching clients. Use &ldquo;Message Any Client&rdquo; above
                to start a private inbox thread by email.
              </p>
            ) : (
              filteredThreads.map((thread) => {
                const isSelected =
                  !newRecipientMode && selectedEmail === thread.email;
                const lastMsg = thread.messages[thread.messages.length - 1];
                return (
                  <button
                    key={thread.email}
                    type="button"
                    className={`veloras-inbox-thread-item${
                      isSelected ? ' is-selected' : ''
                    }`}
                    onClick={() => {
                      setNewRecipientMode(false);
                      setSelectedEmail(thread.email);
                      setNotice(null);
                    }}
                  >
                    <div className="veloras-inbox-thread-top">
                      <strong>{thread.name}</strong>
                      {thread.unreadCount > 0 ? (
                        <span className="veloras-inbox-unread-dot">
                          {thread.unreadCount}
                        </span>
                      ) : lastMsg?.createdAt ? (
                        <span className="veloras-inbox-time">
                          {lastMsg.createdAt.toDate().toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                          })}
                        </span>
                      ) : null}
                    </div>
                    <span className="veloras-inbox-thread-email">
                      {thread.email}
                    </span>
                    <p className="veloras-inbox-thread-preview">
                      {lastMsg
                        ? `${lastMsg.senderRole === 'admin' ? 'You: ' : ''}${lastMsg.subject || lastMsg.body}`
                        : thread.budgetRange
                          ? `Registered client · ${thread.budgetRange}`
                          : 'No portal messages yet'}
                    </p>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* Right Pane: Active Conversation + Composer */}
        <section className="veloras-inbox-main">
          {newRecipientMode ? (
            <div className="veloras-inbox-new-banner">
              <div>
                <h3>New Direct Client Portal Message</h3>
                <p>
                  Enter any client&apos;s email below. When they sign into their
                  Aurelian Client Portal, your message appears immediately in
                  their Advisor Inbox.
                </p>
              </div>
              <div className="veloras-inbox-new-grid">
                <div className="single-field-wrapper">
                  <label htmlFor="inbox-custom-email">Client Email *</label>
                  <input
                    id="inbox-custom-email"
                    type="email"
                    className="form-field w-input"
                    placeholder="client@domain.com"
                    value={customEmail}
                    onChange={(e) => setCustomEmail(e.target.value)}
                  />
                </div>
                <div className="single-field-wrapper">
                  <label htmlFor="inbox-custom-name">Client Name</label>
                  <input
                    id="inbox-custom-name"
                    type="text"
                    className="form-field w-input"
                    placeholder="e.g. Alexander Sterling"
                    value={customName}
                    onChange={(e) => setCustomName(e.target.value)}
                  />
                </div>
              </div>
            </div>
          ) : activeThread ? (
            <div className="veloras-inbox-chat-head">
              <div>
                <h3>{activeThread.name}</h3>
                <p>
                  {activeThread.email}
                  {activeThread.budgetRange
                    ? ` · Budget ${activeThread.budgetRange}`
                    : ''}
                  {activeThread.preferredRegions
                    ? ` · ${activeThread.preferredRegions}`
                    : ''}
                </p>
              </div>
              <div className="veloras-inbox-chat-actions">
                {onDraftLegalDocForClient && (
                  <button
                    type="button"
                    className="veloras-portal-outline-btn sm"
                    onClick={() =>
                      onDraftLegalDocForClient({
                        email: activeThread.email,
                        name: activeThread.name,
                      })
                    }
                  >
                    <FileSignature size={13} />
                    <span>Send POA / Legal Doc</span>
                  </button>
                )}
                {onComposeEmailForClient && (
                  <button
                    type="button"
                    className="veloras-portal-outline-btn sm"
                    onClick={() =>
                      onComposeEmailForClient({
                        email: activeThread.email,
                        name: activeThread.name,
                      })
                    }
                  >
                    <Mail size={13} />
                    <span>Send External Email</span>
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="veloras-inbox-empty-state">
              <Inbox size={26} />
              <h3>Select a Client Conversation</h3>
              <p>
                Choose any registered client on the left or click &ldquo;Message
                Any Client&rdquo; to dispatch a private portal note.
              </p>
            </div>
          )}

          {/* Message Stream */}
          {!newRecipientMode && activeThread && (
            <div className="veloras-inbox-stream">
              {activeThread.messages.length === 0 ? (
                <div className="veloras-inbox-empty-thread">
                  <UserCheck size={20} />
                  <p>
                    Start a private advisory thread with{' '}
                    <strong>{activeThread.name}</strong>. Messages sent here
                    appear live inside their Client Portal Inbox.
                  </p>
                </div>
              ) : (
                activeThread.messages.map((msg) => {
                  const isAdminMsg = msg.senderRole === 'admin';
                  const linkedDoc = msg.linkedDocId
                    ? legalDocById.get(msg.linkedDocId) || null
                    : null;
                  return (
                    <article
                      key={msg.id}
                      className={`veloras-inbox-bubble ${
                        isAdminMsg ? 'is-outgoing' : 'is-incoming'
                      }`}
                    >
                      <div className="veloras-inbox-bubble-meta">
                        <strong>
                          {isAdminMsg
                            ? `${msg.senderName} · Advisory Desk`
                            : msg.senderName}
                        </strong>
                        <span>
                          {msg.createdAt
                            ? msg.createdAt.toDate().toLocaleString('en-US', {
                                dateStyle: 'medium',
                                timeStyle: 'short',
                              })
                            : 'Just now'}
                        </span>
                      </div>
                      {msg.subject && (
                        <h4 className="veloras-inbox-bubble-subject">
                          {msg.subject}
                        </h4>
                      )}
                      {msg.propertyTitle && (
                        <p className="veloras-inbox-bubble-prop">
                          Property: {msg.propertyTitle}
                        </p>
                      )}
                      <p className="veloras-inbox-bubble-body">{msg.body}</p>

                      {linkedDoc && (
                        <div className="veloras-inbox-doc-attachment">
                          <div>
                            <strong>{linkedDoc.title}</strong>
                            <span>
                              {linkedDoc.docNumber} ·{' '}
                              {linkedDoc.status === 'signed'
                                ? `Signed by ${linkedDoc.signerName}`
                                : linkedDoc.status === 'void'
                                  ? 'Voided'
                                  : 'Awaiting client signature'}
                            </span>
                          </div>
                          <button
                            type="button"
                            className="veloras-portal-outline-btn sm"
                            onClick={() => setInspectDoc(linkedDoc)}
                          >
                            {linkedDoc.status === 'signed' ? (
                              <>
                                <CheckCircle2 size={13} />
                                <span>View Signed Copy</span>
                              </>
                            ) : (
                              <>
                                <FileSignature size={13} />
                                <span>Inspect Document</span>
                              </>
                            )}
                          </button>
                        </div>
                      )}
                    </article>
                  );
                })
              )}
              <div ref={threadEndRef} />
            </div>
          )}

          {/* Bottom Composer */}
          {(newRecipientMode || activeThread) && (
            <form
              className="veloras-inbox-composer"
              onSubmit={handleSendMessage}
            >
              <div className="veloras-inbox-composer-meta">
                <input
                  type="text"
                  className="form-field w-input"
                  placeholder="Optional subject (e.g. Private Viewing Confirmed, Wire Instructions)"
                  maxLength={180}
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                />
                <input
                  type="text"
                  className="form-field w-input"
                  placeholder="Optional property reference"
                  maxLength={140}
                  value={propertyTitle}
                  onChange={(e) => setPropertyTitle(e.target.value)}
                />
              </div>
              <div className="veloras-inbox-composer-row">
                <textarea
                  rows={3}
                  className="form-field w-input"
                  placeholder={
                    newRecipientMode
                      ? 'Write your private message for the client portal inbox...'
                      : `Write a private message to ${activeThread?.name || 'client'}...`
                  }
                  maxLength={6000}
                  value={messageBody}
                  onChange={(e) => setMessageBody(e.target.value)}
                />
                <button
                  type="submit"
                  className="veloras-portal-primary-btn"
                  disabled={sending}
                >
                  <Send size={14} />
                  <span>{sending ? 'Sending...' : 'Send to Inbox'}</span>
                </button>
              </div>
            </form>
          )}
        </section>
      </div>

      {inspectDoc && (
        <LegalDocumentSignModal
          document={inspectDoc}
          canSign={false}
          onClose={() => setInspectDoc(null)}
        />
      )}
    </div>
  );
}
