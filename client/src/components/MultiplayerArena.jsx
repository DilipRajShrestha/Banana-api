import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Copy, Play, Swords, Timer, Trophy, Users } from 'lucide-react';
import { DUEL_DURATIONS, EDA_EVENTS } from '@doraemon-banana/shared';
import { api } from '../services/api.js';
import { eventBus } from '../eda/CustomEventBus.js';
import { Numpad } from './Numpad.jsx';
import { FloatingPoints } from './FloatingPoints.jsx';

export function MultiplayerArena({ user, initialRoomCode = '', onExit, onRequireAuth }) {
  const [durationSec, setDurationSec] = useState(180);
  const [joinCode, setJoinCode] = useState(initialRoomCode);
  const [room, setRoom] = useState(null);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [popups, setPopups] = useState([]);

  const puzzleShownAtRef = useRef(performance.now());

  const pushPopup = (text, correct) => {
    const id = `${Date.now()}-${Math.random()}`;
    setPopups((prev) => [...prev, { id, text, correct }]);
    setTimeout(() => setPopups((prev) => prev.filter((p) => p.id !== id)), 900);
  };

  // Subscribe to SSE /api/rooms/:id/stream once in a room
  useEffect(() => {
    if (!room?.id || !user) return undefined;
    const source = new EventSource(`/api/rooms/${encodeURIComponent(room.id)}/stream`, {
      withCredentials: true
    });

    const handleState = (evt) => {
      try {
        const nextRoom = JSON.parse(evt.data);
        setRoom((prev) => {
          if (prev?.myPuzzle?.puzzleIndex !== nextRoom?.myPuzzle?.puzzleIndex) {
            puzzleShownAtRef.current = performance.now();
          }
          return nextRoom;
        });
        eventBus.emit(EDA_EVENTS.DUEL_EVENT, {
          roomId: nextRoom.id,
          status: nextRoom.status
        });
      } catch {
        // ignore malformed tick
      }
    };

    source.addEventListener('state', handleState);
    source.addEventListener('tick', handleState);
    source.onerror = () => {
      // EventSource automatically retries transient drops
    };

    return () => {
      source.removeEventListener('state', handleState);
      source.removeEventListener('tick', handleState);
      source.close();
    };
  }, [room?.id, user]);

  // Auto-join if ?room=CODE was passed in URL
  useEffect(() => {
    if (initialRoomCode && user && !room) {
      api
        .joinRoom(initialRoomCode)
        .then((res) => setRoom(res.room))
        .catch((err) => setError(err.message));
    }
  }, [initialRoomCode, user, room]);

  async function handleCreate() {
    if (!user) return onRequireAuth();
    setError('');
    try {
      const res = await api.createRoom(durationSec);
      setRoom(res.room);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleJoin(e) {
    e.preventDefault();
    if (!user) return onRequireAuth();
    setError('');
    try {
      const res = await api.joinRoom(joinCode.trim().toUpperCase());
      setRoom(res.room);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleStart() {
    if (!room) return;
    setError('');
    try {
      const res = await api.startRoom(room.id);
      setRoom(res.room);
      puzzleShownAtRef.current = performance.now();
    } catch (err) {
      setError(err.message);
    }
  }

  const handleAnswer = useCallback(
    async (digit) => {
      if (!room?.myPuzzle || room.status !== 'active' || submitting) return;
      setSubmitting(true);
      const responseMs = Math.round(performance.now() - puzzleShownAtRef.current);
      try {
        const res = await api.submitDuelAnswer(room.id, {
          token: room.myPuzzle.token,
          answer: digit,
          responseMs
        });
        eventBus.emit(EDA_EVENTS.PUZZLE_ANSWERED, {
          correct: res.correct,
          pointsEarned: res.pointsEarned
        });
        pushPopup(res.correct ? `+${res.pointsEarned} PTS!` : `Was ${res.correctAnswer}`, res.correct);
        setRoom(res.room);
        puzzleShownAtRef.current = performance.now();
      } catch (err) {
        setError(err.message);
      } finally {
        setSubmitting(false);
      }
    },
    [room, submitting]
  );

  function copyInviteUrl() {
    if (!room) return;
    const url = `${window.location.origin}/?room=${room.id}`;
    navigator.clipboard?.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  if (!user) {
    return (
      <div className="dora-card" style={{ padding: 28, textAlign: 'center', maxWidth: 560, margin: '24px auto' }}>
        <Swords size={42} color="#ffd43b" />
        <h2 style={{ fontFamily: 'var(--font-display)' }}>1v1 Anywhere Door Duel</h2>
        <p style={{ color: 'var(--text-muted)' }}>
          Sign in or generate a Guest Gadgeteer Passport to host or join live SSE duels.
        </p>
        <div style={{ display: 'flex', gap: 10, justifyContent: 'center', marginTop: 16 }}>
          <button type="button" className="dora-btn" onClick={onExit}>
            <ArrowLeft size={16} /> Back
          </button>
          <button type="button" className="dora-btn dora-btn-primary" onClick={onRequireAuth}>
            Open Identity Gateway
          </button>
        </div>
      </div>
    );
  }

  if (!room) {
    return (
      <div style={{ maxWidth: 820, margin: '0 auto' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 18 }}>
          <button type="button" className="dora-btn" onClick={onExit}>
            <ArrowLeft size={16} /> Hub
          </button>
          <span className="dora-pill">SSE 1v1 MULTIPLAYER ENGINE</span>
        </div>

        <div className="dora-duel-split">
          <div className="dora-card" style={{ padding: 22 }}>
            <h3 style={{ fontFamily: 'var(--font-display)', marginTop: 0 }}>Create Duel Room</h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
              Choose match duration and invite a challenger via shareable URL.
            </p>
            <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
              {DUEL_DURATIONS.map((sec) => (
                <button
                  key={sec}
                  type="button"
                  className={`dora-btn ${durationSec === sec ? 'dora-btn-primary' : ''}`}
                  style={{ flex: 1 }}
                  onClick={() => setDurationSec(sec)}
                >
                  {sec / 60} min
                </button>
              ))}
            </div>
            <button type="button" className="dora-btn dora-btn-bell" style={{ width: '100%' }} onClick={handleCreate}>
              <Swords size={16} /> Create 1v1 Room
            </button>
          </div>

          <form onSubmit={handleJoin} className="dora-card" style={{ padding: 22 }}>
            <h3 style={{ fontFamily: 'var(--font-display)', marginTop: 0 }}>Join by Room Code</h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
              Enter the 6-character Time-Tunnel room code from your opponent.
            </p>
            <input
              className="dora-input dora-mono"
              placeholder="e.g. DORA92"
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
              style={{ marginBottom: 14, textTransform: 'uppercase' }}
              required
            />
            <button type="submit" className="dora-btn dora-btn-primary" style={{ width: '100%' }}>
              <Users size={16} /> Join Duel
            </button>
          </form>
        </div>

        {error && (
          <div className="dora-card" style={{ padding: 14, borderColor: '#e63946', color: '#fecaca' }}>
            {error}
          </div>
        )}
      </div>
    );
  }

  const me = room.players.find((p) => p.id === user.id);
  const opponent = room.players.find((p) => p.id !== user.id);

  return (
    <div>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 12,
          marginBottom: 16
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button type="button" className="dora-btn" onClick={onExit}>
            <ArrowLeft size={16} /> Leave Duel
          </button>
          <span className="dora-pill dora-mono">ROOM: {room.id}</span>
          <button type="button" className="dora-btn" onClick={copyInviteUrl}>
            <Copy size={14} /> {copied ? 'Copied URL!' : 'Copy Invite Link'}
          </button>
        </div>

        <div className="dora-card" style={{ padding: '8px 16px', display: 'flex', alignItems: 'center', gap: 8 }}>
          <Timer size={16} color="#ffd43b" />
          <span className="dora-mono" style={{ fontWeight: 700 }}>
            {Math.floor(room.remainingSec / 60)}:{String(room.remainingSec % 60).padStart(2, '0')}
          </span>
        </div>
      </div>

      {/* Split-Screen Live Player Telemetry */}
      <div className="dora-duel-split">
        <div className="dora-card" style={{ padding: 16, borderColor: '#0096e6' }}>
          <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>YOU {me?.isHost ? '(HOST)' : ''}</div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginTop: 4 }}>
            <strong style={{ fontFamily: 'var(--font-display)', fontSize: '1.2rem' }}>{me?.displayName}</strong>
            <span style={{ fontFamily: 'var(--font-display)', fontSize: '1.5rem', color: '#ffd43b' }}>
              {me?.score ?? 0} PTS
            </span>
          </div>
          <div className="dora-mono" style={{ fontSize: '0.8rem', color: '#7dd3fc', marginTop: 6 }}>
            Solved: {me?.correctCount ?? 0} • Streak: {me?.streak ?? 0}🔥
          </div>
        </div>

        <div className="dora-card" style={{ padding: 16, borderColor: opponent ? '#e63946' : 'rgba(148,163,184,0.3)' }}>
          <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>CHALLENGER</div>
          {opponent ? (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginTop: 4 }}>
                <strong style={{ fontFamily: 'var(--font-display)', fontSize: '1.2rem' }}>
                  {opponent.displayName} {opponent.connected ? '🟢' : '🔴'}
                </strong>
                <span style={{ fontFamily: 'var(--font-display)', fontSize: '1.5rem', color: '#fca5a5' }}>
                  {opponent.score} PTS
                </span>
              </div>
              <div className="dora-mono" style={{ fontSize: '0.8rem', color: '#fda4af', marginTop: 6 }}>
                Solved: {opponent.correctCount} • Streak: {opponent.streak}🔥
              </div>
            </>
          ) : (
            <div style={{ marginTop: 8, color: 'var(--text-muted)' }}>
              Waiting for opponent to enter room <strong>{room.id}</strong>…
            </div>
          )}
        </div>
      </div>

      {room.status === 'waiting' && (
        <div className="dora-card" style={{ padding: 28, textAlign: 'center' }}>
          <h3 style={{ fontFamily: 'var(--font-display)', marginTop: 0 }}>
            {opponent ? 'Both Challengers Connected!' : 'Share your Invite Link or Room Code'}
          </h3>
          {room.hostId === user.id ? (
            <button
              type="button"
              className="dora-btn dora-btn-primary"
              disabled={!opponent}
              onClick={handleStart}
            >
              <Play size={16} /> Start 1v1 Duel
            </button>
          ) : (
            <p style={{ color: 'var(--text-muted)' }}>Waiting for host to launch the duel…</p>
          )}
        </div>
      )}

      {room.status === 'active' && room.myPuzzle && (
        <div className="dora-arena-layout">
          <div className="dora-card" style={{ padding: 18 }}>
            <div className="dora-puzzle-frame">
              <FloatingPoints popups={popups} />
              <img src={room.myPuzzle.questionImageUrl} alt="Duel Banana Puzzle" />
            </div>
          </div>
          <Numpad onSelect={handleAnswer} disabled={submitting} />
        </div>
      )}

      {room.status === 'finished' && (
        <div className="dora-card" style={{ padding: 30, textAlign: 'center' }}>
          <Trophy size={48} color="#ffd43b" />
          <h2 style={{ fontFamily: 'var(--font-display)' }}>
            {room.winnerId === 'draw'
              ? 'Quantum Draw!'
              : room.winnerId === user.id
                ? 'Victory! 4D Pocket Champion!'
                : 'Challenger Wins!'}
          </h2>
          <p style={{ color: 'var(--text-muted)' }}>
            {room.finishReason === 'forfeit'
              ? 'Auto-Win Forfeit Detection: opponent disconnected during the match.'
              : 'Match timer completed.'}
          </p>
          <button type="button" className="dora-btn dora-btn-primary" onClick={onExit}>
            Return to Dashboard
          </button>
        </div>
      )}

      {error && (
        <div className="dora-card" style={{ padding: 12, marginTop: 12, borderColor: '#e63946', color: '#fecaca' }}>
          {error}
        </div>
      )}
    </div>
  );
}
