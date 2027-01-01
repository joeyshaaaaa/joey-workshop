import { pickFishSpecies, getFishSpeciesById, rollFishSizeCm } from './fish-catalog.js';

export const FISHING_STATES = Object.freeze({
  INACTIVE: 'inactive',
  IDLE: 'idle',
  CHARGING: 'charging',
  CASTING: 'casting',
  WAITING: 'waiting',
  BITING: 'biting',
  REELING: 'reeling',
  LANDED: 'landed',
  MISSED: 'missed',
  ESCAPED: 'escaped',
});

const DEFAULT_CONFIG = Object.freeze({
  maxDt: 0.05,
  chargeSpeed: 0.92,
  quickTapThresholdSec: 0.14,
  quickTapPower: 0.48,
  castFlightSec: 0.62,
  waitMinSec: 2.2,
  waitMaxSec: 4.8,
  nibblesMin: 1,
  nibblesMax: 2,
  nibbleSpacingSec: 0.95,
  biteWindowScale: 1.0,
  initialReelProgress: 0.16,
  reelTensionRiseCalm: 0.24,
  reelTensionRiseThrash: 0.72,
  reelTensionDecay: 0.48,
  reelSlackLossRate: 0.095,
  tensionOverflowGraceSec: 0.28,
  slackTimeoutSec: 3.4,
  landedHoldSec: 5.5,
  outcomeRecoverSec: 1.35,
});

/**
 * Pure, deterministic fishing state machine with zero DOM or Three.js dependencies.
 * Guarantees idempotent settlement per cast (never double-settles on background switch,
 * shore exit, spam clicks, or timer races) and clean input release on interruption.
 */
export class FishingStateMachine {
  constructor(options = {}) {
    this.config = { ...DEFAULT_CONFIG, ...(options.config || {}) };
    this.rng = typeof options.rng === 'function' ? options.rng : Math.random;
    this.callbacks = {
      onStateChange: options.onStateChange || null,
      onCastStart: options.onCastStart || null,
      onSplashdown: options.onSplashdown || null,
      onNibble: options.onNibble || null,
      onBite: options.onBite || null,
      onCatch: options.onCatch || null,
      onResult: options.onResult || null,
      onEnd: options.onEnd || null,
    };

    this.state = FISHING_STATES.INACTIVE;
    this.stateTime = 0;
    this.castId = 0;
    this.settledCastId = -1;

    // Input state tracking (handles mouse + touch + keyboard without stuck keys)
    this.activeInputIds = new Set();
    this.isHolding = false;
    this.chargeDir = 1;
    this.chargePower = 0;
    this.castPower = 0;

    // Active cast & fish simulation variables
    this.currentSpecies = null;
    this.currentSizeCm = 0;
    this.waitDuration = 0;
    this.nibbleTimes = [];
    this.nibblesFired = 0;
    this.biteWindowSec = 2.2;

    // Reeling tug-of-war variables
    this.reelProgress = 0;
    this.tension = 0;
    this.tensionOverflowTime = 0;
    this.slackIdleTime = 0;
    this.fishPhase = 'calm'; // 'calm' | 'thrashing'
    this.fishPhaseTimer = 0;
    this.fishPhaseDuration = 1.4;

    // Session metrics & history
    this.lastOutcome = null;
    this.catchHistory = [];
    this.resultHistory = [];
  }

  start() {
    if (this.state !== FISHING_STATES.INACTIVE) {
      return this.getSnapshot();
    }
    this._clearInputs();
    this._transition(FISHING_STATES.IDLE, { reason: 'start' });
    return this.getSnapshot();
  }

  enterShore() {
    return this.start();
  }

  /**
   * Called when player walks away from water or exits fishing mode.
   * Safe to call repeatedly (idempotent) and from any mid-cast/mid-reel state.
   */
  leaveShore() {
    return this.end('aborted_leave');
  }

  end(reason = 'aborted_leave') {
    if (this.state === FISHING_STATES.INACTIVE) {
      this._clearInputs();
      return this.getSnapshot();
    }

    this._clearInputs();
    if (this._hasUnsettledCast()) {
      this._settleOnce(reason, {
        species: this.currentSpecies,
        sizeCm: this.currentSizeCm,
      });
    }

    this._resetCastVariables();
    this._transition(FISHING_STATES.INACTIVE, { reason });
    this._emit('onEnd', {
      reason,
      totalCatches: this.catchHistory.length,
      totalCasts: this.castId,
    });
    return this.getSnapshot();
  }

