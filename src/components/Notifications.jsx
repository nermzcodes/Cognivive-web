import { useEffect, useMemo, useState } from "react";
import { Bell, CheckCheck, X } from "lucide-react";

const SURFACE =
  "relative rounded-3xl border border-white/30 bg-white/55 backdrop-blur-xl shadow-[0_24px_70px_rgba(17,24,39,0.12)]";

const STORAGE_KEY = "cognivive_notifications_v1";


function loadNotifications() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function NotificationItem({ item, onToggleRead, onRemove }) {
  return (
    <div
      className={[
        "group flex items-start gap-3 rounded-2xl p-3 shadow-sm shadow-black/5 ring-1 transition",
        item.read
          ? "bg-white/45 ring-black/8 opacity-80"
          : "bg-white/70 ring-black/10",
      ].join(" ")}
    >
      <div
        className={[
          "mt-1 h-2.5 w-2.5 rounded-full shrink-0",
          item.read ? "bg-black/15" : "bg-primary",
        ].join(" ")}
      />

      <div className="min-w-0 flex-1">
        <div
          className={[
            "text-sm leading-5",
            item.read ? "text-ink/70" : "text-ink font-medium",
          ].join(" ")}
        >
          {item.text}
        </div>
        <div className="mt-1 text-xs text-muted">{item.time}</div>
      </div>

      <div className="flex items-center gap-1 opacity-0 transition group-hover:opacity-100">
        <button
          type="button"
          onClick={() => onToggleRead(item.id)}
          className="grid h-8 w-8 place-items-center rounded-xl bg-white/70 text-muted ring-1 ring-black/10 transition hover:text-ink"
          aria-label={item.read ? "Mark as unread" : "Mark as read"}
          title={item.read ? "Mark as unread" : "Mark as read"}
        >
          <CheckCheck className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={() => onRemove(item.id)}
          className="grid h-8 w-8 place-items-center rounded-xl bg-white/70 text-muted ring-1 ring-black/10 transition hover:text-ink"
          aria-label="Dismiss notification"
          title="Dismiss notification"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

export default function Notifications() {
  const [items, setItems] = useState([]);
  const [showAll, setShowAll] = useState(false);

  useEffect(() => {
    setItems(loadNotifications());
  }, []);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items]);

  const unreadCount = useMemo(
    () => items.filter((item) => !item.read).length,
    [items]
  );

  const visibleItems = showAll ? items : items.slice(0, 3);

  function toggleRead(id) {
    setItems((current) =>
      current.map((item) =>
        item.id === id ? { ...item, read: !item.read } : item
      )
    );
  }

  function removeItem(id) {
    setItems((current) => current.filter((item) => item.id !== id));
  }

  function markAllRead() {
    setItems((current) => current.map((item) => ({ ...item, read: true })));
  }

  return (
    <aside className={[SURFACE, "p-5 overflow-hidden"].join(" ")}>
      <div className="pointer-events-none absolute inset-0 rounded-3xl bg-[radial-gradient(800px_circle_at_0%_0%,rgba(167,139,250,0.14),transparent_55%),radial-gradient(800px_circle_at_100%_50%,rgba(244,114,182,0.10),transparent_55%)]" />

      <div className="relative z-10">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="grid h-9 w-9 place-items-center rounded-2xl bg-white/70 ring-1 ring-black/10 shadow-sm shadow-black/5">
              <Bell className="h-4 w-4 text-primary" />
            </div>

            <div>
              <div className="font-semibold text-ink">Notifications</div>
              <div className="text-xs text-muted">
                {unreadCount} unread
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={markAllRead}
              className="text-xs text-muted transition hover:text-ink"
            >
              Mark all read
            </button>

            <button
              type="button"
              onClick={() => setShowAll((v) => !v)}
              className="text-xs text-muted transition hover:text-ink"
            >
              {showAll ? "Show less" : "See all"}
            </button>
          </div>
        </div>

        <div className="mt-4 space-y-3">
          {visibleItems.length ? (
            visibleItems.map((item) => (
              <NotificationItem
                key={item.id}
                item={item}
                onToggleRead={toggleRead}
                onRemove={removeItem}
              />
            ))
          ) : (
            <div className="rounded-2xl bg-white/45 p-4 text-sm text-muted ring-1 ring-black/10">
              You’re all caught up.
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}