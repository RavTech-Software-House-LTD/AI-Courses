import React, { useCallback, useEffect, useState } from 'react';
import type { HabitRow, StreakState } from '@contract';
import './App.css';

// NOTE: This screen is a hand-built teaching UI for the course demo. It talks to
// the real Story-1.1 API (create habit / list / check-in / undo), but it is NOT a
// BMAD-generated artifact — the "real" habit-list UI is Stories 1.2-1.4 (backlog).
// It honors the tokens and streak-state vocabulary from the UX DESIGN.md so it still
// reads as Sally's screen.

const TZ = Intl.DateTimeFormat().resolvedOptions().timeZone;

// The client's local date (YYYY-MM-DD) in its own IANA timezone — the same
// write-time date the API stamps a Completion with (AD-5 / FR-12).
const todayLocalDate = (): string =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone: TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());

interface ApiError {
  error: { code: string; message: string };
}

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    ...init,
    headers: init?.body ? { 'content-type': 'application/json' } : undefined,
  });
  const data: unknown = await res.json();
  if (!res.ok) {
    throw new Error((data as ApiError).error?.message ?? 'Request failed');
  }
  return data as T;
}

function Flame({ variant }: { variant: 'solid' | 'hollow' }): React.JSX.Element {
  const d =
    'M12 23a7.5 7.5 0 0 0 7.5-7.5c0-3.6-2.4-6.1-4-8.6-.7 1.6-1.6 2.6-2.6 3.1.3-2.1-.2-4.6-2-6.6-.6 3-2.6 4.6-4.1 6.6-1 1.4-2.3 3.2-2.3 5.5A7.5 7.5 0 0 0 12 23z';
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" className={`flame flame--${variant}`}>
      <path d={d} />
    </svg>
  );
}

function StreakDisplay({ streak }: { streak: HabitRow['streak'] }): React.JSX.Element {
  const { state, length } = streak;
  if (state === 'active') {
    return (
      <span className="streak">
        <Flame variant="solid" />
        <b>{length}</b>
      </span>
    );
  }
  if (state === 'at-risk') {
    return (
      <span className="streak streak--amber">
        <Flame variant="hollow" />
        <b>{length}</b>
      </span>
    );
  }
  if (state === 'broken') {
    return (
      <span className="streak streak--faint">
        <b>0</b>
      </span>
    );
  }
  return (
    <span className="streak streak--faint" aria-label="No streak yet">
      —
    </span>
  );
}

const stateLine = (state: StreakState, n: number): string => {
  switch (state) {
    case 'active':
      return `${n}-day streak · checked in today`;
    case 'at-risk':
      return `Check in to keep your ${n}-day streak`;
    case 'broken':
      return 'Streak broken · check in to start again';
    default:
      return 'Not started · check in to begin';
  }
};

export default function App(): React.JSX.Element {
  const [habits, setHabits] = useState<HabitRow[]>([]);
  const [name, setName] = useState('');
  const [emoji, setEmoji] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const rows = await api<HabitRow[]>(`/api/habits?timezone=${encodeURIComponent(TZ)}`);
      setHabits(rows);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function addHabit(e: React.FormEvent): Promise<void> {
    e.preventDefault();
    if (!name.trim()) return;
    setError(null);
    try {
      await api<HabitRow>('/api/habits', {
        method: 'POST',
        body: JSON.stringify({ name, emoji: emoji || undefined, timezone: TZ }),
      });
      setName('');
      setEmoji('');
      await load();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  async function toggle(h: HabitRow): Promise<void> {
    setError(null);
    try {
      const updated = h.completedToday
        ? await api<HabitRow>(
            `/api/habits/${h.id}/checkins/${h.completedToday}?timezone=${encodeURIComponent(TZ)}`,
            { method: 'DELETE' },
          )
        : await api<HabitRow>(`/api/habits/${h.id}/checkins`, {
            method: 'POST',
            body: JSON.stringify({ date: todayLocalDate(), timezone: TZ }),
          });
      setHabits((prev) => prev.map((x) => (x.id === updated.id ? updated : x)));
    } catch (e) {
      setError((e as Error).message);
    }
  }

  const visible = habits.filter((h) => !h.archived);

  return (
    <div className="app">
      <header className="head">
        <p className="wordmark">bmad-habit-demo</p>
        <h1>Habits</h1>
        <p className="tz">Today · {TZ}</p>
      </header>

      <form className="composer" onSubmit={addHabit}>
        <input
          className="emoji-in"
          value={emoji}
          onChange={(e) => setEmoji(e.target.value)}
          placeholder="🙂"
          aria-label="Emoji (optional)"
          maxLength={16}
        />
        <input
          className="name-in"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="New habit — e.g. morning run"
          aria-label="Habit name"
          maxLength={100}
        />
        <button className="add" type="submit">
          Add
        </button>
      </form>

      {error && (
        <div className="banner" role="alert">
          <span>{error}</span>
          <button onClick={() => setError(null)} aria-label="Dismiss">
            ×
          </button>
        </div>
      )}

      {loading ? (
        <p className="empty">Loading…</p>
      ) : visible.length === 0 ? (
        <p className="empty">No habits yet. Add one above, then check it in to start a streak.</p>
      ) : (
        <ul className="list">
          {visible.map((h) => (
            <li key={h.id} className={`row${h.completedToday ? ' row--done' : ''}`}>
              <span className="emoji" aria-hidden="true">
                {h.emoji ?? '•'}
              </span>
              <span className="body">
                <span className="name">{h.name}</span>
                <span className="state">{stateLine(h.streak.state, h.streak.length)}</span>
              </span>
              <StreakDisplay streak={h.streak} />
              <button
                className={`check${h.completedToday ? ' check--done' : ''}`}
                onClick={() => toggle(h)}
                aria-label={h.completedToday ? 'Done today — tap to undo' : 'Mark done today'}
              >
                {h.completedToday ? '✓' : ''}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
