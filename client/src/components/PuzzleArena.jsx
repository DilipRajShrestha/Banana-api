import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Heart, Lightbulb, ShieldAlert, Sparkles, Timer, Zap } from 'lucide-react';
import {
  ARCADE_MODES,
  EDA_EVENTS,
  computeComboMultiplier
} from '@doraemon-banana/shared';
import { api } from '../services/api.js';
import { eventBus } from '../eda/CustomEventBus.js';
import { DoraemonReactionAvatar } from './DoraemonReactionAvatar.jsx';
import { FloatingPoints } from './FloatingPoints.jsx';
import { Numpad } from './Numpad.jsx';
import { MatchIntro } from './MatchIntro.jsx';
import { GameOverModal } from './GameOverModal.jsx';

export function PuzzleArena({ mode, user, onExit, onRequireAuth }) {
  const modeConfig = ARCADE_MODES[mode] || ARCADE_MODES.speed_rush;

  const [showIntro, setShowIntro] = useState(true);
  const [puzzle, setPuzzle] = useState(null);
  const [loadingPuzzle, setLoadingPuzzle] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [forceOfflineSvg, setForceOfflineSvg] = useState(false);

  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [wrongCount, setWrongCount] = useState(0);
  const [lives, setLives] = useState(modeConfig.lives);
  const [timeLeft, setTimeLeft] = useState(modeConfig.durationSec);
  const [mood, setMood] = useState('calm');
  const [popups, setPopups] = useState([]);
  const [summary, setSummary] = useState(null);
  const [hintsLeft, setHintsLeft] = useState(mode === 'practice' ? Infinity : 3);
  const [activeHint, setActiveHint] = useState(null);
  const [loadingHint, setLoadingHint] = useState(false);

  const puzzleShownAtRef = useRef(performance.now());
  const responseTimesRef = useRef([]);
  const endedRef = useRef(false);

  const finalizeGame = useCallback(
    (finalStats) => {
      if (endedRef.current) return;
      endedRef.current = true;
      const times = responseTimesRef.current;
      const avgResponseMs = times.length
        ? Math.round(times.reduce((a, b) => a + b, 0) / times.length)
        : 0;
      const payload = {
        mode,
        score: finalStats.score,
        correctCount: finalStats.correctCount,
        wrongCount: finalStats.wrongCount,
        bestStreak: finalStats.bestStreak,
        avgResponseMs
      };
      eventBus.emit(EDA_EVENTS.GAME_ENDED, payload);
      api.sendTelemetry('arcade:finished', payload);
      setSummary(payload);
    },
    [mode]
  );

  const loadNextPuzzle = useCallback(async () => {
    setLoadingPuzzle(true);
    setActiveHint(null);
    try {
      const next = await api.getNextPuzzle(mode, forceOfflineSvg);
      setPuzzle(next);
      puzzleShownAtRef.current = performance.now();
      eventBus.emit(EDA_EVENTS.PUZZLE_LOADED, {
        puzzleId: next.puzzleId,
        source: next.source,
        mode
      });
    } finally {
      setLoadingPuzzle(false);
    }
  }, [forceOfflineSvg, mode]);

  const startFreshRun = useCallback(() => {
    endedRef.current = false;
    responseTimesRef.current = [];
    setScore(0);
    setStreak(0);
    setBestStreak(0);
    setCorrectCount(0);
    setWrongCount(0);
    setLives(modeConfig.lives);
    setTimeLeft(modeConfig.durationSec);
    setMood('calm');
    setSummary(null);
    setActiveHint(null);
    setHintsLeft(mode === 'practice' ? Infinity : 3);
    setShowIntro(true);
  }, [mode, modeConfig.durationSec, modeConfig.lives]);

  useEffect(() => {
    if (showIntro || summary) return;
    eventBus.emit(EDA_EVENTS.GAME_STARTED, { mode });
    loadNextPuzzle();
  }, [showIntro, summary, mode, loadNextPuzzle]);

  useEffect(() => {
    if (showIntro || summary || modeConfig.durationSec === null) return undefined;
    const id = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(id);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    const handleUseHint = useCallback(async () => {
    if (!puzzle || activeHint || loadingHint || loadingPuzzle || summary) return;
    if (hintsLeft <= 0) return;
    setLoadingHint(true);
    try {
      const hint = await api.getHint(puzzle.token);
      setActiveHint(hint);
      if (Number.isFinite(hintsLeft)) {
        setHintsLeft((h) => Math.max(0, h - 1));
      }
      eventBus.emit(EDA_EVENTS.AUDIO_PLAY, { sound: 'sparkle' });
      eventBus.emit('hint:used', { puzzleId: puzzle.puzzleId, candidates: hint.candidates });
    } catch (err) {
      pushPopup(err.message || 'Hint unavailable', false);
    } finally {
      setLoadingHint(false);
    }
  }, [puzzle, activeHint, loadingHint, loadingPuzzle, summary, hintsLeft]);

  useEffect(() => {
    function onKeyHint(e) {
      if (showIntro || summary) return;
      if (e.target && ['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;
      if ((e.key === 'h' || e.key === 'H') && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        handleUseHint();
      }
    }
    window.addEventListener('keydown', onKeyHint);
    return () => window.removeEventListener('keydown', onKeyHint);
  }, [handleUseHint, showIntro, summary]);

  return () => clearInterval(id);
  }, [showIntro, summary, modeConfig.durationSec]);

  useEffect(() => {
    if (modeConfig.durationSec !== null && timeLeft === 0 && !showIntro && !summary) {
      finalizeGame({ score, correctCount, wrongCount, bestStreak });
    }
  }, [timeLeft, modeConfig.durationSec, showIntro, summary, finalizeGame, score, correctCount, wrongCount, bestStreak]);

  const pushPopup = (text, correct) => {
    const id = `${Date.now()}-${Math.random()}`;
    setPopups((prev) => [...prev, { id, text, correct }]);
    setTimeout(() => {
      setPopups((prev) => prev.filter((p) => p.id !== id));
    }, 900);
  };

  const handleAnswer = useCallback(
    async (digit) => {
      if (!puzzle || submitting || loadingPuzzle || summary) return;
      setSubmitting(true);
      const responseMs = Math.round(performance.now() - puzzleShownAtRef.current);
      responseTimesRef.current.push(responseMs);

      try {
        const res = await api.verifyPuzzle({
          token: puzzle.token,
          answer: digit,
          responseMs,
          streak
        });

        eventBus.emit(EDA_EVENTS.PUZZLE_ANSWERED, {
          correct: res.correct,
          streak: res.nextStreak,
          pointsEarned: res.pointsEarned,
          responseMs
        });

        if (res.correct) {
          const nextScore = score + res.pointsEarned;
          const nextCorrect = correctCount + 1;
          const nextBest = Math.max(bestStreak, res.nextStreak);

          setScore(nextScore);
          setStreak(res.nextStreak);
          setBestStreak(nextBest);
          setCorrectCount(nextCorrect);
          setMood(res.nextStreak >= 3 ? 'celebratory' : 'focused');

          const mult = computeComboMultiplier(res.nextStreak);
          pushPopup(
            `+${res.pointsEarned} PTS!${mult > 1 ? ` (${mult}x)` : ''}`,
            true
          );

          if (modeConfig.timeBonusOnStreak > 0 && res.nextStreak > 0 && res.nextStreak % 3 === 0) {
            setTimeLeft((t) => (t ?? 0) + modeConfig.timeBonusOnStreak);
          }

          if (modeConfig.targetCount && nextCorrect >= modeConfig.targetCount) {
            finalizeGame({
              score: nextScore,
              correctCount: nextCorrect,
              wrongCount,
              bestStreak: nextBest
            });
            return;
          }
        } else {
          const nextWrong = wrongCount + 1;
          setStreak(0);
          setWrongCount(nextWrong);
          setMood('disappointed');
          pushPopup(`Answer was ${res.correctAnswer}`, false);

          if (modeConfig.lives !== null) {
            const nextLives = (lives ?? 1) - 1;
            setLives(nextLives);
            if (nextLives <= 0) {
              finalizeGame({
                score,
                correctCount,
                wrongCount: nextWrong,
                bestStreak
              });
              return;
            }
          }

          if (modeConfig.targetCount && correctCount + nextWrong >= modeConfig.targetCount) {
            finalizeGame({
              score,
              correctCount,
              wrongCount: nextWrong,
              bestStreak
            });
            return;
          }
        }

        await loadNextPuzzle();
      } catch (err) {
        pushPopup(err.message || 'Retry!', false);
        await loadNextPuzzle();
      } finally {
        setSubmitting(false);
      }
    },
    [
      puzzle,
      submitting,
      loadingPuzzle,
      summary,
      streak,
      score,
      correctCount,
      wrongCount,
      bestStreak,
      lives,
      modeConfig,
      finalizeGame,
      loadNextPuzzle
    ]
  );

  const handleUseHint = useCallback(async () => {
    if (!puzzle || activeHint || loadingHint || loadingPuzzle || summary) return;
    if (hintsLeft <= 0) return;
    setLoadingHint(true);
    try {
      const hint = await api.getHint(puzzle.token);
      setActiveHint(hint);
      if (Number.isFinite(hintsLeft)) {
        setHintsLeft((h) => Math.max(0, h - 1));
      }
      eventBus.emit(EDA_EVENTS.AUDIO_PLAY, { sound: 'sparkle' });
      eventBus.emit('hint:used', { puzzleId: puzzle.puzzleId, candidates: hint.candidates });
    } catch (err) {
      pushPopup(err.message || 'Hint unavailable', false);
    } finally {
      setLoadingHint(false);
    }
  }, [puzzle, activeHint, loadingHint, loadingPuzzle, summary, hintsLeft]);

  useEffect(() => {
    function onKeyHint(e) {
      if (showIntro || summary) return;
      if (e.target && ['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;
      if ((e.key === 'h' || e.key === 'H') && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        handleUseHint();
      }
    }
    window.addEventListener('keydown', onKeyHint);
    return () => window.removeEventListener('keydown', onKeyHint);
  }, [handleUseHint, showIntro, summary]);

  return (
    <div>
      {showIntro && (
        <MatchIntro modeName={modeConfig.gadgetName} onComplete={() => setShowIntro(false)} />
      )}

      {summary && (
        <GameOverModal
          summary={summary}
          user={user}
          onPlayAgain={startFreshRun}
          onExit={onExit}
          onRequireAuth={onRequireAuth}
        />
      )}

      {/* Top HUD */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          marginBottom: 18
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button type="button" className="dora-btn" onClick={onExit}>
            <ArrowLeft size={16} /> Hub
          </button>
          <div>
            <div className="dora-pill">{modeConfig.gadgetName.toUpperCase()}</div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="dora-btn dora-btn-bell"
            disabled={!puzzle || Boolean(activeHint) || loadingHint || hintsLeft <= 0}
            onClick={handleUseHint}
            title="Use Doraemon's Computer Pencil Hint (Key: H)"
          >
            <Lightbulb size={15} />
            Hint ({Number.isFinite(hintsLeft) ? hintsLeft : '∞'})
          </button>

          <button
            type="button"
            className={`dora-btn ${forceOfflineSvg ? 'dora-btn-bell' : ''}`}
            onClick={() => setForceOfflineSvg((v) => !v)}
            title="Toggle self-healing procedural SVG fallback demo"
          >
            <ShieldAlert size={15} />
            {forceOfflineSvg ? 'SVG Fallback: ON' : 'Live Banana API'}
          </button>

          {modeConfig.durationSec !== null && (
            <div className="dora-card" style={{ padding: '8px 14px', display: 'flex', alignItems: 'center', gap: 7 }}>
              <Timer size={16} color="#ffd43b" />
              <span className="dora-mono" style={{ fontWeight: 700, fontSize: '1.05rem' }}>
                {timeLeft}s
              </span>
            </div>
          )}

          {modeConfig.lives !== null && (
            <div className="dora-card" style={{ padding: '8px 14px', display: 'flex', alignItems: 'center', gap: 6 }}>
              {Array.from({ length: modeConfig.lives }).map((_, idx) => (
                <Heart
                  key={idx}
                  size={17}
                  fill={idx < (lives ?? 0) ? '#e63946' : 'transparent'}
                  color={idx < (lives ?? 0) ? '#e63946' : '#475569'}
                />
              ))}
            </div>
          )}

          {modeConfig.targetCount !== null && (
            <div className="dora-card" style={{ padding: '8px 14px' }}>
              <span className="dora-mono">
                {correctCount + wrongCount}/{modeConfig.targetCount}
              </span>
            </div>
          )}

          <div className="dora-card" style={{ padding: '8px 16px', display: 'flex', alignItems: 'center', gap: 8 }}>
            <Zap size={16} color="#38bdf8" />
            <span style={{ fontFamily: 'var(--font-display)', fontSize: '1.15rem', color: '#ffd43b' }}>
              {score} PTS
            </span>
          </div>

          <button
            type="button"
            className="dora-btn dora-btn-danger"
            onClick={() => finalizeGame({ score, correctCount, wrongCount, bestStreak })}
          >
            Finish Run
          </button>
        </div>
      </div>

      {/* Main Arena Split */}
      <div className="dora-arena-layout">
        <div className="dora-card" style={{ padding: 18 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <span className="dora-mono" style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              SOURCE: {puzzle?.source === 'procedural-svg-fallback' ? '4D POCKET SVG FALLBACK' : 'MARC CONRAD BANANA API'}
            </span>
            <span className="dora-pill">
              <Sparkles size={13} /> {computeComboMultiplier(streak)}x COMBO
            </span>
          </div>

          <div className="dora-puzzle-frame">
            <FloatingPoints popups={popups} />
            {loadingPuzzle && !puzzle ? (
              <div style={{ color: 'var(--text-muted)' }}>Syncing Anywhere Door…</div>
            ) : (
              puzzle && <img src={puzzle.questionImageUrl} alt="Banana Math Puzzle" />
            )}
          </div>

          {activeHint ? (
            <div
              style={{
                marginTop: 12,
                padding: '12px 16px',
                borderRadius: 14,
                background: 'rgba(255, 212, 59, 0.14)',
                border: '1px solid rgba(255, 212, 59, 0.55)',
                color: '#fde68a',
                fontWeight: 600,
                fontSize: '0.92rem',
                display: 'flex',
                alignItems: 'center',
                gap: 10
              }}
            >
              <Lightbulb size={18} color="#ffd43b" style={{ flexShrink: 0 }} />
              <span>{activeHint.hintText}</span>
            </div>
          ) : (
            <div style={{ marginTop: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                Stuck? Press <kbd className="dora-mono">H</kbd> or use Computer Pencil Hint.
              </span>
              <button
                type="button"
                className="dora-btn dora-btn-bell"
                disabled={!puzzle || loadingHint || hintsLeft <= 0}
                onClick={handleUseHint}
              >
                <Lightbulb size={14} /> Use Hint ({Number.isFinite(hintsLeft) ? hintsLeft : '∞'})
              </button>
            </div>
          )}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <DoraemonReactionAvatar mood={mood} streak={streak} />
          <Numpad
            onSelect={handleAnswer}
            disabled={submitting || loadingPuzzle || Boolean(summary)}
            candidateDigits={activeHint?.candidates || null}
          />
        </div>
      </div>
    </div>
  );
}
