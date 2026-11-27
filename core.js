const STORAGE_KEY = 'discipline_gains_16_v1';
const THEME_KEY = 'discipline_gains_theme_v1';
const GEMINI_KEY_STORAGE = 'nda_coach_api_key_v1';
const GEMINI_MODEL_STORAGE = 'nda_coach_model_v1';

const WEEK_COLORS = [
  { bg: '#93a3c7', soft: 'var(--w1-soft)', cb: 'cb-w1' },
  { bg: '#c495aa', soft: 'var(--w2-soft)', cb: 'cb-w2' },
  { bg: '#92ada9', soft: 'var(--w3-soft)', cb: 'cb-w3' },
  { bg: '#c4b291', soft: 'var(--w4-soft)', cb: 'cb-w4' },
  { bg: '#a7a3c2', soft: 'var(--w5-soft)', cb: 'cb-w5' }
];

const PILLARS = [
  { key: 'kcal', label: '🔥 Kcal Intake', short: 'Kcal', defaultGoal: 28 },
  { key: 'protein', label: '🥩 Protein', short: 'Protein', defaultGoal: 28 },
  { key: 'water', label: '💧 Hydration', short: 'Hydration', defaultGoal: 28 },
  { key: 'run', label: '🏃 Running', short: 'Running', defaultGoal: 22 },
  { key: 'workout', label: '💪 Workout', short: 'Workout', defaultGoal: 24 },
  { key: 'sleep', label: '😴 Sleep', short: 'Sleep', defaultGoal: 28 },
  { key: 'study', label: '📚 Study', short: 'Study', defaultGoal: 28 },
  { key: 'skill', label: '🧠 Skill / Read', short: 'Skill', defaultGoal: 25 },
  { key: 'screen', label: '📵 Screen Limit', short: 'Screen Limit', defaultGoal: 26 }
];

const NUMERIC_KEYS = ['kcal', 'protein', 'water', 'run', 'sleep', 'study', 'skill'];
const now = new Date();
let currentYear = now.getFullYear();
let currentMonth = now.getMonth();
let selectedDay = Math.min(now.getDate(), getDaysInMonth(currentYear, currentMonth));

function monthKey(y = currentYear, m = currentMonth) { return `${y}-${String(m + 1).padStart(2, '0')}`; }
function getDaysInMonth(y, m) { return new Date(y, m + 1, 0).getDate(); }

function defaultNdaProfile() {
  return {
    running: { sessionsCompleted: 0, best1600Sec: null, latest1600Sec: null },
    bodyComp: {
      syncSelectedDay: true, sex: 'male', age: 18, height: 173, weight: 56.5, bf: '', exp: 'beginner',
      sleepHrs: 8.0, studyHrs: 4.0, standHrs: 4.5, steps: 4000, liftMins: 60, liftMet: 5.5,
      walkKm: 2.0, runKm: 0, runEffort: 'slow', ptMins: 0, kcal: 2650, protein: 115
    }
  };
}

function createEmptyMonth(carryTargets = null, carryWeight = null) {
  return {
    targets: carryTargets ? { ...carryTargets } : { kcal: 2600, protein: 110, water: 3.0, run: 2.5, sleep: 8.0, study: 3.5, skill: 30 },
    pillarGoals: { kcal: 28, protein: 28, water: 28, run: 22, workout: 24, sleep: 28, study: 28, skill: 25, screen: 26 },
    days: {},
    weight: carryWeight ? { start: carryWeight.start, target: carryWeight.target, weeklyGoal: carryWeight.weeklyGoal, weeks: [null, null, null, null, null] } : { start: 56.0, target: 62.0, weeklyGoal: 0.5, weeks: [null, null, null, null, null] },
    improvement: {
      wins: '', focus: '',
      actions: [
        { id: 'a1', text: 'Drink a high-calorie protein shake (milk, banana, peanut butter, oats)', done: false },
        { id: 'a2', text: 'Keep phone outside the bed 45 mins before sleep', done: false },
        { id: 'a3', text: 'Finish hardest study subject before checking social media', done: false }
      ]
    }
  };
}

