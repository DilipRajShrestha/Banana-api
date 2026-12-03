import { useEffect, useState } from 'react';
import {
  Activity,
  Film,
  LogOut,
  Play,
  Swords,
  Trophy,
  UserCheck,
  Volume2,
  VolumeX
} from 'lucide-react';
import { ARCADE_MODES, EDA_EVENTS } from '@doraemon-banana/shared';
import { api } from './services/api.js';
import { eventBus } from './eda/CustomEventBus.js';
import { soundEngine } from './audio/SoundEngine.js';
import { DoraemonCenterpiece } from './components/DoraemonCenterpiece.jsx';
import { CinematicIntroModal } from './components/CinematicIntroModal.jsx';
import { IdentityPromptModal } from './components/IdentityPromptModal.jsx';
import { PuzzleArena } from './components/PuzzleArena.jsx';
import { MultiplayerArena } from './components/MultiplayerArena.jsx';
import { LeaderboardModal } from './components/LeaderboardModal.jsx';
import { AdminTelemetryDrawer } from './components/AdminTelemetryDrawer.jsx';

export function App() {
  const [user, setUser] = useState(null);
  const [view, setView] = useState('dashboard'); // dashboard | arcade | multiplayer
  const [selectedMode, setSelectedMode] = useState('speed_rush');
  const [initialRoomCode, setInitialRoomCode] = useState('');

  const [showCinematic, setShowCinematic] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [showTelemetry, setShowTelemetry] = useState(false);
  const [muted, setMuted] = useState(false);

  useEffect(() => {
    soundEngine.init();
    api
      .getMe()
      .then((res) => setUser(res.user))
      .catch(() => setUser(null));

    const params = new URLSearchParams(window.location.search);
    const roomParam = params.get('room');
    if (roomParam) {
      setInitialRoomCode(roomParam.toUpperCase());
      setView('multiplayer');
    }

    return () => soundEngine.destroy();
  }, []);

  function toggleMute() {
    const next = !muted;
    setMuted(next);
    soundEngine.setMuted(next);
  }

  async function handleLogout() {
    await api.logout();
    setUser(null);
    eventBus.emit(EDA_EVENTS.AUTH_CHANGED, { user: null });
  }

  function startArcade(modeId) {
    eventBus.emit(EDA_EVENTS.AUDIO_PLAY, { sound: 'click' });
    setSelectedMode(modeId);
    setView('arcade');
  }

  return (
    <div className="dora-shell">
      <header className="dora-nav">
        <button
          type="button"
          className="dora-brand"
          onClick={() => setView('dashboard')}
        >
          <div className="dora-brand-bell">🔔</div>
          <div>
            <div className="dora-brand-title">Doraemon 4D Pocket Lab</div>
            <div className="dora-brand-sub">BANANA API • EDA • HMAC • SSE</div>
          </div>
        </button>

        <div className="dora-nav-actions">
          <button type="button" className="dora-btn" onClick={() => setShowCinematic(true)}>
            <Film size={15} /> Intro
          </button>
          <button type="button" className="dora-btn" onClick={() => setShowLeaderboard(true)}>
            <Trophy size={15} /> Ranks
          </button>
          <button type="button" className="dora-btn" onClick={() => setShowTelemetry(true)}>
            <Activity size={15} /> EDA / RBAC
          </button>
          <button type="button" className="dora-btn" onClick={toggleMute} aria-label="Toggle sound">
            {muted ? <VolumeX size={15} /> : <Volume2 size={15} />}
          </button>

          {user ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span className="dora-pill">
                <UserCheck size={13} /> {user.displayName} ({user.role})
              </span>
              <button type="button" className="dora-btn" onClick={handleLogout} title="Sign out">
                <LogOut size={15} />
              </button>
            </div>
          ) : (
            <button type="button" className="dora-btn dora-btn-primary" onClick={() => setShowAuthModal(true)}>
              Sign In / Guest
            </button>
          )}
        </div>
      </header>

      <main className="dora-main">
        {view === 'dashboard' && (
          <>
            <section className="dora-hero-grid">
              <div>
                <span className="dora-pill">22ND-CENTURY QUANTUM MATH ARENA</span>
                <h1 className="dora-hero-title">
                  Decode the Banana Matrix with Doraemon’s 4D Pocket
                </h1>
                <p style={{ color: '#cbd5e1', lineHeight: 1.6, marginBottom: 20 }}>
                  Powered by Marc Conrad’s Banana API with a self-healing Doraemon SVG fallback,
                  HMAC-SHA256 cryptographic solution sealing, EventBus-driven Web Audio synthesis,
                  and real-time SSE 1v1 duels.
                </p>
                <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="dora-btn dora-btn-primary"
                    onClick={() => startArcade('speed_rush')}
                  >
                    <Play size={16} /> Quick Play: Anywhere Door Rush
                  </button>
                  <button
                    type="button"
                    className="dora-btn dora-btn-bell"
                    onClick={() => setView('multiplayer')}
                  >
                    <Swords size={16} /> 1v1 SSE Duel Arena
                  </button>
                </div>
              </div>

              <DoraemonCenterpiece />
            </section>

            <section>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                <h2 style={{ fontFamily: 'var(--font-display)', margin: 0, fontSize: '1.45rem' }}>
                  Select a 4D Gadget Arcade Mode
                </h2>
                <span className="dora-mono" style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  5 MODES • KEYBOARD 0–9 READY
                </span>
              </div>

              <div className="dora-modes-grid">
                {Object.values(ARCADE_MODES).map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    className="dora-mode-card"
                    onClick={() => startArcade(mode.id)}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span
                        className="dora-pill"
                        style={{ color: mode.accent, borderColor: `${mode.accent}66` }}
                      >
                        {mode.badge}
                      </span>
                      <Play size={16} color={mode.accent} />
                    </div>
                    <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.22rem', marginTop: 4 }}>
                      {mode.gadgetName}
                    </div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                      {mode.name}
                    </div>
                    <p style={{ margin: 0, fontSize: '0.84rem', color: '#cbd5e1', lineHeight: 1.45 }}>
                      {mode.description}
                    </p>
                  </button>
                ))}
              </div>
            </section>
          </>
        )}

        {view === 'arcade' && (
          <PuzzleArena
            mode={selectedMode}
            user={user}
            onExit={() => setView('dashboard')}
            onRequireAuth={() => setShowAuthModal(true)}
          />
        )}

        {view === 'multiplayer' && (
          <MultiplayerArena
            user={user}
            initialRoomCode={initialRoomCode}
            onExit={() => {
              setInitialRoomCode('');
              setView('dashboard');
            }}
            onRequireAuth={() => setShowAuthModal(true)}
          />
        )}
      </main>

      {showCinematic && <CinematicIntroModal onClose={() => setShowCinematic(false)} />}
      {showAuthModal && (
        <IdentityPromptModal
          onClose={() => setShowAuthModal(false)}
          onAuthenticated={(authedUser) => {
            setUser(authedUser);
            setShowAuthModal(false);
            eventBus.emit(EDA_EVENTS.AUTH_CHANGED, { user: authedUser });
          }}
        />
      )}
      {showLeaderboard && <LeaderboardModal onClose={() => setShowLeaderboard(false)} />}
      {showTelemetry && (
        <AdminTelemetryDrawer user={user} onClose={() => setShowTelemetry(false)} />
      )}
    </div>
  );
}
export default App;
