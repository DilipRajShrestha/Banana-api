/**
 * Hand-crafted decoupled Pub/Sub Event Bus (EventEmitter pattern).
 * Decouples puzzle interactions, Web Audio synthesizer, reactive avatar,
 * and server telemetry audits without tight component coupling.
 */
class CustomEventBus {
  constructor(maxHistory = 60) {
    this.listeners = new Map();
    this.history = [];
    this.maxHistory = maxHistory;
  }

  on(eventName, handler) {
    if (!this.listeners.has(eventName)) {
      this.listeners.set(eventName, new Set());
    }
    this.listeners.get(eventName).add(handler);
    return () => this.off(eventName, handler);
  }

  once(eventName, handler) {
    const unsubscribe = this.on(eventName, (payload, meta) => {
      unsubscribe();
      handler(payload, meta);
    });
    return unsubscribe;
  }

  off(eventName, handler) {
    const set = this.listeners.get(eventName);
    if (!set) return;
    set.delete(handler);
    if (set.size === 0) {
      this.listeners.delete(eventName);
    }
  }

  emit(eventName, payload = {}) {
    const entry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      eventName,
      payload,
      timestamp: new Date().toISOString()
    };

    this.history.unshift(entry);
    if (this.history.length > this.maxHistory) {
      this.history.length = this.maxHistory;
    }

    const specific = this.listeners.get(eventName);
    if (specific) {
      for (const handler of Array.from(specific)) {
        try {
          handler(payload, entry);
        } catch (err) {
          console.error(`[EventBus] listener error for "${eventName}":`, err);
        }
      }
    }

    const wildcard = this.listeners.get('*');
    if (wildcard) {
      for (const handler of Array.from(wildcard)) {
        try {
          handler(entry);
        } catch (err) {
          console.error('[EventBus] wildcard listener error:', err);
        }
      }
    }

    return entry;
  }

  getHistory() {
    return [...this.history];
  }

  clearHistory() {
    this.history = [];
  }
}

export const eventBus = new CustomEventBus();
export { CustomEventBus };
