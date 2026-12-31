'use strict';

(() => {
  const Calc = globalThis.TdeeCalc;
  const el = id => document.getElementById(id);

  const LANG_KEY = 'tdee-macro.language';
  const STATE_KEY = 'tdee-macro.state.v1';
  const LOG_KEY = 'tdee-macro.logs.v1';

  const language = el('language');
  const dialog = document.querySelector('dialog');
  const toast = el('toast');
  const toastMsg = el('toastMsg');
  const toastUndo = el('toastUndo');

  let toastTimer = 0;
  let undoAction = null;

  function showToast(message, opts = {}) {
    if (!toast || !toastMsg) return;
    clearTimeout(toastTimer);
    undoAction = typeof opts.onUndo === 'function' ? opts.onUndo : null;
    toastMsg.textContent = String(message ?? '');
    if (toastUndo) {
      if (undoAction) {
        toastUndo.textContent = currentText().undo;
        toastUndo.hidden = false;
      } else {
        toastUndo.hidden = true;
      }
    }
    const durationMs = opts.durationMs || (undoAction ? 4500 : 1900);
    if (typeof toast.showPopover === 'function') {
      try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
      try { toast.showPopover(); } catch {}
    }
    toast.classList.add('show');
    toastTimer = setTimeout(() => {
      toast.classList.remove('show');
      undoAction = null;
      if (toastUndo) toastUndo.hidden = true;
      if (typeof toast.hidePopover === 'function') {
        try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
      }
    }, durationMs);
  }

  if (toastUndo) {
    toastUndo.addEventListener('click', () => {
      const fn = undoAction;
      undoAction = null;
      clearTimeout(toastTimer);
      toast.classList.remove('show');
      toastUndo.hidden = true;
      if (typeof toast.hidePopover === 'function') {
        try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
      }
      if (fn) fn();
    });
  }

  function safeReadJson(key) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }

  function safeWriteJson(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  }

  function safeRemove(key) {
    try {
      localStorage.removeItem(key);
    } catch {}
  }

  let choice = matchLanguage(new URLSearchParams(location.search).get('lang'));
  try { choice ||= matchLanguage(localStorage.getItem(LANG_KEY)); } catch {}

  function currentLang() {
    return choice || detectLanguage(navigator.languages, navigator.language);
  }

  function currentText() {
    return messages[currentLang()] || messages.en;
  }

  function displayVersion() {
    return (typeof RELEASE === 'string' ? RELEASE : 'v001') + ' · Beta';
  }

  let state = (() => {
    const fromHash = Calc.parseHash(location.hash);
    if (fromHash) return fromHash;
    const saved = safeReadJson(STATE_KEY);
    if (saved) return Calc.sanitizeState(saved);
    return Calc.sanitizeState(Calc.DEFAULT_STATE);
  })();

  let logs = Calc.sanitizeSnapshots(safeReadJson(LOG_KEY));

  // Expose conservative editing guard for site.js manual update check
  globalThis.isEditing = () => {
    const active = document.activeElement;
    return Boolean(active && (active.tagName === 'INPUT' || active.tagName === 'SELECT'));
  };

  function persistState() {
    safeWriteJson(STATE_KEY, state);
  }

  function persistLogs() {
    safeWriteJson(LOG_KEY, logs);
  }

  function fmtNum(n) {
    const lang = currentLang();
    try {
      return new Intl.NumberFormat(lang).format(n);
    } catch {
      return String(n);
    }
  }

  function fmtSigned(n, suffix = '') {
    const sign = n > 0 ? '+' : '';
    return sign + fmtNum(n) + (suffix ? ' ' + suffix : '');
  }

  function todayIso() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function fillLanguageOptions() {
    language.add(new Option('', 'auto'));
    for (const [code, dict] of Object.entries(messages)) {
      language.add(new Option(dict.name, code));
    }
  }

  function syncFormInputs() {
    const isImperial = state.unit === 'imperial';
    el('unitMetric').setAttribute('aria-pressed', String(!isImperial));
    el('unitImperial').setAttribute('aria-pressed', String(isImperial));
    el('heightMetricWrap').hidden = isImperial;
    el('heightImperialWrap').hidden = !isImperial;
    el('weightUnit').textContent = isImperial ? 'lb' : 'kg';

    el('sexMale').setAttribute('aria-pressed', String(state.sex === 'male'));
    el('sexFemale').setAttribute('aria-pressed', String(state.sex === 'female'));

    const activeId = document.activeElement?.id;
    if (activeId !== 'age') el('age').value = String(state.age);
    if (isImperial) {
      const { ft, inch } = Calc.cmToFtIn(state.heightCm);
      if (activeId !== 'heightFt') el('heightFt').value = String(ft);
      if (activeId !== 'heightIn') el('heightIn').value = String(inch);
      if (activeId !== 'weight') el('weight').value = String(Calc.roundTo(Calc.kgToLb(state.weightKg), 1));
    } else {
      if (activeId !== 'heightCm') el('heightCm').value = String(state.heightCm);
      if (activeId !== 'weight') el('weight').value = String(state.weightKg);
    }

    el('activity').value = String(state.activity);
    if (activeId !== 'bodyFat') {
      el('bodyFat').value = state.bodyFat !== null ? String(state.bodyFat) : '';
    }

    for (const btn of document.querySelectorAll('[data-goal]')) {
      btn.setAttribute('aria-pressed', String(btn.dataset.goal === state.goal));
    }
    el('offsetKcal').value = String(state.offsetKcal);

    for (const btn of document.querySelectorAll('[data-macro-preset]')) {
      btn.setAttribute('aria-pressed', String(btn.dataset.macroPreset === state.macroPreset));
    }
    el('proteinPct').value = String(state.proteinPct);
    el('carbsPct').value = String(state.carbsPct);
    el('fatPct').value = String(state.fatPct);

    for (const btn of document.querySelectorAll('[data-meals]')) {
      btn.setAttribute('aria-pressed', String(Number(btn.dataset.meals) === state.meals));
    }
  }

  function goalLabel(goalId, t) {
    const map = {
      cut20: t.goalCut20,
      cut: t.goalCut,
      maintain: t.goalMaintain,
      lean: t.goalLean,
      bulk: t.goalBulk,
      custom: t.goalCustom
    };
    return map[goalId] || t.goalCustom;
  }

  function renderResults() {
    const t = currentText();
    const res = Calc.calculate(state);
    state = res.state;
    const isImp = state.unit === 'imperial';

    el('targetKcal').textContent = fmtNum(res.targetKcal);
    el('bmrValue').textContent = fmtNum(res.bmr);
    el('tdeeValue').textContent = fmtNum(res.tdee);

    const deltaSign = res.appliedOffset > 0 ? '+' : '';
    el('deltaBadge').textContent = `${deltaSign}${fmtNum(res.appliedOffset)} kcal`;
    el('offsetKcalOut').textContent = `${deltaSign}${fmtNum(res.appliedOffset)} kcal`;
    el('offsetPctOut').textContent = `${res.offsetPct > 0 ? '+' : ''}${res.offsetPct}%`;

    const weeklyVal = isImp ? res.weeklyLb : res.weeklyKg;
    const weeklyUnit = isImp ? 'lb' : 'kg';
    el('weeklyPaceValue').textContent = `${weeklyVal > 0 ? '+' : ''}${weeklyVal.toFixed(2)} ${weeklyUnit}`;

    el('formulaNote').textContent = res.formula === 'katch' ? t.formulaKatch : t.formulaMifflin;

    const safety = el('safetyNote');
    if (res.warning === 'floor') {
      safety.textContent = t.warnFloor.replace('{floor}', fmtNum(res.floor));
      safety.hidden = false;
    } else if (res.warning === 'belowBmr') {
      safety.textContent = t.warnBelowBmr;
      safety.hidden = false;
    } else {
      safety.hidden = true;
    }

    el('barProtein').style.width = res.macros.protein.pct + '%';
    el('barCarbs').style.width = res.macros.carbs.pct + '%';
    el('barFat').style.width = res.macros.fat.pct + '%';

    el('proteinG').textContent = fmtNum(res.macros.protein.g);
    el('carbsG').textContent = fmtNum(res.macros.carbs.g);
    el('fatG').textContent = fmtNum(res.macros.fat.g);

    el('proteinMeta').textContent = `${res.macros.protein.pct}% · ${fmtNum(res.macros.protein.kcal)} kcal`;
    el('carbsMeta').textContent = `${res.macros.carbs.pct}% · ${fmtNum(res.macros.carbs.kcal)} kcal`;
    el('fatMeta').textContent = `${res.macros.fat.pct}% · ${fmtNum(res.macros.fat.kcal)} kcal`;

    const ratioUnit = isImp ? 'g/lb' : 'g/kg';
    el('proteinRatio').textContent = `${isImp ? res.macros.protein.perLb : res.macros.protein.perKg} ${ratioUnit}`;
    el('carbsRatio').textContent = `${isImp ? res.macros.carbs.perLb : res.macros.carbs.perKg} ${ratioUnit}`;
    el('fatRatio').textContent = `${isImp ? res.macros.fat.perLb : res.macros.fat.perKg} ${ratioUnit}`;

    el('proteinPctOut').textContent = `${state.proteinPct}%`;
    el('carbsPctOut').textContent = `${state.carbsPct}%`;
    el('fatPctOut').textContent = `${state.fatPct}%`;
    el('macroSumBadge').textContent = `${state.proteinPct + state.carbsPct + state.fatPct}%`;

    el('perMealSummary').textContent =
      `${fmtNum(res.perMeal.kcal)} kcal · P ${fmtNum(res.perMeal.proteinG)}g · C ${fmtNum(res.perMeal.carbsG)}g · F ${fmtNum(res.perMeal.fatG)}g`;
  }

  function renderLogs() {
    const t = currentText();
    el('logCount').textContent = String(logs.length);
    el('logEmpty').hidden = logs.length > 0;
    el('clearLogs').disabled = logs.length === 0;
    const list = el('logList');
    list.replaceChildren();

    for (const entry of logs) {
      const li = document.createElement('li');
      li.className = 'log-item';

      const info = document.createElement('div');
      info.className = 'log-info';

      const title = document.createElement('div');
      title.className = 'log-title';
      const wVal = entry.state.unit === 'imperial'
        ? `${Calc.roundTo(Calc.kgToLb(entry.state.weightKg), 1)} lb`
        : `${entry.state.weightKg} kg`;
      title.textContent = `${entry.date} · ${wVal} · ${goalLabel(entry.state.goal, t)} · ${fmtNum(entry.summary.targetKcal)} kcal`;

      const sub = document.createElement('div');
      sub.className = 'log-sub';
      sub.textContent = `BMR ${fmtNum(entry.summary.bmr)} · TDEE ${fmtNum(entry.summary.tdee)} · P ${entry.summary.proteinG}g / C ${entry.summary.carbsG}g / F ${entry.summary.fatG}g`;

      info.append(title, sub);

      const actions = document.createElement('div');
      actions.className = 'log-actions';

      const loadBtn = document.createElement('button');
      loadBtn.type = 'button';
      loadBtn.className = 'btn-small';
      loadBtn.textContent = t.loadLog;
      loadBtn.addEventListener('click', () => {
        const prev = { ...state };
        state = Calc.sanitizeState(entry.state);
        persistState();
        syncFormInputs();
        renderResults();
        showToast(t.loadedMsg, {
          onUndo: () => {
            state = prev;
            persistState();
            syncFormInputs();
            renderResults();
          }
        });
      });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'btn-small btn-danger-ghost';
      delBtn.textContent = t.deleteLog;
      delBtn.addEventListener('click', () => {
        const prevLogs = logs.slice();
        logs = logs.filter(item => item.id !== entry.id);
        persistLogs();
        renderLogs();
        showToast(t.deletedMsg, {
          onUndo: () => {
            logs = prevLogs;
            persistLogs();
            renderLogs();
          }
        });
      });

      actions.append(loadBtn, delBtn);
      li.append(info, actions);
      list.append(li);
    }
  }

  function translate() {
    const code = currentLang();
    const t = messages[code] || messages.en;
    document.documentElement.lang = code;
    document.documentElement.dir = code === 'ar' ? 'rtl' : 'ltr';
    document.title = t.appName;
    if (language.options[0]) language.options[0].textContent = t.auto;
    language.value = choice || 'auto';
    el('version').textContent = displayVersion();
    for (const id of ['language', 'help', 'close']) {
      const node = el(id);
      if (node) node.setAttribute('aria-label', t[id]);
    }
    for (const node of document.querySelectorAll('[data-text]')) {
      const key = node.dataset.text;
      if (t[key]) node.textContent = t[key];
    }
    const fb = el('feedback');
    if (fb) {
      const ver = typeof RELEASE === 'string' ? RELEASE : 'v001';
      const params = new URLSearchParams({ app: 'tdee-macro', v: ver, lang: code });
      fb.setAttribute('href', 'https://peterkuo.github.io/webApps/feedback/?' + params.toString());
    }
    const more = document.querySelector('a[data-text="moreApps"]');
    if (more) more.setAttribute('aria-label', t.moreApps + ' (' + t.opensNewTab + ')');
    syncFormInputs();
    renderResults();
    renderLogs();
  }

  function buildShareSummary() {
    const t = currentText();
    const res = Calc.calculate(state);
    const lines = [
      `${t.appName} — ${fmtNum(res.targetKcal)} kcal/day (${goalLabel(state.goal, t)})`,
      `BMR: ${fmtNum(res.bmr)} · TDEE: ${fmtNum(res.tdee)} · ${fmtSigned(res.appliedOffset, 'kcal')}`,
      `${t.protein}: ${res.macros.protein.g}g (${res.macros.protein.pct}%) · ${t.carbs}: ${res.macros.carbs.g}g (${res.macros.carbs.pct}%) · ${t.fat}: ${res.macros.fat.g}g (${res.macros.fat.pct}%)`,
      `${t.perMeal} (×${state.meals}): ${res.perMeal.kcal} kcal · P ${res.perMeal.proteinG}g · C ${res.perMeal.carbsG}g · F ${res.perMeal.fatG}g`
    ];
    let shareUrl = '';
    if (location.protocol === 'https:' || location.protocol === 'http:') {
      const base = location.origin + location.pathname;
      const hash = Calc.encodeHash(state);
      shareUrl = base + hash;
      lines.push(shareUrl);
    }
    return { text: lines.join('\n'), url: shareUrl, title: t.appName };
  }

  async function copyToClipboard(text) {
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch {}
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch {
      return false;
    }
  }

  function updateState(patch, opts = {}) {
    state = Calc.sanitizeState({ ...state, ...patch });
    persistState();
    if (!opts.skipSync) syncFormInputs();
    renderResults();
  }

  // Wire header controls
  fillLanguageOptions();
  language.addEventListener('change', () => {
    choice = matchLanguage(language.value);
    try {
      if (choice) localStorage.setItem(LANG_KEY, choice);
      else localStorage.removeItem(LANG_KEY);
    } catch {}
    if (location.protocol !== 'file:') {
      const url = new URL(location.href);
      url.searchParams.delete('lang');
      history.replaceState(null, '', url);
    }
    translate();
  });

  window.addEventListener('languagechange', () => { if (!choice) translate(); });
  el('help').addEventListener('click', () => dialog.showModal());
  document.addEventListener('keydown', e => {
    if (e.key === '?' && !dialog.open && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) {
      e.preventDefault();
      dialog.showModal();
    }
  });

  // Unit & sex
  el('unitMetric').addEventListener('click', () => updateState({ unit: 'metric' }));
  el('unitImperial').addEventListener('click', () => updateState({ unit: 'imperial' }));
  el('sexMale').addEventListener('click', () => updateState({ sex: 'male' }));
  el('sexFemale').addEventListener('click', () => updateState({ sex: 'female' }));

  // Numeric inputs
  el('age').addEventListener('input', e => {
    const v = Number(e.target.value);
    if (Number.isFinite(v) && v >= 14 && v <= 100) updateState({ age: Math.round(v) }, { skipSync: true });
  });
  el('age').addEventListener('change', () => syncFormInputs());

  el('heightCm').addEventListener('input', e => {
    const v = Number(e.target.value);
    if (Number.isFinite(v) && v >= 120 && v <= 240) updateState({ heightCm: v }, { skipSync: true });
  });
  el('heightCm').addEventListener('change', () => syncFormInputs());

  function onImperialHeightInput() {
    const ft = Number(el('heightFt').value);
    const inch = Number(el('heightIn').value);
    if (Number.isFinite(ft) && Number.isFinite(inch)) {
      updateState({ heightCm: Calc.ftInToCm(ft, inch) }, { skipSync: true });
    }
  }
  el('heightFt').addEventListener('input', onImperialHeightInput);
  el('heightIn').addEventListener('input', onImperialHeightInput);
  el('heightFt').addEventListener('change', () => syncFormInputs());
  el('heightIn').addEventListener('change', () => syncFormInputs());

  el('weight').addEventListener('input', e => {
    const v = Number(e.target.value);
    if (!Number.isFinite(v) || v <= 0) return;
    const kg = state.unit === 'imperial' ? Calc.lbToKg(v) : v;
    if (kg >= 30 && kg <= 250) updateState({ weightKg: kg }, { skipSync: true });
  });
  el('weight').addEventListener('change', () => syncFormInputs());

  el('activity').addEventListener('change', e => updateState({ activity: Number(e.target.value) }));

  el('bodyFat').addEventListener('input', e => {
    const raw = e.target.value.trim();
    if (raw === '') {
      updateState({ bodyFat: null }, { skipSync: true });
      return;
    }
    const v = Number(raw);
    if (Number.isFinite(v) && v >= 4 && v <= 60) updateState({ bodyFat: v }, { skipSync: true });
  });
  el('bodyFat').addEventListener('change', () => syncFormInputs());

  // Goal buttons & slider
  const goalButtons = [
    ['goalCut20', 'cut20'],
    ['goalCut', 'cut'],
    ['goalMaintain', 'maintain'],
    ['goalLean', 'lean'],
    ['goalBulk', 'bulk']
  ];
  for (const [id, goalId] of goalButtons) {
    el(id).addEventListener('click', () => updateState({ goal: goalId }));
  }

  el('offsetKcal').addEventListener('input', e => {
    updateState({ goal: 'custom', offsetKcal: Number(e.target.value) });
  });

  // Macro presets & sliders
  const macroButtons = [
    ['macroBalanced', 'balanced'],
    ['macroHighProtein', 'highProtein'],
    ['macroLowCarb', 'lowCarb'],
    ['macroEndurance', 'endurance']
  ];
  for (const [id, presetId] of macroButtons) {
    el(id).addEventListener('click', () => {
      const preset = Calc.MACRO_PRESETS.find(p => p.id === presetId);
      if (preset) updateState({ proteinPct: preset.p, carbsPct: preset.c, fatPct: preset.f });
    });
  }

  for (const key of ['proteinPct', 'carbsPct', 'fatPct']) {
    el(key).addEventListener('input', e => {
      const next = Calc.rebalanceMacros(state, key, Number(e.target.value));
      updateState(next);
    });
  }

  // Meals toggle
  const mealButtons = [['meals3', 3], ['meals4', 4], ['meals5', 5]];
  for (const [id, count] of mealButtons) {
    el(id).addEventListener('click', () => updateState({ meals: count }));
  }

  // Result actions
  el('sharePlan').addEventListener('click', async () => {
    const t = currentText();
    const payload = buildShareSummary();
    try {
      if (navigator.share) {
        await navigator.share({ title: payload.title, text: payload.text });
        showToast(t.sharedMsg);
        return;
      }
    } catch (err) {
      if (err && err.name === 'AbortError') return;
    }
    const ok = await copyToClipboard(payload.text);
    showToast(ok ? t.copiedMsg : t.copyFailedMsg);
  });

  el('copyPlan').addEventListener('click', async () => {
    const t = currentText();
    const payload = buildShareSummary();
    const ok = await copyToClipboard(payload.text);
    showToast(ok ? t.copiedMsg : t.copyFailedMsg);
  });

  el('saveSnapshot').addEventListener('click', () => {
    const t = currentText();
    const res = Calc.calculate(state);
    const entry = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      date: todayIso(),
      state: res.state,
      summary: {
        bmr: res.bmr,
        tdee: res.tdee,
        targetKcal: res.targetKcal,
        proteinG: res.macros.protein.g,
        carbsG: res.macros.carbs.g,
        fatG: res.macros.fat.g
      }
    };
    logs = [entry, ...logs].slice(0, 200);
    persistLogs();
    renderLogs();
    showToast(t.savedMsg);
  });

  // Reset with Undo (R099)
  el('resetSample').addEventListener('click', () => {
    const t = currentText();
    const prev = { ...state };
    state = Calc.sanitizeState(Calc.DEFAULT_STATE);
    persistState();
    syncFormInputs();
    renderResults();
    showToast(t.resetMsg, {
      onUndo: () => {
        state = prev;
        persistState();
        syncFormInputs();
        renderResults();
      }
    });
  });

  // JSON Backup & Restore
  el('exportJson').addEventListener('click', () => {
    const t = currentText();
    const backup = {
      schemaVersion: Calc.SCHEMA_VERSION,
      app: 'tdee-macro',
      exportedAt: new Date().toISOString(),
      state,
      snapshots: logs
    };
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.setAttribute('href', url);
    a.download = `tdee-macro-backup-${todayIso()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(t.exportedMsg);
  });

  el('importJson').addEventListener('click', () => el('importFile').click());
  el('importFile').addEventListener('change', async e => {
    const t = currentText();
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const valid = Calc.validateBackupPayload(parsed);
      const prevState = { ...state };
      const prevLogs = logs.slice();
      if (valid.state) state = valid.state;
      logs = valid.snapshots;
      persistState();
      persistLogs();
      syncFormInputs();
      renderResults();
      renderLogs();
      showToast(t.importedMsg, {
        onUndo: () => {
          state = prevState;
          logs = prevLogs;
          persistState();
          persistLogs();
          syncFormInputs();
          renderResults();
          renderLogs();
        }
      });
    } catch {
      showToast(t.importFailedMsg);
    }
  });

  el('clearLogs').addEventListener('click', () => {
    if (!logs.length) return;
    const t = currentText();
    const prevLogs = logs.slice();
    logs = [];
    persistLogs();
    renderLogs();
    showToast(t.clearedMsg, {
      onUndo: () => {
        logs = prevLogs;
        persistLogs();
        renderLogs();
      }
    });
  });

  // Global error safety net
  window.addEventListener('error', () => {
    showToast(currentText().errorFallback);
  });
  window.addEventListener('unhandledrejection', () => {
    showToast(currentText().errorFallback);
  });

  // Initial render
  translate();
})();

;(() => {
  const b = typeof document !== 'undefined' && document.getElementById('helpShareApp');
  if (!b || b.dataset.boundShareApp) return;
  b.dataset.boundShareApp = '1';
  b.addEventListener('click', async () => {
    const u = (location.protocol === 'http:' || location.protocol === 'https:') ? (location.origin + location.pathname) : location.href;
    const title = document.title || '';
    try {
      if (navigator.share) { await navigator.share({ title, url: u }); return; }
    } catch (e) { if (e && e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(u); } catch { window.prompt('URL', u); }
  });
})();
