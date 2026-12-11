import { ArrowLeft, Ban, Hand } from "lucide-react";
import "./Home.css";
import "./Social.css";
import "./Messages.css";
import "./Safety.css";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { supabase } from "../supabaseClient";
import TopBar from "../components/TopBar";
import Avatar from "../components/Avatar";
import ReportButton from "../components/ReportButton";
import { BLOCK_CONFIRM, blockUser, unblockUser } from "../lib/safety";
import { useMyProfile } from "../lib/useMyProfile";

const FIELDS = "id, display_name, avatar_url, account_type";
const MAX_LENGTH = 2000;

function shortTime(iso) {
  const d = new Date(iso);
  const now = new Date();
  return d.toDateString() === now.toDateString()
    ? d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    : d.toLocaleDateString([], { month: "short", day: "numeric" });
}

function Messages() {
  const { conversationId } = useParams();
  const { me } = useMyProfile();

  const [conversations, setConversations] = useState([]);
  const [unread, setUnread] = useState({}); // conversation id -> unread count
  const [loadingList, setLoadingList] = useState(true);
  const [listError, setListError] = useState("");

  const [messages, setMessages] = useState([]);
  const [loadingThread, setLoadingThread] = useState(false);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");
  const [iBlocked, setIBlocked] = useState(false);

  // Refs let the realtime listener see the latest values without resubscribing
  const activeIdRef = useRef(conversationId);
  const conversationsRef = useRef([]);
  const threadBodyRef = useRef(null);

  useEffect(() => {
    activeIdRef.current = conversationId;
  }, [conversationId]);

  useEffect(() => {
    conversationsRef.current = conversations;
  }, [conversations]);

  const active = conversations.find((c) => c.id === conversationId);
  const otherOf = (c) => (c.user_a === me.id ? c.b : c.a);

  // ---------- data loading ----------
  const loadConversations = useCallback(async () => {
    if (!me) return;

    const { data, error } = await supabase
      .from("conversations")
      .select(
        `id, user_a, user_b, last_message_at, last_message_preview, last_sender_id,
         a:profiles!conversations_user_a_fkey (${FIELDS}),
         b:profiles!conversations_user_b_fkey (${FIELDS})`
      )
      .order("last_message_at", { ascending: false });

    if (error) {
      console.error(error.message);
      setListError(error.message);
    } else {
      setListError("");
      setConversations(data);
    }
    setLoadingList(false);
  }, [me]);

  const loadUnread = useCallback(async () => {
    if (!me) return;

    const { data, error } = await supabase
      .from("messages")
      .select("conversation_id")
      .is("read_at", null)
      .neq("sender_id", me.id)
      .limit(1000);

    if (error) {
      console.error(error.message);
      return;
    }

    const counts = {};
    (data || []).forEach((m) => {
      counts[m.conversation_id] = (counts[m.conversation_id] || 0) + 1;
    });
    setUnread(counts);
  }, [me]);

  const markRead = useCallback(
    async (convId) => {
      if (!me) return;

      await supabase
        .from("messages")
        .update({ read_at: new Date().toISOString() })
        .eq("conversation_id", convId)
        .neq("sender_id", me.id)
        .is("read_at", null);

      setUnread((u) => {
        if (!u[convId]) return u;
        const next = { ...u };
        delete next[convId];
        return next;
      });
    },
    [me]
  );

  useEffect(() => {
    loadConversations();
    loadUnread();
  }, [loadConversations, loadUnread]);

  // Messages of the open conversation
  useEffect(() => {
    if (!me || !conversationId) {
      setMessages([]);
      return;
    }

    let cancelled = false;

    async function loadThread() {
      setLoadingThread(true);
      setSendError("");

      const { data, error } = await supabase
        .from("messages")
        .select("*")
        .eq("conversation_id", conversationId)
        .order("created_at", { ascending: false })
        .limit(200);

      if (cancelled) return;

      if (error) console.error(error.message);
      setMessages((data || []).reverse());
      setLoadingThread(false);
      markRead(conversationId);
    }

    loadThread();
    return () => {
      cancelled = true;
    };
  }, [conversationId, me, markRead]);

  // Always show the newest message
  useEffect(() => {
    const el = threadBodyRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, conversationId]);

  // Move a conversation to the top of the list with its newest preview
  const bumpConversation = useCallback((msg) => {
    setConversations((prev) => {
      const index = prev.findIndex((c) => c.id === msg.conversation_id);
      if (index === -1) return prev;

      const updated = {
        ...prev[index],
        last_message_at: msg.created_at,
        last_message_preview: msg.body.slice(0, 80),
        last_sender_id: msg.sender_id,
      };
      return [updated, ...prev.filter((_, i) => i !== index)];
    });
  }, []);

  // ---------- realtime ----------
  useEffect(() => {
    if (!me) return;

    const channel = supabase
      .channel(`messages-page-${me.id}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages" },
        (payload) => {
          const msg = payload.new;
          const isOpen = msg.conversation_id === activeIdRef.current;
          const fromOther = msg.sender_id !== me.id;

          // A brand-new conversation started by someone else
          if (!conversationsRef.current.some((c) => c.id === msg.conversation_id)) {
            loadConversations();
          } else {
            bumpConversation(msg);
          }

          if (isOpen) {
            setMessages((prev) =>
              prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]
            );
            if (fromOther) markRead(msg.conversation_id);
          } else if (fromOther) {
            setUnread((u) => ({
              ...u,
              [msg.conversation_id]: (u[msg.conversation_id] || 0) + 1,
            }));
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [me, loadConversations, bumpConversation, markRead]);

  // ---------- sending ----------
  async function handleSend(e) {
    e.preventDefault();

    const body = draft.trim();
    if (!body || sending || !active) return;

    setSending(true);
    setSendError("");

    const { data, error } = await supabase
      .from("messages")
      .insert([{ conversation_id: conversationId, sender_id: me.id, body }])
      .select()
      .single();

    if (error) {
      // 42501 = refused by the security rules (e.g. a block between you two)
      setSendError(
        error.code === "42501"
          ? "You can't send messages to this user."
          : error.message
      );
    } else {
      setDraft("");
      setMessages((prev) => (prev.some((m) => m.id === data.id) ? prev : [...prev, data]));
      bumpConversation(data);
    }

    setSending(false);
  }

  function handleKeyDown(e) {
    // Enter sends, Shift+Enter adds a new line
    if (e.key === "Enter" && !e.shiftKey) {
      handleSend(e);
    }
  }

  const other = active && me ? otherOf(active) : null;
  const otherId = other?.id;

  // Did I block the person in this chat?
  useEffect(() => {
    if (!me || !otherId) {
      setIBlocked(false);
      return;
    }

    let cancelled = false;

    supabase
      .from("blocks")
      .select("blocked_id")
      .eq("blocker_id", me.id)
      .eq("blocked_id", otherId)
      .maybeSingle()
      .then(({ data }) => {
        if (!cancelled) setIBlocked(!!data);
      });

    return () => {
      cancelled = true;
    };
  }, [me, otherId]);

  async function handleBlockOther() {
    if (!window.confirm(BLOCK_CONFIRM)) return;

    const { error } = await blockUser(me.id, otherId);
    if (error) {
      alert(error.message);
      return;
    }
    setIBlocked(true);
  }

  async function handleUnblockOther() {
    const { error } = await unblockUser(me.id, otherId);
    if (error) {
      alert(error.message);
      return;
    }
    setIBlocked(false);
  }

  return (
    <div className="home-container">
      <TopBar />

      <main className="messages-main">
        <div className={`messages-layout ${conversationId ? "has-active" : ""}`}>
          {/* ---- left: conversations ---- */}
          <aside className="conv-list">
            <h3>Messages</h3>

            {loadingList ? (
              <p className="conv-empty">Loading...</p>
            ) : listError ? (
              <p className="conv-empty">Could not load conversations: {listError}</p>
            ) : conversations.length === 0 ? (
              <p className="conv-empty">
                No conversations yet. Open a profile or a supplier listing and
                click Message to start one.
              </p>
            ) : (
              conversations.map((c) => {
                const o = otherOf(c);
                const count = unread[c.id] || 0;

                return (
                  <Link
                    to={`/messages/${c.id}`}
                    key={c.id}
                    className={`conv-item ${c.id === conversationId ? "active" : ""}`}
                  >
                    <Avatar name={o?.display_name} url={o?.avatar_url} size={44} />

                    <div className="conv-text">
                      <div className="conv-top">
                        <h4>{o?.display_name || "EverAfter User"}</h4>
                        <span className="conv-time">{shortTime(c.last_message_at)}</span>
                      </div>

                      <p className={`conv-preview ${count ? "unread" : ""}`}>
                        {c.last_message_preview
                          ? `${c.last_sender_id === me.id ? "You: " : ""}${c.last_message_preview}`
                          : <>Say hello <Hand size={14} style={{ verticalAlign: "-2px" }} /></>}
                      </p>
                    </div>

                    {count > 0 && <span className="unread-badge">{count}</span>}
                  </Link>
                );
              })
            )}
          </aside>

          {/* ---- right: open conversation ---- */}
          <section className="thread">
            {!conversationId ? (
              <div className="thread-placeholder">
                Select a conversation to start chatting.
              </div>
            ) : !active ? (
              <div className="thread-placeholder">
                {loadingList ? "Loading..." : "Conversation not found."}
              </div>
            ) : (
              <>
                <div className="thread-header">
                  <Link to="/messages" className="thread-back"><ArrowLeft size={20} /></Link>
                  <Link to={`/profile/${other.id}`}>
                    <Avatar name={other.display_name} url={other.avatar_url} size={40} />
                    <div>
                      <h4>{other.display_name || "EverAfter User"}</h4>
                      <span>
                        {other.account_type === "supplier" ? "Wedding Supplier" : "Couple"}
                      </span>
                    </div>
                  </Link>

                  <div className="thread-actions">
                    <ReportButton
                      targetType="profile"
                      targetId={other.id}
                      reportedUserId={other.id}
                    />
                    {!iBlocked && (
                      <button className="report-link" onClick={handleBlockOther}>
                        <Ban size={14} /> Block
                      </button>
                    )}
                  </div>
                </div>

                <div className="thread-body" ref={threadBodyRef}>
                  {loadingThread ? (
                    <p>Loading messages...</p>
                  ) : messages.length === 0 ? (
                    <p style={{ color: "#999", fontSize: 13, textAlign: "center" }}>
                      No messages yet. Say hello!
                    </p>
                  ) : (
                    messages.map((m) => (
                      <div
                        key={m.id}
                        className={`bubble ${m.sender_id === me.id ? "mine" : "theirs"}`}
                      >
                        {m.body}
                        <span className="bubble-time">{shortTime(m.created_at)}</span>
                      </div>
                    ))
                  )}
                </div>

                {sendError && <p className="thread-error">{sendError}</p>}

                {iBlocked ? (
                  <div className="thread-blocked">
                    <span>You blocked this user, so you can't send messages.</span>
                    <button className="modal-btn secondary" onClick={handleUnblockOther}>
                      Unblock
                    </button>
                  </div>
                ) : (
                <form className="thread-form" onSubmit={handleSend}>
                  <textarea
                    rows={1}
                    value={draft}
                    maxLength={MAX_LENGTH}
                    placeholder="Write a message..."
                    onChange={(e) => setDraft(e.target.value)}
                    onKeyDown={handleKeyDown}
                  />
                  <button
                    type="submit"
                    className="thread-send"
                    disabled={sending || !draft.trim()}
                  >
                    Send
                  </button>
                </form>
                )}
              </>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}

export default Messages;