  /**
   * Called when page becomes hidden (`visibilitychange`), loses window focus (`blur`),
   * or host pauses gameplay. Immediately releases held inputs and cleanly cancels
   * any active bite/reel so returning never causes double settlement or stuck controls.
   */
  suspend(reason = 'interrupted_background') {
    this._clearInputs();

    if (this.state === FISHING_STATES.INACTIVE || this.state === FISHING_STATES.IDLE) {
      return this.getSnapshot();
    }

    if (this._hasUnsettledCast()) {
      this._settleOnce(reason, {
        species: this.currentSpecies,
        sizeCm: this.currentSizeCm,
      });
    }

    this._resetCastVariables();
    this._transition(FISHING_STATES.IDLE, { reason });
    return this.getSnapshot();
  }

  /**
   * Unified press input (mouse pointerId, touch pointerId, or 'keyboard:Space').
   */
  pressInput(inputId = 'primary') {
    if (this.state === FISHING_STATES.INACTIVE) return false;

    const alreadyHeld = this.activeInputIds.has(inputId);
    this.activeInputIds.add(inputId);
    this.isHolding = this.activeInputIds.size > 0;
    if (alreadyHeld) return false;

    switch (this.state) {
      case FISHING_STATES.IDLE: {
        this.chargePower = 0.08;
        this.chargeDir = 1;
        this._transition(FISHING_STATES.CHARGING, { reason: 'press_charge' });
        return true;
      }

      case FISHING_STATES.WAITING: {
        // Pulling early before bite cleanly retrieves the bobber without trapping input
        this._settleOnce('early_pull', {
          species: this.currentSpecies,
          sizeCm: 0,
        });
        this._transition(FISHING_STATES.MISSED, { reason: 'early_pull' });
        return true;
      }

      case FISHING_STATES.BITING: {
        this._beginReeling();
        return true;
      }

      case FISHING_STATES.LANDED: {
        // Allow quick dismiss after brief celebration beat; clear inputs so releasing
        // this dismiss click never triggers an accidental follow-up cast.
        if (this.stateTime >= 0.45) {
          this._clearInputs();
          this._resetCastVariables();
          this._transition(FISHING_STATES.IDLE, { reason: 'dismiss_landed' });
          return true;
        }
        return false;
      }

      case FISHING_STATES.MISSED:
      case FISHING_STATES.ESCAPED: {
        if (this.stateTime >= 0.35) {
          this._clearInputs();
          this._resetCastVariables();
          this._transition(FISHING_STATES.IDLE, { reason: 'dismiss_outcome' });
          return true;
        }
        return false;
      }

      case FISHING_STATES.REELING:
        return true;

      default:
        return false;
    }
  }

  /**
   * Unified release input. Handles multi-touch / mouse+keyboard cleanly by only
   * ending hold when all active input identifiers are released.
   */
  releaseInput(inputId = 'primary') {
    this.activeInputIds.delete(inputId);
    this.isHolding = this.activeInputIds.size > 0;

    if (this.state === FISHING_STATES.CHARGING && !this.isHolding) {
      const power =
        this.stateTime < this.config.quickTapThresholdSec
          ? this.config.quickTapPower
          : clamp01(this.chargePower);
      this._launchCast(power);
      return true;
    }
    return false;
  }

  releaseAllInputs() {
    const wasCharging = this.state === FISHING_STATES.CHARGING;
    this._clearInputs();
    if (wasCharging) {
      // Cancelled pointer (e.g. pointercancel / blur) aborts charge cleanly back to idle
      this._transition(FISHING_STATES.IDLE, { reason: 'charge_cancelled' });
    }
  }

