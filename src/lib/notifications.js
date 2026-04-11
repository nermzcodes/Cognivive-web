const STORAGE_KEY = "cognivive_notifications_v1";
const EVENT_NAME = "cognivive_notifications_updated";

function getStored() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

function setStored(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  window.dispatchEvent(new CustomEvent(EVENT_NAME, { detail: data }));
}

function makeId() {
  return `${Date.now()}_${Math.random().toString(36).slice(2)}`;
}

export function addNotification({ text, time = "Just now" }) {
  const items = getStored();
  items.unshift({ id: makeId(), text, time, read: false });
  setStored(items.slice(0, 20));
}

export function markAllRead() {
  const items = getStored();
  setStored(items.map((n) => ({ ...n, read: true })));
}

export function removeNotification(id) {
  setStored(getStored().filter((n) => n.id !== id));
}

export function getNotifications() {
  return getStored();
}

export function onNotificationsChange(cb) {
  const handler = (e) => cb(e.detail);
  window.addEventListener(EVENT_NAME, handler);
  return () => window.removeEventListener(EVENT_NAME, handler);
}

