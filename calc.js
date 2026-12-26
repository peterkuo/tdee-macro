'use strict';

(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.TdeeCalc = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const SCHEMA_VERSION = 1;
  const KG_PER_LB = 0.45359237;
  const CM_PER_IN = 2.54;
  const KCAL_PER_KG = 7700;

  const ACTIVITY_LEVELS = Object.freeze([
    { value: 1.2, key: 'actSedentary' },
    { value: 1.375, key: 'actLight' },
    { value: 1.55, key: 'actModerate' },
    { value: 1.725, key: 'actActive' },
    { value: 1.9, key: 'actAthlete' }
  ]);

  const GOAL_PRESETS = Object.freeze([
    { id: 'cut20', pct: -20, key: 'goalCut20' },
    { id: 'cut', pct: -15, key: 'goalCut' },
    { id: 'maintain', pct: 0, key: 'goalMaintain' },
    { id: 'lean', pct: 10, key: 'goalLean' },
    { id: 'bulk', pct: 15, key: 'goalBulk' }
  ]);

  const MACRO_PRESETS = Object.freeze([
    { id: 'balanced', p: 30, c: 40, f: 30, key: 'macroBalanced' },
    { id: 'highProtein', p: 35, c: 35, f: 30, key: 'macroHighProtein' },
    { id: 'lowCarb', p: 35, c: 25, f: 40, key: 'macroLowCarb' },
    { id: 'endurance', p: 20, c: 55, f: 25, key: 'macroEndurance' }
  ]);

  const DEFAULT_STATE = Object.freeze({
    schemaVersion: SCHEMA_VERSION,
    sex: 'male',
    age: 28,
    heightCm: 175,
    weightKg: 72,
    unit: 'metric',
    activity: 1.55,
    bodyFat: null,
    goal: 'cut',
    offsetKcal: -390,
    macroPreset: 'balanced',
    proteinPct: 30,
    carbsPct: 40,
    fatPct: 30,
    meals: 4
  });

  function clamp(num, min, max) {
    return Math.min(max, Math.max(min, num));
  }

  function roundTo(num, decimals) {
    const f = Math.pow(10, decimals);
    return Math.round(num * f) / f;
  }

  function cmToFtIn(cm) {
    const totalIn = cm / CM_PER_IN;
    let ft = Math.floor(totalIn / 12);
    let inch = Math.round(totalIn - ft * 12);
    if (inch === 12) {
      ft += 1;
      inch = 0;
    }
    return { ft, inch };
  }

  function ftInToCm(ft, inch) {
    return (Number(ft) * 12 + Number(inch)) * CM_PER_IN;
  }

  function kgToLb(kg) {
    return kg / KG_PER_LB;
  }

  function lbToKg(lb) {
    return lb * KG_PER_LB;
  }

  function normalizeActivity(value) {
    const n = Number(value);
    const match = ACTIVITY_LEVELS.find(a => Math.abs(a.value - n) < 0.001);
    return match ? match.value : DEFAULT_STATE.activity;
  }

  function rebalanceMacros(prev, changedKey, rawValue) {
    const keys = ['proteinPct', 'carbsPct', 'fatPct'];
    const others = keys.filter(k => k !== changedKey);
    const minEach = 5;
    const target = Math.round(clamp(Number(rawValue) || 0, minEach, 100 - minEach * 2));
    const remaining = 100 - target;

    const aPrev = Math.max(0, Number(prev[others[0]]) || 0);
    const bPrev = Math.max(0, Number(prev[others[1]]) || 0);
    const sumPrev = aPrev + bPrev;

    let aVal, bVal;
    if (sumPrev <= 0) {
      aVal = Math.floor(remaining / 2);
      bVal = remaining - aVal;
    } else {
      aVal = Math.round((remaining * aPrev) / sumPrev);
      aVal = clamp(aVal, minEach, remaining - minEach);
      bVal = remaining - aVal;
    }

    const next = {
      proteinPct: prev.proteinPct,
      carbsPct: prev.carbsPct,
      fatPct: prev.fatPct
    };
    next[changedKey] = target;
    next[others[0]] = aVal;
    next[others[1]] = bVal;
    return next;
  }

  function detectMacroPreset(p, c, f) {
    const hit = MACRO_PRESETS.find(m => m.p === p && m.c === c && m.f === f);
    return hit ? hit.id : 'custom';
  }

  function computeBmrRaw(state) {
    const bf = state.bodyFat;
    if (typeof bf === 'number' && Number.isFinite(bf) && bf >= 4 && bf <= 60) {
      const leanKg = state.weightKg * (1 - bf / 100);
      return { value: 370 + 21.6 * leanKg, formula: 'katch' };
    }
    const base = 10 * state.weightKg + 6.25 * state.heightCm - 5 * state.age;
    return {
      value: state.sex === 'female' ? base - 161 : base + 5,
      formula: 'mifflin'
    };
  }

  function sanitizeState(raw) {
    const input = raw && typeof raw === 'object' ? raw : {};
    const sex = input.sex === 'female' ? 'female' : 'male';
    const unit = input.unit === 'imperial' ? 'imperial' : 'metric';
    const age = Math.round(clamp(Number.isFinite(Number(input.age)) ? Number(input.age) : DEFAULT_STATE.age, 14, 100));
    const heightCm = roundTo(clamp(Number.isFinite(Number(input.heightCm)) ? Number(input.heightCm) : DEFAULT_STATE.heightCm, 120, 240), 1);
    const weightKg = roundTo(clamp(Number.isFinite(Number(input.weightKg)) ? Number(input.weightKg) : DEFAULT_STATE.weightKg, 30, 250), 1);
    const activity = normalizeActivity(input.activity);

    let bodyFat = null;
    if (input.bodyFat !== null && input.bodyFat !== undefined && input.bodyFat !== '') {
      const bfNum = Number(input.bodyFat);
      if (Number.isFinite(bfNum) && bfNum >= 4 && bfNum <= 60) {
        bodyFat = roundTo(bfNum, 1);
      }
    }

    const baseState = { sex, age, heightCm, weightKg, unit, activity, bodyFat };
    const bmrObj = computeBmrRaw(baseState);
    const tdee = Math.round(bmrObj.value * activity);

    const goalHit = GOAL_PRESETS.find(g => g.id === input.goal);
    let goal = goalHit ? goalHit.id : (input.goal === 'custom' ? 'custom' : DEFAULT_STATE.goal);
    let offsetKcal;
    if (goalHit) {
      offsetKcal = Math.round((tdee * goalHit.pct) / 100 / 10) * 10;
      offsetKcal = clamp(offsetKcal, -750, 750);
    } else if (Number.isFinite(Number(input.offsetKcal))) {
      offsetKcal = Math.round(clamp(Number(input.offsetKcal), -750, 750) / 10) * 10;
    } else {
      offsetKcal = DEFAULT_STATE.offsetKcal;
    }

    let p = Number(input.proteinPct);
    let c = Number(input.carbsPct);
    let f = Number(input.fatPct);
    if (!Number.isFinite(p) || !Number.isFinite(c) || !Number.isFinite(f) || Math.round(p + c + f) !== 100 || p < 5 || c < 5 || f < 5) {
      p = DEFAULT_STATE.proteinPct;
      c = DEFAULT_STATE.carbsPct;
      f = DEFAULT_STATE.fatPct;
    } else {
      p = Math.round(p);
      c = Math.round(c);
      f = 100 - p - c;
      if (f < 5) {
        p = DEFAULT_STATE.proteinPct;
        c = DEFAULT_STATE.carbsPct;
        f = DEFAULT_STATE.fatPct;
      }
    }

    const macroPreset = detectMacroPreset(p, c, f);
    const mealsRaw = Number(input.meals);
    const meals = mealsRaw === 3 || mealsRaw === 5 ? mealsRaw : 4;

    return {
      schemaVersion: SCHEMA_VERSION,
      sex,
      age,
      heightCm,
      weightKg,
      unit,
      activity,
      bodyFat,
      goal,
      offsetKcal,
      macroPreset,
      proteinPct: p,
      carbsPct: c,
      fatPct: f,
      meals
    };
  }

  function calculate(inputState) {
    const s = sanitizeState(inputState);
    const bmrObj = computeBmrRaw(s);
    const bmr = Math.round(bmrObj.value);
    const tdee = Math.round(bmrObj.value * s.activity);
    const targetKcalRaw = tdee + s.offsetKcal;
    const targetKcal = Math.max(800, Math.round(targetKcalRaw));
    const appliedOffset = targetKcal - tdee;
    const offsetPct = tdee > 0 ? roundTo((appliedOffset / tdee) * 100, 1) : 0;

    const weeklyKg = roundTo((appliedOffset * 7) / KCAL_PER_KG, 2);
    const weeklyLb = roundTo(kgToLb(weeklyKg), 2);

    const proteinG = Math.round((targetKcal * (s.proteinPct / 100)) / 4);
    const carbsG = Math.round((targetKcal * (s.carbsPct / 100)) / 4);
    const fatG = Math.round((targetKcal * (s.fatPct / 100)) / 9);

    const proteinKcal = proteinG * 4;
    const carbsKcal = carbsG * 4;
    const fatKcal = fatG * 9;

    const proteinPerKg = roundTo(proteinG / s.weightKg, 2);
    const carbsPerKg = roundTo(carbsG / s.weightKg, 2);
    const fatPerKg = roundTo(fatG / s.weightKg, 2);

    const weightLb = kgToLb(s.weightKg);
    const proteinPerLb = roundTo(proteinG / weightLb, 2);
    const carbsPerLb = roundTo(carbsG / weightLb, 2);
    const fatPerLb = roundTo(fatG / weightLb, 2);

    const floor = s.sex === 'female' ? 1200 : 1500;
    const warning = targetKcal < floor ? 'floor' : (targetKcal < bmr ? 'belowBmr' : null);

    return {
      state: s,
      formula: bmrObj.formula,
      bmr,
      tdee,
      targetKcal,
      appliedOffset,
      offsetPct,
      weeklyKg,
      weeklyLb,
      macros: {
        protein: { g: proteinG, kcal: proteinKcal, pct: s.proteinPct, perKg: proteinPerKg, perLb: proteinPerLb },
        carbs: { g: carbsG, kcal: carbsKcal, pct: s.carbsPct, perKg: carbsPerKg, perLb: carbsPerLb },
        fat: { g: fatG, kcal: fatKcal, pct: s.fatPct, perKg: fatPerKg, perLb: fatPerLb }
      },
      perMeal: {
        kcal: Math.round(targetKcal / s.meals),
        proteinG: Math.round(proteinG / s.meals),
        carbsG: Math.round(carbsG / s.meals),
        fatG: Math.round(fatG / s.meals)
      },
      warning,
      floor
    };
  }

  function encodeHash(state) {
    const s = sanitizeState(state);
    const params = new URLSearchParams();
    params.set('sex', s.sex === 'female' ? 'f' : 'm');
    params.set('age', String(s.age));
    params.set('h', String(s.heightCm));
    params.set('w', String(s.weightKg));
    params.set('act', String(s.activity));
    params.set('goal', s.goal);
    if (s.goal === 'custom') params.set('off', String(s.offsetKcal));
    params.set('p', String(s.proteinPct));
    params.set('c', String(s.carbsPct));
    params.set('f', String(s.fatPct));
    params.set('m', String(s.meals));
    params.set('u', s.unit);
    if (s.bodyFat !== null) params.set('bf', String(s.bodyFat));
    return '#' + params.toString();
  }

  function parseHash(hashStr) {
    if (!hashStr || typeof hashStr !== 'string') return null;
    const raw = hashStr.startsWith('#') ? hashStr.slice(1) : hashStr;
    if (!raw || !raw.includes('=')) return null;
    const params = new URLSearchParams(raw);
    const patch = {};
    let recognized = 0;

    const sex = params.get('sex');
    if (sex === 'm' || sex === 'f') { patch.sex = sex === 'f' ? 'female' : 'male'; recognized++; }
    const age = params.get('age');
    if (age !== null && Number.isFinite(Number(age))) { patch.age = Number(age); recognized++; }
    const h = params.get('h');
    if (h !== null && Number.isFinite(Number(h))) { patch.heightCm = Number(h); recognized++; }
    const w = params.get('w');
    if (w !== null && Number.isFinite(Number(w))) { patch.weightKg = Number(w); recognized++; }
    const act = params.get('act');
    if (act !== null && Number.isFinite(Number(act))) { patch.activity = normalizeActivity(act); recognized++; }
    const goal = params.get('goal');
    if (goal && (goal === 'custom' || GOAL_PRESETS.some(g => g.id === goal))) { patch.goal = goal; recognized++; }
    const off = params.get('off');
    if (off !== null && Number.isFinite(Number(off))) { patch.offsetKcal = Number(off); recognized++; }
    const p = params.get('p'), c = params.get('c'), f = params.get('f');
    if (p !== null && c !== null && f !== null) {
      patch.proteinPct = Number(p);
      patch.carbsPct = Number(c);
      patch.fatPct = Number(f);
      recognized++;
    }
    const m = params.get('m');
    if (m === '3' || m === '4' || m === '5') { patch.meals = Number(m); recognized++; }
    const u = params.get('u');
    if (u === 'metric' || u === 'imperial') { patch.unit = u; recognized++; }
    const bf = params.get('bf');
    if (bf !== null && Number.isFinite(Number(bf))) { patch.bodyFat = Number(bf); recognized++; }

    return recognized >= 2 ? sanitizeState({ ...DEFAULT_STATE, ...patch }) : null;
  }

  function sanitizeSnapshots(rawList) {
    if (!Array.isArray(rawList)) return [];
    const out = [];
    for (const item of rawList.slice(0, 200)) {
      if (!item || typeof item !== 'object') continue;
      const date = typeof item.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(item.date)
        ? item.date
        : null;
      const id = typeof item.id === 'string' && item.id.length <= 40 ? item.id : String(out.length + 1);
      if (!date) continue;
      const state = sanitizeState(item.state || item);
      const calc = calculate(state);
      out.push({
        id,
        date,
        state,
        summary: {
          bmr: calc.bmr,
          tdee: calc.tdee,
          targetKcal: calc.targetKcal,
          proteinG: calc.macros.protein.g,
          carbsG: calc.macros.carbs.g,
          fatG: calc.macros.fat.g
        }
      });
    }
    return out;
  }

  function validateBackupPayload(payload) {
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
      throw Error('invalid-backup');
    }
    if (payload.app !== undefined && payload.app !== 'tdee-macro') {
      throw Error('wrong-app');
    }
    const state = payload.state ? sanitizeState(payload.state) : null;
    const snapshots = sanitizeSnapshots(payload.snapshots || []);
    return { schemaVersion: SCHEMA_VERSION, app: 'tdee-macro', state, snapshots };
  }

  return {
    SCHEMA_VERSION,
    KG_PER_LB,
    CM_PER_IN,
    ACTIVITY_LEVELS,
    GOAL_PRESETS,
    MACRO_PRESETS,
    DEFAULT_STATE,
    clamp,
    roundTo,
    cmToFtIn,
    ftInToCm,
    kgToLb,
    lbToKg,
    rebalanceMacros,
    detectMacroPreset,
    sanitizeState,
    calculate,
    encodeHash,
    parseHash,
    sanitizeSnapshots,
    validateBackupPayload
  };
});