  /**
   * Advance simulation by `rawDt` seconds. Clamped to `config.maxDt` so background
   * pauses or frame hitches never explode physics or skip settlement guards.
   */
  step(rawDt) {
    if (!Number.isFinite(rawDt) || rawDt <= 0) return this.getSnapshot();
    const dt = Math.min(rawDt, this.config.maxDt);

    if (this.state === FISHING_STATES.INACTIVE) {
      return this.getSnapshot();
    }

    this.stateTime += dt;

    switch (this.state) {
      case FISHING_STATES.CHARGING: {
        this.chargePower += this.chargeDir * this.config.chargeSpeed * dt;
        if (this.chargePower >= 1) {
          this.chargePower = 1;
          this.chargeDir = -1;
        } else if (this.chargePower <= 0.12) {
          this.chargePower = 0.12;
          this.chargeDir = 1;
        }
        break;
      }

      case FISHING_STATES.CASTING: {
        if (this.stateTime >= this.config.castFlightSec) {
          this._enterWaiting();
        }
        break;
      }

      case FISHING_STATES.WAITING: {
        while (
          this.nibblesFired < this.nibbleTimes.length &&
          this.stateTime >= this.nibbleTimes[this.nibblesFired]
        ) {
          this.nibblesFired += 1;
          this._emit('onNibble', {
            castId: this.castId,
            nibbleIndex: this.nibblesFired,
            totalNibbles: this.nibbleTimes.length,
            species: this.currentSpecies,
          });
        }
        if (this.stateTime >= this.waitDuration) {
          this._enterBiting();
        }
        break;
      }

      case FISHING_STATES.BITING: {
        if (this.stateTime >= this.biteWindowSec) {
          this._settleOnce('missed', {
            species: this.currentSpecies,
            sizeCm: 0,
          });
          this._transition(FISHING_STATES.MISSED, { reason: 'bite_timeout' });
        }
        break;
      }

      case FISHING_STATES.REELING: {
        this._stepReeling(dt);
        break;
      }

      case FISHING_STATES.LANDED: {
        if (this.stateTime >= this.config.landedHoldSec) {
          this._resetCastVariables();
          this._transition(FISHING_STATES.IDLE, { reason: 'landed_complete' });
        }
        break;
      }

      case FISHING_STATES.MISSED:
      case FISHING_STATES.ESCAPED: {
        if (this.stateTime >= this.config.outcomeRecoverSec) {
          this._resetCastVariables();
          this._transition(FISHING_STATES.IDLE, { reason: 'outcome_recover' });
        }
        break;
      }

      default:
        break;
    }

    return this.getSnapshot();
  }

  // ---- Fast verification / QA hooks (explicitly required by JW-002) ----

  debugTriggerBite(speciesId = null) {
    if (this.state !== FISHING_STATES.WAITING) {
      return { ok: false, reason: `Expected state "waiting", got "${this.state}"` };
    }
    if (speciesId) {
      this.currentSpecies = getFishSpeciesById(speciesId);
      this.currentSizeCm = rollFishSizeCm(this.currentSpecies, this.rng);
    }
    this._enterBiting();
    return {
      ok: true,
      castId: this.castId,
      species: this.currentSpecies,
    };
  }

  debugTriggerEscape(reason = 'escaped_tension') {
    if (this.state !== FISHING_STATES.REELING && this.state !== FISHING_STATES.BITING) {
      return { ok: false, reason: `Expected state "reeling" or "biting", got "${this.state}"` };
    }
    const normalizedReason = reason === 'slack_lost' || reason === 'escaped_slack'
      ? 'escaped_slack'
      : 'escaped_tension';
    this._clearInputs();
    this.tension = normalizedReason === 'escaped_tension' ? 1 : 0;
    this._settleOnce(normalizedReason, {
      species: this.currentSpecies,
      sizeCm: 0,
    });
    this._transition(FISHING_STATES.ESCAPED, { reason: normalizedReason });
    return { ok: true, castId: this.castId, outcome: normalizedReason };
  }

  debugTriggerMiss() {
    if (this.state !== FISHING_STATES.BITING) {
      return { ok: false, reason: `Expected state "biting", got "${this.state}"` };
    }
    this._clearInputs();
    this._settleOnce('missed', {
      species: this.currentSpecies,
      sizeCm: 0,
    });
    this._transition(FISHING_STATES.MISSED, { reason: 'debug_miss' });
    return { ok: true, castId: this.castId, outcome: 'missed' };
  }

  debugForceCatch() {
    if (this.state !== FISHING_STATES.REELING) {
      return { ok: false, reason: `Expected state "reeling", got "${this.state}"` };
    }
    this._completeCatch();
    return { ok: true, castId: this.castId, species: this.currentSpecies, sizeCm: this.currentSizeCm };
  }

