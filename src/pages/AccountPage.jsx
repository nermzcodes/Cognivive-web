import { useEffect, useMemo, useState } from "react";
import { Camera, Mail, Phone, Shield, Bell } from "lucide-react";

function getStoredJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function setStoredJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
}

function initials(name) {
  const parts = String(name || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (!parts.length) return "U";
  const a = parts[0][0] || "U";
  const b = parts.length > 1 ? parts[parts.length - 1][0] : "";
  return (a + b).toUpperCase();
}

function cn(...xs) {
  return xs.filter(Boolean).join(" ");
}

function Section({ title, subtitle, icon: Icon, children, right }) {
  return (
    <div className="rounded-3xl bg-card shadow-sm ring-1 ring-black/5 p-6">
      <div className="flex items-start justify-between gap-6">
        <div className="flex items-center gap-2">
          <div className="h-9 w-9 rounded-2xl bg-primary/10 grid place-items-center">
            <Icon className="h-5 w-5 text-primary" />
          </div>
          <div>
            <div className="font-bold text-ink">{title}</div>
            {subtitle && <div className="text-sm text-muted">{subtitle}</div>}
          </div>
        </div>
        {right}
      </div>
      <div className="mt-5">{children}</div>
    </div>
  );
}

function Row({ label, hint, right }) {
  return (
    <div className="flex items-center justify-between py-3">
      <div>
        <div className="font-medium text-ink">{label}</div>
        {hint && <div className="text-sm text-muted">{hint}</div>}
      </div>
      {right}
    </div>
  );
}

function Toggle({ checked, onChange }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className={`h-10 w-16 rounded-full p-1 transition ring-1 ${
        checked
          ? "bg-primary/80 ring-primary/30"
          : "bg-black/5 ring-black/10"
      }`}
    >
      <div
        className={`h-8 w-8 rounded-full bg-card transition ${
          checked ? "translate-x-6" : "translate-x-0"
        }`}
      />
    </button>
  );
}

function StickyPanel({ title, subtitle, icon: Icon, children }) {
  return (
    <div className="lg:sticky lg:top-6">
      <div className="rounded-3xl bg-card shadow-sm ring-1 ring-black/5 p-6">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-2xl bg-primary/10 grid place-items-center">
            <Icon className="h-5 w-5 text-primary" />
          </div>
          <div>
            <div className="font-bold text-ink">{title}</div>
            {subtitle && <div className="text-sm text-muted">{subtitle}</div>}
          </div>
        </div>
        <div className="mt-5">{children}</div>
      </div>
    </div>
  );
}

export default function AccountPage() {
  const [profile, setProfile] = useState(() =>
    getStoredJson("cognivive_profile", {
      name: "",
      role: "Student",
      email: "",
      phone: "",
    })
  );

  const [prefs, setPrefs] = useState(() =>
    getStoredJson("cognivive_account_prefs", {
      reminders: true,
      productUpdates: true,
      marketingEmails: false,
      twoFactor: false,
    })
  );

  useEffect(() => {
    setStoredJson("cognivive_profile", profile);
  }, [profile]);

  useEffect(() => {
    setStoredJson("cognivive_account_prefs", prefs);
  }, [prefs]);

  return (
    <div className="min-w-0">

      <div className="rounded-3xl bg-card shadow-sm ring-1 ring-black/5 p-8">
        <div className="text-sm text-muted">Account</div>
        <h1 className="mt-1 text-3xl font-extrabold text-ink">
          Profile and security
        </h1>
        <p className="mt-2 text-muted">
          Manage your profile and sign-in security.
        </p>
      </div>


      <div className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">


        <div>
          <Section
            title="Profile"
            subtitle="Your personal details."
            icon={Camera}
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <input
                value={profile.name}
                onChange={(e) =>
                  setProfile((p) => ({ ...p, name: e.target.value }))
                }
                placeholder="Name"
                className="rounded-2xl bg-card ring-1 ring-black/10 px-4 py-3"
              />
              <input
                value={profile.role}
                onChange={(e) =>
                  setProfile((p) => ({ ...p, role: e.target.value }))
                }
                placeholder="Role"
                className="rounded-2xl bg-card ring-1 ring-black/10 px-4 py-3"
              />
              <input
                value={profile.email}
                onChange={(e) =>
                  setProfile((p) => ({ ...p, email: e.target.value }))
                }
                placeholder="Email"
                className="rounded-2xl bg-card ring-1 ring-black/10 px-4 py-3"
              />
              <input
                value={profile.phone}
                onChange={(e) =>
                  setProfile((p) => ({ ...p, phone: e.target.value }))
                }
                placeholder="Phone"
                className="rounded-2xl bg-card ring-1 ring-black/10 px-4 py-3"
              />
            </div>

            <div className="mt-4 text-sm text-muted">
              Initials: {initials(profile.name)}
            </div>
          </Section>
        </div>


        <div>
          <Section
            title="Security"
            subtitle="Protect access to your account."
            icon={Shield}
          >
            <Row
              label="Two-factor authentication"
              hint="Require a second step when signing in."
              right={
                <Toggle
                  checked={prefs.twoFactor}
                  onChange={(v) =>
                    setPrefs((p) => ({ ...p, twoFactor: v }))
                  }
                />
              }
            />
          </Section>
        </div>


        <div className="lg:col-start-2">
          <StickyPanel
            title="Notifications"
            subtitle="Control what we notify you about."
            icon={Bell}
          >
            <Row
              label="Reminders"
              hint="Habit and journal prompts."
              right={
                <Toggle
                  checked={prefs.reminders}
                  onChange={(v) =>
                    setPrefs((p) => ({ ...p, reminders: v }))
                  }
                />
              }
            />
            <Row
              label="Product updates"
              hint="New features."
              right={
                <Toggle
                  checked={prefs.productUpdates}
                  onChange={(v) =>
                    setPrefs((p) => ({ ...p, productUpdates: v }))
                  }
                />
              }
            />
            <Row
              label="Marketing emails"
              hint="Occasional offers."
              right={
                <Toggle
                  checked={prefs.marketingEmails}
                  onChange={(v) =>
                    setPrefs((p) => ({ ...p, marketingEmails: v }))
                  }
                />
              }
            />
          </StickyPanel>
        </div>
      </div>
    </div>
  );
}