function buildStarterDemo() {
  const m = createEmptyMonth();
  const sample = [
    { kcal: 2650, protein: 115, water: 3.0, run: 2.5, workout: true, sleep: 8.0, study: 4.0, skill: 30, screen: true },
    { kcal: 2720, protein: 120, water: 3.25, run: 3.0, workout: true, sleep: 8.0, study: 3.5, skill: 35, screen: true },
    { kcal: 2450, protein: 100, water: 2.5, run: 2.5, workout: false, sleep: 7.0, study: 4.5, skill: 30, screen: false },
    { kcal: 2800, protein: 122, water: 3.0, run: 2.5, workout: true, sleep: 8.0, study: 4.0, skill: 40, screen: true },
    { kcal: 2680, protein: 112, water: 3.0, run: 0, workout: true, sleep: 8.5, study: 3.5, skill: 30, screen: true },
    { kcal: 2750, protein: 118, water: 3.5, run: 4.0, workout: true, sleep: 8.0, study: 5.0, skill: 45, screen: true },
    { kcal: 2610, protein: 110, water: 3.0, run: 2.5, workout: false, sleep: 8.5, study: 3.0, skill: 20, screen: true }
  ];
  sample.forEach((s, idx) => {
    m.days[idx + 1] = {
      ...s,
      checks: {
        kcal: s.kcal >= m.targets.kcal, protein: s.protein >= m.targets.protein, water: s.water >= m.targets.water,
        run: s.run >= m.targets.run, workout: s.workout, sleep: s.sleep >= m.targets.sleep,
        study: s.study >= m.targets.study, skill: s.skill >= m.targets.skill, screen: s.screen
      }
    };
  });
  m.weight.weeks = [56.5, 57.1, null, null, null];
  m.improvement.wins = 'Hit calorie & protein target 6/7 days in Week 1 and gained +0.5 kg.';
  m.improvement.focus = 'Keep Wednesday sleep at 8 hours and stay consistent with reading.';
  m.improvement.actions[0].done = true;
  return m;
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.months && typeof parsed.months === 'object') return parsed;
    }
  } catch (e) {}
  return { months: { [monthKey()]: buildStarterDemo() }, ndaProfile: defaultNdaProfile() };
}

let state = loadState();

function ensureNdaProfile() {
  const def = defaultNdaProfile();
  if (!state.ndaProfile) state.ndaProfile = def;
  if (!state.ndaProfile.running) state.ndaProfile.running = { ...def.running };
  state.ndaProfile.bodyComp = { ...def.bodyComp, ...(state.ndaProfile.bodyComp || {}) };
  return state.ndaProfile;
}

function getMonthData() {
  const mk = monthKey();
  if (!state.months[mk]) {
    const keys = Object.keys(state.months);
    const prev = keys.length ? state.months[keys[keys.length - 1]] : null;
    state.months[mk] = createEmptyMonth(prev?.targets, prev?.weight);
    saveState(false);
  }
  const m = state.months[mk];
  if (!m.days) m.days = {};
  if (!m.targets) m.targets = createEmptyMonth().targets;
  if (!m.pillarGoals) m.pillarGoals = createEmptyMonth().pillarGoals;
  if (!m.weight) m.weight = createEmptyMonth().weight;
  if (!m.improvement) m.improvement = createEmptyMonth().improvement;
  return m;
}

function getDayObj(data, day) {
  if (!data.days[day]) {
    data.days[day] = { kcal: null, protein: null, water: null, run: null, workout: false, sleep: null, study: null, skill: null, screen: false, checks: {} };
  }
  if (!data.days[day].checks) data.days[day].checks = {};
  return data.days[day];
}

function saveState(toast = false) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  if (toast) showToast('Saved!');
}

function showToast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(window._t);
  window._t = setTimeout(() => el.classList.remove('show'), 1400);
}