  getSnapshot() {
    return {
      state: this.state,
      stateTime: this.stateTime,
      castId: this.castId,
      isHolding: this.isHolding,
      chargePower: this.chargePower,
      castPower: this.castPower,
      castProgress:
        this.state === FISHING_STATES.CASTING
          ? clamp01(this.stateTime / this.config.castFlightSec)
          : 0,
      waitProgress:
        this.state === FISHING_STATES.WAITING && this.waitDuration > 0
          ? clamp01(this.stateTime / this.waitDuration)
          : 0,
      biteRemaining:
        this.state === FISHING_STATES.BITING
          ? Math.max(0, this.biteWindowSec - this.stateTime)
          : 0,
      biteProgress:
        this.state === FISHING_STATES.BITING && this.biteWindowSec > 0
          ? clamp01(this.stateTime / this.biteWindowSec)
          : 0,
      reelProgress: this.reelProgress,
      tension: this.tension,
      fishPhase: this.fishPhase,
      species: this.currentSpecies,
      sizeCm: this.currentSizeCm,
      lastOutcome: this.lastOutcome,
      totalCatches: this.catchHistory.length,
      totalResults: this.resultHistory.length,
    };
  }

  // ---- Internal helpers ----

  _clearInputs() {
    this.activeInputIds.clear();
    this.isHolding = false;
  }

  _hasUnsettledCast() {
    return (
      this.castId > 0 &&
      this.settledCastId !== this.castId &&
      (this.state === FISHING_STATES.CASTING ||
        this.state === FISHING_STATES.WAITING ||
        this.state === FISHING_STATES.BITING ||
        this.state === FISHING_STATES.REELING)
    );
  }

  _resetCastVariables() {
    this.chargePower = 0;
    this.reelProgress = 0;
    this.tension = 0;
    this.tensionOverflowTime = 0;
    this.slackIdleTime = 0;
    this.fishPhase = 'calm';
    this.fishPhaseTimer = 0;
    this.nibbleTimes = [];
    this.nibblesFired = 0;
  }

  _launchCast(power) {
    this.castId += 1;
    this.castPower = clamp01(power);
    this.currentSpecies = pickFishSpecies(this.rng);
    this.currentSizeCm = rollFishSizeCm(this.currentSpecies, this.rng);
    this._resetCastVariables();
    this._transition(FISHING_STATES.CASTING, { reason: 'release_cast' });
    this._emit('onCastStart', {
      castId: this.castId,
      castPower: this.castPower,
    });
  }

  _enterWaiting() {
    const span = this.config.waitMaxSec - this.config.waitMinSec;
    this.waitDuration = this.config.waitMinSec + span * this.rng();

    // Schedule 1..2 subtle nibble pulses before the real bite
    const nibbleCount =
      this.config.nibblesMin +
      Math.floor(this.rng() * (this.config.nibblesMax - this.config.nibblesMin + 1));
    this.nibbleTimes = [];
    this.nibblesFired = 0;
    for (let i = 0; i < nibbleCount; i++) {
      const t = this.waitDuration - (nibbleCount - i) * this.config.nibbleSpacingSec;
      if (t > 0.55) {
        this.nibbleTimes.push(t);
      }
    }

    this._transition(FISHING_STATES.WAITING, { reason: 'splashdown' });
    this._emit('onSplashdown', {
      castId: this.castId,
      castPower: this.castPower,
      waitDuration: this.waitDuration,
    });
  }

  _enterBiting() {
    this.biteWindowSec = (this.currentSpecies?.biteWindowSec || 2.2) * this.config.biteWindowScale;
    this._transition(FISHING_STATES.BITING, { reason: 'fish_bite' });
    this._emit('onBite', {
      castId: this.castId,
      species: this.currentSpecies,
      biteWindowSec: this.biteWindowSec,
    });
  }

  _beginReeling() {
    this.reelProgress = this.config.initialReelProgress;
    this.tension = 0.22;
    this.tensionOverflowTime = 0;
    this.slackIdleTime = 0;
    this.fishPhase = 'calm';
    this.fishPhaseTimer = 0;
    this.fishPhaseDuration = this.currentSpecies?.staminaCycles?.calmSec || 1.4;
    this._transition(FISHING_STATES.REELING, { reason: 'hook_set' });
  }

