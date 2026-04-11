
const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:8000";

export async function streamCoachMessage({
  habits,
  mode = "daily",
  userName = "",
  onToken,
  onDone,
  onError,
}) {
  try {

    const habitSummaries = habits.map((h) => ({
      title:       h.title,
      schedule:    h.schedule,
      streak:      computeStreak(h.completions || {}),
      completions: recentCompletions(h.completions || {}, 14),
    }));

    const response = await fetch(`${API_BASE}/api/coach/reflect`, {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        habits:    habitSummaries,
        mode,
        user_name: userName,
      }),
    });

    if (!response.ok) {
      throw new Error(`Backend error: ${response.status}`);
    }


    const reader  = response.body.getReader();
    const decoder = new TextDecoder();

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;


      const text = decoder.decode(value, { stream: true });


      const events = text.split("\n\n").filter(Boolean);

      for (const event of events) {
        if (!event.startsWith("data: ")) continue;

        const jsonStr = event.slice(6).trim();
        if (!jsonStr) continue;

        try {
          const parsed = JSON.parse(jsonStr);

          if (parsed.error) {
            onError?.(parsed.error);
            return;
          }

          if (parsed.token) {
            onToken?.(parsed.token);
          }

          if (parsed.done) {
            onDone?.();
            return;
          }
        } catch {

        }
      }
    }

    onDone?.();
  } catch (err) {
    onError?.(err.message || "Could not reach the coach service.");
  }
}


function computeStreak(completions) {
  let streak = 0;
  const today = new Date();
  for (let i = 0; i < 365; i++) {
    const d   = new Date(today);
    d.setDate(d.getDate() - i);
    const key = d.toISOString().split("T")[0];
    if (completions[key]) streak++;
    else break;
  }
  return streak;
}


function recentCompletions(completions, days) {
  const result = {};
  const today  = new Date();
  for (let i = 0; i < days; i++) {
    const d   = new Date(today);
    d.setDate(d.getDate() - i);
    const key = d.toISOString().split("T")[0];
    if (key in completions) result[key] = Boolean(completions[key]);
  }
  return result;
}