function escapeHtml(s) {
  return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function getWeekGroups(daysInMonth) {
  const groups = [];
  for (let w = 0; w < 5; w++) {
    const start = w * 7 + 1;
    if (start > daysInMonth) break;
    groups.push({ weekIndex: w, label: `week ${w + 1}`, start, end: Math.min((w + 1) * 7, daysInMonth) });
  }
  return groups;
}

function getWeekdayLetter(y, m, d) {
  return ['S','M','T','W','T','F','S'][new Date(y, m, d).getDay()];
}

function createDonutSvg(pct, color, size = 70, centerText = null) {
  const r = 27, c = 2 * Math.PI * r;
  const clamped = Math.max(0, Math.min(100, pct));
  const offset = c - (clamped / 100) * c;
  return `<div class="donut-wrap" style="width:${size}px;height:${size}px;"><svg class="donut-svg" viewBox="0 0 68 68"><circle class="donut-bg" cx="34" cy="34" r="${r}"></circle><circle class="donut-fg" cx="34" cy="34" r="${r}" stroke="${color}" stroke-dasharray="${c.toFixed(2)}" stroke-dashoffset="${offset.toFixed(2)}"></circle></svg><div class="donut-text">${centerText !== null ? centerText : pct.toFixed(0) + '%'}</div></div>`;
}

function renderAll() {
  ensureNdaProfile();
  const days = getDaysInMonth(currentYear, currentMonth);
  if (selectedDay > days) selectedDay = days;
  document.getElementById('monthLabel').textContent = new Date(currentYear, currentMonth, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  const data = getMonthData(), weeks = getWeekGroups(days);
  renderLogger(data); renderBarChart(data, days, weeks); renderWeekRings(data, weeks);
  renderMatrix(data, days, weeks); renderSidebar(data, days); renderWeightSection(data); renderImprovementSection(data, days);
  if (typeof renderNdaExtras === 'function') renderNdaExtras(data, days);
}

function renderLogger(data) {
  const dObj = getDayObj(data, selectedDay), t = data.targets;
  const wLetter = new Date(currentYear, currentMonth, selectedDay).toLocaleDateString('en-US', { weekday: 'short' });
  document.getElementById('selectedDayLabel').textContent = `Day ${selectedDay} (${wLetter})`;
  NUMERIC_KEYS.forEach(k => {
    const input = document.querySelector(`[data-log="${k}"]`), tInput = document.querySelector(`[data-target="${k}"]`);
    if (input && document.activeElement !== input) input.value = dObj[k] ?? '';
    if (tInput && document.activeElement !== tInput) tInput.value = t[k];
    const badge = document.getElementById(`badge_${k}`), val = dObj[k], target = t[k], isChecked = !!dObj.checks[k];
    if (val !== null && val !== '' && target > 0) {
      const pct = Math.round((Number(val) / target) * 100);
      badge.textContent = pct >= 100 ? `${pct}% ✓` : `${pct}%`;
      badge.className = 'log-badge' + (pct >= 100 || isChecked ? ' hit' : '');
    } else { badge.textContent = isChecked ? 'Done ✓' : '0%'; badge.className = 'log-badge' + (isChecked ? ' hit' : ''); }
  });
  document.getElementById('workoutGoalDisplay').textContent = `${data.pillarGoals.workout} days`;
  const wkDone = !!dObj.checks.workout, wkBtn = document.getElementById('toggleWorkoutBtn'), wkBadge = document.getElementById('badge_workout');
  wkBtn.classList.toggle('done', wkDone); wkBtn.textContent = wkDone ? '✓ Workout Completed' : 'Mark Workout Done';
  wkBadge.textContent = wkDone ? 'Done ✓' : 'Pending'; wkBadge.className = 'log-badge' + (wkDone ? ' hit' : '');
  const scDone = !!dObj.checks.screen, scBtn = document.getElementById('toggleScreenBtn'), scBadge = document.getElementById('badge_screen');
  scBtn.classList.toggle('done', scDone); scBtn.textContent = scDone ? '✓ Stayed Off Junk Scroll' : 'No Doomscrolling';
  scBadge.textContent = scDone ? 'Done ✓' : 'Pending'; scBadge.className = 'log-badge' + (scDone ? ' hit' : '');
}

function renderBarChart(data, days, weeks) {
  const weekCols = weeks.map(w => `${w.end - w.start + 1}fr`).join(' ');
  let html = `<div class="bar-chart-week-labels" style="grid-template-columns:${weekCols};">${weeks.map(w => `<div>${w.label}</div>`).join('')}</div><div class="bar-chart">`, meta = `<div class="bar-meta">`;
  for (let d = 1; d <= days; d++) {
    const color = WEEK_COLORS[Math.floor((d - 1) / 7) % WEEK_COLORS.length].bg;
    const checks = data.days[d]?.checks || {}, doneCount = PILLARS.filter(p => checks[p.key]).length, pct = Math.round((doneCount / PILLARS.length) * 100);
    html += `<div class="bar-col" data-select-day="${d}" title="Day ${d}: ${doneCount}/${PILLARS.length} (${pct}%)"><div class="bar-fill" style="height:${pct}%; background:${color};"></div></div>`;
    meta += `<div class="bar-meta-item"><div class="bar-meta-pct">${pct}%</div><div>${doneCount}</div></div>`;
  }
  document.getElementById('barChartWrap').innerHTML = html + '</div>' + meta + '</div>';
}

function renderWeekRings(data, weeks) {
  document.getElementById('weekRingsRow').innerHTML = weeks.map(w => {
    const possible = PILLARS.length * (w.end - w.start + 1);
    let done = 0;
    for (let d = w.start; d <= w.end; d++) PILLARS.forEach(p => { if (data.days[d]?.checks?.[p.key]) done++; });
    return `<div class="ring-box"><div class="ring-box-title">${w.label}</div>${createDonutSvg(possible ? (done / possible) * 100 : 0, WEEK_COLORS[w.weekIndex].bg)}</div>`;
  }).join('');
}

function renderMatrix(data, days, weeks) {
  let thead = `<thead><tr><th class="sticky-col" rowspan="2">Core Pillars</th>` + weeks.map(w => `<th class="week-banner" colspan="${w.end - w.start + 1}" style="background:${WEEK_COLORS[w.weekIndex].bg};">${w.label}</th>`).join('') + `</tr><tr>`;
  for (let d = 1; d <= days; d++) thead += `<th class="day-subhead ${d === selectedDay ? 'selected-day' : ''}" data-select-day="${d}" style="background:${WEEK_COLORS[Math.floor((d - 1) / 7)].soft};">${getWeekdayLetter(currentYear, currentMonth, d)}<br>${d}</th>`;
  let tbody = `</tr></thead><tbody>`;
  PILLARS.forEach(p => {
    tbody += `<tr><td class="sticky-col">${p.label}</td>`;
    for (let d = 1; d <= days; d++) {
      const theme = WEEK_COLORS[Math.floor((d - 1) / 7)], checked = !!(data.days[d]?.checks?.[p.key]);
      tbody += `<td style="background:${checked ? theme.soft : 'var(--bg-card)'};"><label class="cb-wrap"><input type="checkbox" class="cb-input ${theme.cb}" data-pillar="${p.key}" data-day="${d}" ${checked ? 'checked' : ''} /></label></td>`;
    }
    tbody += `</tr>`;
  });
  document.getElementById('dailyHabitTable').innerHTML = thead + tbody + `</tbody>`;
}

function getLongestStreak(data, key, days) {
  let maxS = 0, cur = 0;
  for (let d = 1; d <= days; d++) { if (data.days[d]?.checks?.[key]) { cur++; if (cur > maxS) maxS = cur; } else cur = 0; }
  return maxS;
}

function renderSidebar(data, days) {
  let kcalSum = 0, kcalDays = 0, protSum = 0, protDays = 0, runSum = 0, runDays = 0, sleepSum = 0, sleepDays = 0, studySum = 0, skillMins = 0, workoutCount = 0;
  for (let d = 1; d <= days; d++) {
    const day = data.days[d]; if (!day) continue;
    if (day.kcal > 0) { kcalSum += Number(day.kcal); kcalDays++; }
    if (day.protein > 0) { protSum += Number(day.protein); protDays++; }
    if (day.run > 0) { runSum += Number(day.run); runDays++; }
    if (day.sleep > 0) { sleepSum += Number(day.sleep); sleepDays++; }
    if (day.study > 0) studySum += Number(day.study);
    if (day.skill > 0) skillMins += Number(day.skill);
    if (day.checks?.workout) workoutCount++;
  }
  document.getElementById('metricsSummaryGrid').innerHTML = `
    <div class="metric-pill"><div class="metric-pill-label">🔥 Avg Kcal</div><div class="metric-pill-val">${kcalDays ? Math.round(kcalSum / kcalDays) : 0}</div><div class="metric-pill-sub">${kcalDays} days logged</div></div>
    <div class="metric-pill"><div class="metric-pill-label">🥩 Avg Protein</div><div class="metric-pill-val">${protDays ? Math.round(protSum / protDays) : 0} g</div><div class="metric-pill-sub">Goal: ${data.targets.protein} g</div></div>
    <div class="metric-pill"><div class="metric-pill-label">🏃 Total Run</div><div class="metric-pill-val">${runSum.toFixed(1)} km</div><div class="metric-pill-sub">${runDays} run days</div></div>
    <div class="metric-pill"><div class="metric-pill-label">💪 Workouts</div><div class="metric-pill-val">${workoutCount}</div><div class="metric-pill-sub">Goal: ${data.pillarGoals.workout} days</div></div>
    <div class="metric-pill"><div class="metric-pill-label">😴 Avg Sleep</div><div class="metric-pill-val">${sleepDays ? (sleepSum / sleepDays).toFixed(1) : '0.0'} hrs</div><div class="metric-pill-sub">Goal: ${data.targets.sleep} hrs</div></div>
    <div class="metric-pill"><div class="metric-pill-label">📚 Study + Skill</div><div class="metric-pill-val">${(studySum + skillMins / 60).toFixed(1)} hrs</div><div class="metric-pill-sub">${studySum.toFixed(1)}h study · ${(skillMins / 60).toFixed(1)}h skill</div></div>`;
  let totalDone = 0, totalGoals = 0, hitCount = 0;
  let progHtml = `<thead><tr><th style="text-align:left;">pillar</th><th>goal</th><th>%</th><th></th><th>count</th><th>streak</th></tr></thead><tbody>`;
  PILLARS.forEach(p => {
    let count = 0; for (let d = 1; d <= days; d++) if (data.days[d]?.checks?.[p.key]) count++;
    const goal = Math.max(1, Number(data.pillarGoals[p.key]) || p.defaultGoal), pct = Math.min(100, (count / goal) * 100);
    if (pct >= 80) hitCount++; totalDone += count; totalGoals += goal;
    progHtml += `<tr><td style="font-weight:600; white-space:nowrap;">${p.short}</td><td style="text-align:center;"><input class="goal-input" type="number" min="1" max="31" value="${goal}" data-pgoal="${p.key}" /></td><td style="text-align:right;font-weight:600;">${Math.round(pct)}%</td><td><div class="prog-track"><div class="prog-fill" style="width:${pct}%;"></div></div></td><td style="text-align:center;white-space:nowrap;">${count}/${goal}</td><td style="text-align:center;font-weight:700;">${getLongestStreak(data, p.key, days)}</td></tr>`;
  });
  document.getElementById('dailyProgressTable').innerHTML = progHtml + `</tbody>`;
  document.getElementById('overallCompletedText').textContent = `${totalDone} / ${totalGoals} completed`;
  document.getElementById('motivationBanner').textContent = hitCount > 0 ? `Over 80% on ${hitCount} core pillar${hitCount > 1 ? 's' : ''} — keep going! 🚀` : `Stay consistent daily — small wins compound! ✨`;
}

function renderWeightSection(data) {
  const w = data.weight;
  if (document.activeElement?.id !== 'startWeightInput') document.getElementById('startWeightInput').value = w.start ?? '';
  if (document.activeElement?.id !== 'targetWeightInput') document.getElementById('targetWeightInput').value = w.target ?? '';
  if (document.activeElement?.id !== 'weeklyGainGoalInput') document.getElementById('weeklyGainGoalInput').value = w.weeklyGoal ?? 0.5;
  const start = Number(w.start) || 0, target = Number(w.target) || start, wkGoal = Number(w.weeklyGoal) || 0.5;
  let prev = start, latest = start, rowsHtml = '';
  const plotPoints = [{ label: 'Start', val: start }];
  for (let i = 0; i < 5; i++) {
    const val = w.weeks[i], hasVal = val !== null && val !== '' && !isNaN(val);
    let gainCell = `<span class="gain-pill gain-neu">—</span>`, statusCell = `<span style="color:var(--text-light);">Not logged</span>`;
    if (hasVal) {
      const num = Number(val), diff = num - prev; latest = num; prev = num; plotPoints.push({ label: `W${i + 1}`, val: num });
      gainCell = `<span class="gain-pill ${diff > 0 ? 'gain-pos' : (diff < 0 ? 'gain-neg' : 'gain-neu')}">${diff > 0 ? '+' : ''}${diff.toFixed(1)} kg</span>`;
      statusCell = diff >= wkGoal ? `<span style="color:var(--good);font-weight:600;">Goal Hit ✓</span>` : (diff > 0 ? `<span style="color:var(--text-muted);">Gaining</span>` : `<span style="color:var(--warn);">Increase Kcal</span>`);
    }
    rowsHtml += `<tr><td style="font-weight:600;">Week ${i + 1}</td><td><input type="number" step="0.1" class="weight-input-cell" data-week-weight="${i}" value="${hasVal ? val : ''}" placeholder="kg" /></td><td>${gainCell}</td><td>${statusCell}</td></tr>`;
  }
  document.getElementById('weightTableBody').innerHTML = rowsHtml;
  const totalGain = latest - start, pct = target > start ? Math.max(0, Math.min(100, (totalGain / Math.max(0.1, target - start)) * 100)) : 100;
  const badge = document.getElementById('weightSummaryBadge');
  badge.textContent = `${totalGain >= 0 ? '+' : ''}${totalGain.toFixed(1)} kg total`;
  badge.className = 'gain-pill ' + (totalGain > 0 ? 'gain-pos' : (totalGain < 0 ? 'gain-neg' : 'gain-neu'));
  document.getElementById('weightDonutBox').innerHTML = `<div style="text-align:center;">${createDonutSvg(pct, '#c495aa', 82)}<div style="font-size:10.5px; color:var(--text-muted); margin-top:4px;">Goal Progress</div></div>`;
  const vals = plotPoints.map(p => p.val), minV = Math.min(...vals, start) - 0.5, maxV = Math.max(...vals, target) + 0.5, span = Math.max(1, maxV - minV), W = 360, H = 95, padX = 28, padY = 14;
  const coords = plotPoints.map((pt, idx) => ({ x: plotPoints.length === 1 ? W / 2 : padX + (idx / Math.max(1, plotPoints.length - 1)) * (W - padX * 2), y: H - padY - ((pt.val - minV) / span) * (H - padY * 2), ...pt }));
  const poly = coords.map(c => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' '), targetY = H - padY - ((target - minV) / span) * (H - padY * 2);
  document.getElementById('weightChartBox').innerHTML = `<div style="font-size:11px;font-weight:600;color:var(--text-muted);margin-bottom:4px;">Weight Trend (dashed = ${target} kg target)</div><svg viewBox="0 0 ${W} ${H}" style="width:100%;height:95px;overflow:visible;"><line x1="${padX}" y1="${targetY.toFixed(1)}" x2="${W - padX}" y2="${targetY.toFixed(1)}" stroke="#c495aa" stroke-dasharray="4 3" stroke-width="1.3" />${coords.length > 1 ? `<polyline fill="none" stroke="#9b6c82" stroke-width="2.2" points="${poly}" />` : ''}${coords.map(c => `<circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="3.8" fill="#9b6c82" /><text x="${c.x.toFixed(1)}" y="${(c.y - 7).toFixed(1)}" text-anchor="middle" font-size="9.5" font-weight="700" fill="var(--text-main)">${c.val}</text><text x="${c.x.toFixed(1)}" y="${H - 1}" text-anchor="middle" font-size="9" fill="var(--text-muted)">${c.label}</text>`).join('')}</svg>`;
}

function renderImprovementSection(data, days) {
  let best = { label: '—', pct: -1 }, worst = { label: '—', pct: 101 }, activeDays = 0, totalScore = 0;
  PILLARS.forEach(p => {
    let count = 0; for (let d = 1; d <= days; d++) if (data.days[d]?.checks?.[p.key]) count++;
    const pct = (count / Math.max(1, data.pillarGoals[p.key] || p.defaultGoal)) * 100;
    if (pct > best.pct) best = { label: p.short, pct }; if (pct < worst.pct) worst = { label: p.short, pct };
  });
  for (let d = 1; d <= days; d++) { const done = PILLARS.filter(p => data.days[d]?.checks?.[p.key]).length; if (done > 0) { activeDays++; totalScore += (done / PILLARS.length) * 100; } }
  document.getElementById('autoInsightsBox').innerHTML = `<div class="insight-box"><div class="insight-title">Strongest Pillar</div><div class="insight-val">${best.label} (${Math.round(best.pct)}%)</div></div><div class="insight-box warn"><div class="insight-title">Needs Focus</div><div class="insight-val">${worst.label} (${Math.round(worst.pct)}%)</div></div><div class="insight-box"><div class="insight-title">Active Day Score</div><div class="insight-val">${activeDays ? Math.round(totalScore / activeDays) : 0}% avg</div></div>`;
  if (document.activeElement?.id !== 'winsInput') document.getElementById('winsInput').value = data.improvement.wins || '';
  if (document.activeElement?.id !== 'focusInput') document.getElementById('focusInput').value = data.improvement.focus || '';
  document.getElementById('improvementList').innerHTML = (data.improvement.actions || []).map(a => `<div class="action-item ${a.done ? 'done' : ''}"><input type="checkbox" class="cb-input cb-w3" data-action-done="${a.id}" ${a.done ? 'checked' : ''} /><span class="action-text" contenteditable="true" data-action-text="${a.id}">${escapeHtml(a.text)}</span><button class="del-btn" data-action-del="${a.id}" title="Delete">×</button></div>`).join('');
}

document.addEventListener('input', e => {
  const data = getMonthData(), t = e.target;
  if (t.dataset.log) {
    const k = t.dataset.log, dObj = getDayObj(data, selectedDay), val = t.value === '' ? null : parseFloat(t.value), target = Number(data.targets[k]) || 0;
    dObj[k] = val; dObj.checks[k] = val !== null && !isNaN(val) && target > 0 && val >= target;
    saveState(false); renderAll();
  } else if (t.dataset.target) {
    const k = t.dataset.target, tv = parseFloat(t.value); data.targets[k] = !isNaN(tv) && tv > 0 ? tv : 0;
    const dObj = getDayObj(data, selectedDay); if (dObj[k] !== null && data.targets[k] > 0) dObj.checks[k] = dObj[k] >= data.targets[k];
    saveState(false); renderAll();
  } else if (t.id === 'winsInput') { data.improvement.wins = t.value; saveState(false); }
  else if (t.id === 'focusInput') { data.improvement.focus = t.value; saveState(false); }
});

document.addEventListener('change', e => {
  const data = getMonthData(), t = e.target;
  if (t.dataset.pillar && t.dataset.day) {
    const dObj = getDayObj(data, Number(t.dataset.day)); dObj.checks[t.dataset.pillar] = t.checked;
    if (t.dataset.pillar === 'workout') dObj.workout = t.checked;
    if (t.dataset.pillar === 'screen') dObj.screen = t.checked;
    saveState(false); renderAll();
  } else if (t.dataset.pgoal) { data.pillarGoals[t.dataset.pgoal] = Math.max(1, Math.min(31, parseInt(t.value, 10) || 28)); saveState(true); renderAll(); }
  else if (t.dataset.weekWeight !== undefined) { data.weight.weeks[Number(t.dataset.weekWeight)] = t.value === '' ? null : parseFloat(t.value); saveState(true); renderAll(); }
  else if (t.id === 'startWeightInput') { data.weight.start = parseFloat(t.value) || 0; saveState(true); renderAll(); }
  else if (t.id === 'targetWeightInput') { data.weight.target = parseFloat(t.value) || 0; saveState(true); renderAll(); }
  else if (t.id === 'weeklyGainGoalInput') { data.weight.weeklyGoal = parseFloat(t.value) || 0.5; saveState(true); renderWeightSection(data); }
  else if (t.dataset.actionDone) { const item = data.improvement.actions.find(a => a.id === t.dataset.actionDone); if (item) item.done = t.checked; saveState(false); renderAll(); }
});

document.addEventListener('keydown', e => { if (e.target.dataset.actionText && e.key === 'Enter') { e.preventDefault(); e.target.blur(); } });
document.addEventListener('focusout', e => {
  if (e.target.dataset.actionText) { const item = getMonthData().improvement.actions.find(a => a.id === e.target.dataset.actionText); if (item) { item.text = e.target.textContent.trim() || 'Action step'; saveState(true); } }
});
document.addEventListener('click', e => {
  const data = getMonthData(), t = e.target.closest('[data-select-day], [data-action-del], #toggleWorkoutBtn, #toggleScreenBtn');
  if (!t) return;
  if (t.dataset.selectDay) { selectedDay = Number(t.dataset.selectDay); renderAll(); }
  else if (t.id === 'toggleWorkoutBtn') { const dObj = getDayObj(data, selectedDay); dObj.workout = !dObj.checks.workout; dObj.checks.workout = dObj.workout; saveState(false); renderAll(); }
  else if (t.id === 'toggleScreenBtn') { const dObj = getDayObj(data, selectedDay); dObj.screen = !dObj.checks.screen; dObj.checks.screen = dObj.screen; saveState(false); renderAll(); }
  else if (t.dataset.actionDel) { data.improvement.actions = data.improvement.actions.filter(a => a.id !== t.dataset.actionDel); saveState(true); renderAll(); }
});

document.getElementById('addImprovementBtn').addEventListener('click', () => {
  const inp = document.getElementById('newImprovementInput'), txt = inp.value.trim();
  if (!txt) return; getMonthData().improvement.actions.push({ id: 'a_' + Date.now(), text: txt, done: false }); inp.value = ''; saveState(true); renderAll();
});
document.getElementById('newImprovementInput').addEventListener('keydown', e => { if (e.key === 'Enter') document.getElementById('addImprovementBtn').click(); });
document.getElementById('prevDayBtn').addEventListener('click', () => { if (selectedDay > 1) { selectedDay--; renderAll(); } });
document.getElementById('nextDayBtn').addEventListener('click', () => { if (selectedDay < getDaysInMonth(currentYear, currentMonth)) { selectedDay++; renderAll(); } });
document.getElementById('prevMonthBtn').addEventListener('click', () => { currentMonth--; if (currentMonth < 0) { currentMonth = 11; currentYear--; } selectedDay = 1; renderAll(); });
document.getElementById('nextMonthBtn').addEventListener('click', () => { currentMonth++; if (currentMonth > 11) { currentMonth = 0; currentYear++; } selectedDay = 1; renderAll(); });
document.getElementById('exportBtn').addEventListener('click', () => {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' }));
  a.download = `discipline-tracker-${monthKey()}.json`; a.click();
});
document.getElementById('importBtn').addEventListener('click', () => document.getElementById('importFile').click());
document.getElementById('importFile').addEventListener('change', e => {
  const file = e.target.files[0]; if (!file) return; const r = new FileReader();
  r.onload = ev => { try { const parsed = JSON.parse(ev.target.result); if (parsed?.months) { state = parsed; ensureNdaProfile(); saveState(true); renderAll(); } else alert('Invalid backup file.'); } catch { alert('Could not read file.'); } e.target.value = ''; };
  r.readAsText(file);
});
document.getElementById('clearMonthBtn').addEventListener('click', () => {
  if (confirm('Clear all logs for this month?')) { const cur = getMonthData(); state.months[monthKey()] = createEmptyMonth(cur.targets, cur.weight); saveState(true); renderAll(); }
});

function applyTheme(theme) {
  const isDark = theme === 'dark';
  document.body.classList.toggle('dark', isDark);
  document.getElementById('darkModeBtn').textContent = isDark ? '☀️ Light' : '🌙 Dark';
}
applyTheme(localStorage.getItem(THEME_KEY) || 'light');
document.getElementById('darkModeBtn').addEventListener('click', () => {
  const next = document.body.classList.contains('dark') ? 'light' : 'dark';
  localStorage.setItem(THEME_KEY, next); applyTheme(next);
});

renderAll();