  _stepReeling(dt) {
    const species = this.currentSpecies;
    const pullStrength = species?.pullStrength || 0.6;
    const reelSpeed = species?.reelSpeed || 0.35;

    // Alternate fish stamina between calm (safe to reel) and thrashing (ease off!)
    this.fishPhaseTimer += dt;
    if (this.fishPhaseTimer >= this.fishPhaseDuration) {
      this.fishPhaseTimer = 0;
      if (this.fishPhase === 'calm') {
        this.fishPhase = 'thrashing';
        this.fishPhaseDuration = (species?.staminaCycles?.thrashSec || 1.0) * (0.85 + 0.3 * this.rng());
      } else {
        this.fishPhase = 'calm';
        this.fishPhaseDuration = (species?.staminaCycles?.calmSec || 1.4) * (0.85 + 0.3 * this.rng());
      }
    }

    if (this.isHolding) {
      this.slackIdleTime = 0;
      const gain = this.fishPhase === 'thrashing' ? reelSpeed * 0.36 : reelSpeed;
      this.reelProgress = clamp01(this.reelProgress + gain * dt);

      const tensionRate =
        this.fishPhase === 'thrashing'
          ? this.config.reelTensionRiseThrash * (0.75 + 0.5 * pullStrength)
          : this.config.reelTensionRiseCalm * (0.7 + 0.4 * pullStrength);
      this.tension = Math.min(1, this.tension + tensionRate * dt);
    } else {
      const decayMult = this.fishPhase === 'thrashing' ? 0.85 : 1.15;
      this.tension = Math.max(0, this.tension - this.config.reelTensionDecay * decayMult * dt);

      // Fish slowly pulls line back when not reeling, faster while thrashing
      const lossMult = this.fishPhase === 'thrashing' ? 1.55 : 0.72;
      this.reelProgress = Math.max(0, this.reelProgress - this.config.reelSlackLossRate * lossMult * dt);

      if (this.reelProgress <= 0.01) {
        this.slackIdleTime += dt;
      } else {
        this.slackIdleTime = Math.max(0, this.slackIdleTime - dt * 0.5);
      }
    }

    if (this.tension >= 0.995) {
      this.tensionOverflowTime += dt;
    } else {
      this.tensionOverflowTime = Math.max(0, this.tensionOverflowTime - dt * 1.5);
    }

    // Check catch vs escape conditions
    if (this.reelProgress >= 1) {
      this._completeCatch();
      return;
    }

    if (this.tensionOverflowTime >= this.config.tensionOverflowGraceSec) {
      this._clearInputs();
      this._settleOnce('escaped_tension', {
        species: this.currentSpecies,
        sizeCm: 0,
      });
      this._transition(FISHING_STATES.ESCAPED, { reason: 'escaped_tension' });
      return;
    }

    if (this.slackIdleTime >= this.config.slackTimeoutSec) {
      this._clearInputs();
      this._settleOnce('escaped_slack', {
        species: this.currentSpecies,
        sizeCm: 0,
      });
      this._transition(FISHING_STATES.ESCAPED, { reason: 'escaped_slack' });
    }
  }

  _completeCatch() {
    this._clearInputs();
    const record = {
      castId: this.castId,
      species: this.currentSpecies,
      sizeCm: this.currentSizeCm,
      timestamp: Date.now(),
    };
    const settled = this._settleOnce('caught', record);
    if (settled) {
      this.catchHistory.push(record);
      this._emit('onCatch', record);
    }
    this._transition(FISHING_STATES.LANDED, { reason: 'caught' });
  }

  _settleOnce(outcome, extra = {}) {
    if (this.castId <= 0 || this.settledCastId === this.castId) {
      return false;
    }
    this.settledCastId = this.castId;
    const payload = {
      castId: this.castId,
      outcome,
      species: extra.species || this.currentSpecies || null,
      sizeCm: typeof extra.sizeCm === 'number' ? extra.sizeCm : 0,
    };
    this.lastOutcome = payload;
    this.resultHistory.push(payload);
    this._emit('onResult', payload);
    return true;
  }

  _transition(nextState, meta = {}) {
    const prevState = this.state;
    this.state = nextState;
    this.stateTime = 0;
    this._emit('onStateChange', {
      ...this.getSnapshot(),
      prevState,
      reason: meta.reason || '',
    });
  }

  _emit(name, payload) {
    const fn = this.callbacks[name];
    if (typeof fn === 'function') {
      fn(payload);
    }
  }
}

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}
