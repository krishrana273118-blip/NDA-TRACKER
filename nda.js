const NDA_SPLIT = {
  1: { day: "Monday", lift: "Legs + Shoulders + Abs", runWalk: "2 km walk", liftDefaultMin: 65, liftMet: 5.5, notes: "Heavy leg session at the start of the week; 5 full days of leg rest before Saturday's run." },
  2: { day: "Tuesday", lift: "Chest + Biceps", runWalk: "2 km walk", liftDefaultMin: 60, liftMet: 5.5, notes: "Upper body push/pull combo; legs recovering." },
  3: { day: "Wednesday", lift: "Back + Triceps + Abs", runWalk: "2 km walk", liftDefaultMin: 60, liftMet: 5.5, notes: "Hits back and triceps while completely fresh." },
  4: { day: "Thursday", lift: "Full Gym Rest", runWalk: "2 km walk", liftDefaultMin: 0, liftMet: 0, notes: "Mid-week recovery break to help your body grow and gain weight." },
  5: { day: "Friday", lift: "Chest + Biceps + Shoulders", runWalk: "2 km walk", liftDefaultMin: 60, liftMet: 5.5, notes: "Second hit for chest, biceps, and shoulders (72 hrs rest since Monday/Tuesday)." },
  6: { day: "Saturday", lift: "Back + Triceps + Abs", runWalk: "Run 1 (Fast 1.6 km pace)", liftDefaultMin: 60, liftMet: 5.5, notes: "Second hit for back and triceps; legs have had 5 days of rest for a strong speed run." },
  0: { day: "Sunday", lift: "Full Gym Rest", runWalk: "Run 2 (Slow distance run)", liftDefaultMin: 0, liftMet: 0, notes: "No lifting; keep this longer run at an easy, conversational pace before Monday's legs." }
};

const NDA_RANKS = [
  { minXp: 0, icon: "🪖", title: "Cadet Aspirant", sub: "Reporting at NDA Gate", perk: "Daily Discipline Matrix Unlocked" },
  { minXp: 500, icon: "⭐", title: "1st Term Cadet (Charlie)", sub: "Basic Drill & Fuel", perk: "Progressive 1km→5km Run Engine" },
  { minXp: 1250, icon: "🌟", title: "2nd Term Cadet (Bravo)", sub: "Endurance Builder", perk: "TDEE & Tissue Gain Mastery" },
  { minXp: 2500, icon: "🦅", title: "4th Term Cadet (Alpha)", sub: "Cross-Country Tested", perk: "Zero-Excuse Lifter Status" },
  { minXp: 4000, icon: "🎖️", title: "Cadet Sergeant", sub: "Squad Leader", perk: "Officer-Like Discipline Honour" },
  { minXp: 6000, icon: "🛡️", title: "Squadron Cadet Captain", sub: "SCC Standard", perk: "Elite Khadakwasla Standard" },
  { minXp: 8500, icon: "⚔️", title: "Academy Cadet Captain", sub: "ACC Command", perk: "Pre-Commission Benchmark" },
  { minXp: 12000, icon: "🏆", title: "Sword of Honour", sub: "All-Round Best Cadet", perk: "NDA Hall of Fame Distinction" }
];

let coachHistory = [];

function renderNdaExtras(data, days) {
  renderRanksAndPerks(data, days);
  renderRunningAndSplitSection(data, days);
  renderBodyCompSection(data);
}

function formatSec(sec) {
  if (!sec || isNaN(sec)) return '—';
  return `${Math.floor(sec / 60)}:${String(Math.round(sec % 60)).padStart(2, '0')}`;
}

function parseTimeToSec(str) {
  if (!str) return null;
  const clean = String(str).trim();
  if (clean.includes(':')) {
    const p = clean.split(':').map(Number);
    if (p.length === 2 && !isNaN(p[0]) && !isNaN(p[1]) && p[1] < 60) return p[0] * 60 + p[1];
    return null;
  }
  const n = parseFloat(clean);
  return !isNaN(n) && n > 0 ? Math.round(n * 60) : null;
}

function computeNdaStats(data, days) {
  const prof = ensureNdaProfile();
  let totalXp = (Number(prof.running.sessionsCompleted) || 0) * 60;
  Object.values(state.months).forEach(m => {
    if (!m?.days) return;
    Object.values(m.days).forEach(day => {
      const done = PILLARS.filter(p => day?.checks?.[p.key]).length;
      totalXp += done * 15 + (done >= 7 ? 35 : 0) + (done === PILLARS.length ? 30 : 0);
    });
    if (m.improvement?.actions) totalXp += m.improvement.actions.filter(a => a.done).length * 25;
    if (m.weight?.weeks) {
      const logged = m.weight.weeks.filter(v => v !== null && v !== '' && !isNaN(v));
      if (logged.length) {
        const g = Number(logged[logged.length - 1]) - Number(m.weight.start || 0);
        if (g > 0) totalXp += Math.floor(g / 0.5) * 50;
      }
    }
  });
  let fuelDays = 0, studyHrs = 0, screenDays = 0, workoutDays = 0, maxStreak = 0;
  PILLARS.forEach(p => { maxStreak = Math.max(maxStreak, getLongestStreak(data, p.key, days)); });
  for (let d = 1; d <= days; d++) {
    const day = data.days[d]; if (!day) continue;
    if (day.checks?.kcal && day.checks?.protein) fuelDays++;
    if (day.study > 0) studyHrs += Number(day.study);
    if (day.skill > 0) studyHrs += Number(day.skill) / 60;
    if (day.checks?.screen) screenDays++;
    if (day.checks?.workout) workoutDays++;
  }
  const wLogged = (data.weight.weeks || []).filter(v => v !== null && v !== '' && !isNaN(v));
  const monthWeightGain = wLogged.length ? (Number(wLogged[wLogged.length - 1]) - Number(data.weight.start || 0)) : 0;
  let rankIdx = 0;
  for (let i = 0; i < NDA_RANKS.length; i++) if (totalXp >= NDA_RANKS[i].minXp) rankIdx = i;
  const curRank = NDA_RANKS[rankIdx], nextRank = NDA_RANKS[rankIdx + 1] || null;
  const xpPct = nextRank ? Math.min(100, Math.max(0, ((totalXp - curRank.minXp) / (nextRank.minXp - curRank.minXp)) * 100)) : 100;
  const perks = [
    { icon: '🔥', title: 'Khadakwasla Fuel', desc: 'Kcal + Protein 10+ days', unlocked: fuelDays >= 10, prog: `${fuelDays}/10d` },
    { icon: '⚡', title: '5-Day Iron Streak', desc: '5+ day streak on any pillar', unlocked: maxStreak >= 5, prog: `${maxStreak}/5d` },
    { icon: '🏃', title: '5K Endurance Club', desc: '15 runs (reach 5 km)', unlocked: (prof.running.sessionsCompleted || 0) >= 15, prog: `${prof.running.sessionsCompleted || 0}/15` },
    { icon: '⏱️', title: 'Sub-7 Min 1.6K', desc: '1.6 km under 7:00 mins', unlocked: !!(prof.running.best1600Sec && prof.running.best1600Sec <= 420), prog: formatSec(prof.running.best1600Sec) },
    { icon: '📚', title: 'UPSC Scholar', desc: '40+ Study & Skill hrs', unlocked: studyHrs >= 40, prog: `${studyHrs.toFixed(1)}/40h` },
    { icon: '📵', title: 'Monk Discipline', desc: '14+ Screen Limit days', unlocked: screenDays >= 14, prog: `${screenDays}/14d` },
    { icon: '💪', title: 'Zero Excuse Lifter', desc: '18+ workouts logged', unlocked: workoutDays >= 18, prog: `${workoutDays}/18d` },
    { icon: '⚖️', title: 'Clean Bulk Medal', desc: 'Gain +0.5 kg+ this month', unlocked: monthWeightGain >= 0.5, prog: `${monthWeightGain >= 0 ? '+' : ''}${monthWeightGain.toFixed(1)}kg` }
  ];
  return { totalXp, curRank, nextRank, xpPct, perks, monthWeightGain };
}

function renderRanksAndPerks(data, days) {
  const st = computeNdaStats(data, days), topPill = document.getElementById('topRankPill');
  if (topPill) topPill.textContent = `${st.curRank.icon} ${st.curRank.title} (${st.totalXp} XP)`;
  const nextText = st.nextRank ? `${st.nextRank.minXp - st.totalXp} XP to ${st.nextRank.title}` : 'Max Rank Achieved!';
  document.getElementById('ranksAndPerksBody').innerHTML = `
    <div class="rank-hero">
      <div class="rank-badge-wrap"><div class="rank-insignia">${st.curRank.icon}</div><div><div style="font-size:15px;font-weight:700;">${st.curRank.title}</div><div style="font-size:11.5px;color:var(--text-muted);">${st.curRank.sub} · <strong>Perk:</strong> ${st.curRank.perk}</div></div></div>
      <div class="xp-wrap"><div class="xp-top"><span>${st.totalXp} XP</span><span style="color:var(--text-muted);">${nextText}</span></div><div class="xp-track"><div class="xp-fill" style="width:${st.xpPct}%;"></div></div></div>
    </div>
    <div class="perks-grid">${st.perks.map(pk => `<div class="perk-card ${pk.unlocked ? 'unlocked' : ''}"><div style="font-size:17px;">${pk.icon}</div><div><div style="font-size:11.5px;font-weight:700;">${pk.title} ${pk.unlocked ? '✓' : ''}</div><div style="font-size:10.5px;color:var(--text-muted);">${pk.desc} · <strong>${pk.prog}</strong></div></div></div>`).join('')}</div>`;
}

function describeRunSession(sessionNum) {
  if (sessionNum <= 15) {
    const dist = Math.min(5.0, +(1.0 + (sessionNum - 1) * 0.3).toFixed(1));
    return { phase: 1, sessionNum, distKm: dist, type: sessionNum === 15 ? '5 km Milestone' : 'Build-Up (+300m)', slotLabel: sessionNum % 2 === 1 ? 'Run 1 (Sat)' : 'Run 2 (Sun)' };
  }
  const p2Index = sessionNum - 16, p2Week = Math.floor(p2Index / 2) + 1;
  if (p2Index % 2 === 0) return { phase: 2, sessionNum, distKm: 1.6, type: '1.6 km Max Speed', slotLabel: `Wk ${p2Week} Sat (Speed)` };
  const dist = +(5.0 + p2Week * 0.4).toFixed(1);
  return { phase: 2, sessionNum, distKm: dist, type: `Long Slow (${dist} km)`, slotLabel: `Wk ${p2Week} Sun (+400m/wk)` };
}

function renderRunningAndSplitSection(data, days) {
  const runState = ensureNdaProfile().running, completed = Math.max(0, Number(runState.sessionsCompleted) || 0);
  const nextSession = describeRunSession(completed + 1), isPhase2 = completed >= 15;
  const phaseBadge = document.getElementById('runPhaseBadge');
  phaseBadge.textContent = isPhase2 ? 'Phase 2: 1.6km Max + 5km(+400m/wk)' : `Phase 1: Build-Up (${completed}/15 to 5 km)`;
  phaseBadge.className = 'gain-pill ' + (isPhase2 ? 'gain-pos' : 'gain-neu');

  const currentBuildKm = isPhase2 ? 5.0 : (completed === 0 ? 1.0 : describeRunSession(completed).distKm);
  let speedPct = 0, speedCenter = '—';
  if (runState.best1600Sec) { speedPct = Math.max(15, Math.min(100, Math.round(100 - ((runState.best1600Sec - 330) / 210) * 55))); speedCenter = formatSec(runState.best1600Sec); }

  let plannedRuns = 0, plannedLifts = 0, actualRuns = 0, actualLifts = 0, totalRunKm = 0;
  for (let d = 1; d <= days; d++) {
    const dow = new Date(currentYear, currentMonth, d).getDay(), dayObj = data.days[d];
    if (dow === 0 || dow === 6) plannedRuns++; if (dow !== 0 && dow !== 4) plannedLifts++;
    if (dayObj?.checks?.run || dayObj?.run > 0) actualRuns++; if (dayObj?.run > 0) totalRunKm += Number(dayObj.run);
    if (dayObj?.checks?.workout) actualLifts++;
  }
  document.getElementById('runningDonutsRow').innerHTML = `
    <div class="ring-box"><div class="ring-box-title">5 km Milestone</div>${createDonutSvg(Math.min(100, (currentBuildKm / 5.0) * 100), '#92ada9')}<div class="ring-box-sub">${currentBuildKm.toFixed(1)} / 5.0 km</div></div>
    <div class="ring-box"><div class="ring-box-title">1.6 km Speed</div>${createDonutSvg(speedPct, '#c495aa', 70, speedCenter)}<div class="ring-box-sub">${runState.best1600Sec ? (runState.best1600Sec <= 420 ? 'NDA Pass ✓' : 'Goal < 7:00') : 'Log time'}</div></div>
    <div class="ring-box"><div class="ring-box-title">Monthly Runs</div>${createDonutSvg(Math.min(100, (actualRuns / Math.max(1, plannedRuns)) * 100), '#93a3c7')}<div class="ring-box-sub">${actualRuns}/${plannedRuns} (${totalRunKm.toFixed(1)}km)</div></div>
    <div class="ring-box"><div class="ring-box-title">Gym Split</div>${createDonutSvg(Math.min(100, (actualLifts / Math.max(1, plannedLifts)) * 100), '#c4b291')}<div class="ring-box-sub">${actualLifts}/${plannedLifts} lifts</div></div>`;

  const selectedDow = new Date(currentYear, currentMonth, selectedDay).getDay(), todaySplit = NDA_SPLIT[selectedDow];
  document.getElementById('runStatusBanner').innerHTML = `
    <div><div style="font-weight:700;font-size:12.5px;">Next Run (#${nextSession.sessionNum}): ${nextSession.distKm} km — ${nextSession.type}</div><div style="font-size:11px;color:var(--text-muted);margin-top:2px;">Selected Day (${todaySplit.day}): <strong>${todaySplit.lift}</strong> · ${todaySplit.runWalk}</div></div>
    <div style="text-align:right;font-size:11px;"><div>Best 1.6k: <strong>${formatSec(runState.best1600Sec)}</strong></div><div style="color:var(--text-muted);">Latest: ${formatSec(runState.latest1600Sec)}</div></div>`;

  const sessInp = document.getElementById('runSessionsInput'), logKmInp = document.getElementById('runLogKmInput');
  if (document.activeElement !== sessInp) sessInp.value = completed;
  if (document.activeElement !== logKmInp && logKmInp.value === '') logKmInp.value = nextSession.distKm;

  let queueHtml = '';
  for (let i = 1; i <= 6; i++) { const info = describeRunSession(completed + i); queueHtml += `<div class="run-chip ${i === 1 ? 'next' : ''}">#${info.sessionNum} · ${info.slotLabel}: <strong>${info.distKm} km</strong></div>`; }
  document.getElementById('upcomingRunsQueue').innerHTML = queueHtml;

  let splitHtml = `<thead><tr><th>Day</th><th>Lifting Focus</th><th>Running &amp; Walking</th><th>Recovery &amp; Notes</th></tr></thead><tbody>`;
  [1, 2, 3, 4, 5, 6, 0].forEach(dow => {
    const row = NDA_SPLIT[dow]; let runCell = row.runWalk;
    if (dow === 6 && !isPhase2) runCell = `Run 1: <strong>${nextSession.slotLabel.includes('Sat') ? nextSession.distKm : describeRunSession(completed + 2).distKm} km</strong> <span style="color:var(--text-muted);">(→ later Fast 1.6 km)</span>`;
    if (dow === 0) runCell = !isPhase2 ? `Run 2: <strong>${nextSession.slotLabel.includes('Sun') ? nextSession.distKm : describeRunSession(completed + 2).distKm} km</strong> <span style="color:var(--text-muted);">(→ later 5 km + 400m/wk)</span>` : `Run 2 (Slow distance: <strong>${+(5.0 + (Math.floor((completed - 15) / 2) + 1) * 0.4).toFixed(1)} km</strong>)`;
    splitHtml += `<tr class="${dow === selectedDow ? 'active-day-row' : ''}"><td><span class="split-day-pill">${row.day}</span></td><td><strong>${row.lift}</strong></td><td>${runCell}</td><td style="color:var(--text-muted);">${row.notes}</td></tr>`;
  });
  document.getElementById('ndaSplitTable').innerHTML = splitHtml + '</tbody>';
}

function getLatestTrackerWeight(data) {
  for (let i = 4; i >= 0; i--) { const v = data.weight?.weeks?.[i]; if (v !== null && v !== '' && !isNaN(v)) return Number(v); }
  return Number(data.weight?.start) || 56.5;
}

function calculateBodyCompAndTdee(data) {
  const prof = ensureNdaProfile(), bc = prof.bodyComp, dObj = getDayObj(data, selectedDay);
  const dow = new Date(currentYear, currentMonth, selectedDay).getDay(), splitInfo = NDA_SPLIT[dow];
  const weight = Math.max(35, Number(bc.weight) || getLatestTrackerWeight(data)), height = Math.max(130, Number(bc.height) || 173), age = Math.max(14, Number(bc.age) || 18);
  const sex = bc.sex === 'female' ? 'female' : 'male', bf = bc.bf !== '' && bc.bf !== null && !isNaN(bc.bf) ? Math.max(4, Math.min(45, Number(bc.bf))) : null;

  let sleepHrs = Number(bc.sleepHrs) || 0, studyHrs = Number(bc.studyHrs) || 0, runKm = Number(bc.runKm) || 0, liftMins = Number(bc.liftMins) || 0, liftMet = Number(bc.liftMet) || 0, walkKm = Number(bc.walkKm) || 0, kcal = Number(bc.kcal) || 0, protein = Number(bc.protein) || 0;
  const runEffort = dow === 6 ? 'fast' : (bc.runEffort || 'slow');
  if (bc.syncSelectedDay) {
    sleepHrs = dObj.sleep !== null && dObj.sleep !== '' ? Number(dObj.sleep) : (Number(bc.sleepHrs) || 8.0);
    studyHrs = dObj.study !== null && dObj.study !== '' ? Number(dObj.study) : (Number(bc.studyHrs) || 4.0);
    runKm = dObj.run !== null && dObj.run !== '' ? Number(dObj.run) : 0;
    if (dObj.checks?.workout) { liftMins = splitInfo.liftDefaultMin || 55; liftMet = splitInfo.liftMet || 5.0; } else { liftMins = 0; liftMet = 0; }
    walkKm = (dow >= 1 && dow <= 5) ? 2.0 : 0;
    kcal = dObj.kcal > 0 ? Number(dObj.kcal) : (Number(data.targets.kcal) || 2600);
    protein = dObj.protein > 0 ? Number(dObj.protein) : (Number(data.targets.protein) || 110);
  }
  const standHrs = Math.max(0, Number(bc.standHrs) || 0), steps = Math.max(0, Number(bc.steps) || 0), ptMins = Math.max(0, Number(bc.ptMins) || 0);
  const bmr = bf !== null ? (370 + 21.6 * (weight * (1 - bf / 100))) : (10 * weight + 6.25 * height - 5 * age + (sex === 'male' ? 5 : -161));
  const formulaUsed = bf !== null ? `Katch-McArdle (${bf}% BF)` : 'Mifflin-St Jeor + Factorial MET';
  const bmrHr = bmr / 24, runHrs = runKm > 0 ? runKm / (runEffort === 'fast' ? 12.5 : 9.0) : 0, walkHrs = walkKm > 0 ? walkKm / 5.0 : 0, liftHrs = liftMins / 60, ptHrs = ptMins / 60;
  const trackedHrs = sleepHrs + studyHrs + standHrs + runHrs + walkHrs + liftHrs + ptHrs, remLeisureHrs = Math.max(0, 24 - trackedHrs);

  const totalNeat = Math.max(0, (sleepHrs * bmrHr * -0.05) + (studyHrs * bmrHr * 0.35) + (standHrs * bmrHr * 1.05) + (remLeisureHrs * bmrHr * 0.25) + ((steps / 1000) * 0.38 * weight));
  const totalEat = (liftMet > 1 ? (liftMet - 1) * weight * liftHrs : 0) + ((runEffort === 'fast' ? 1.02 : 0.94) * weight * runKm) + (0.55 * weight * walkKm) + (5.5 * weight * ptHrs);
  const tef = (protein * 4 * 0.25) + (Math.max(0, kcal - protein * 4) * 0.075);
  const todayTdee = Math.round(bmr + totalNeat + totalEat + tef);

  const compSess = Number(prof.running.sessionsCompleted) || 0;
  const satKm = compSess >= 15 ? 1.6 : describeRunSession(compSess + 1).distKm;
  const sunKm = compSess >= 15 ? +(5.0 + (Math.floor((compSess - 15) / 2) + 1) * 0.4).toFixed(1) : Math.min(5.0, +(satKm + 0.3).toFixed(1));
  const avgSplitEat = ((5 * ((liftMet > 1 ? liftMet : 5.5) - 1) * weight) + (5 * 0.55 * weight * 2.0) + (1.02 * weight * satKm) + (0.94 * weight * sunKm)) / 7;
  const weeklyAvgTdee = Math.round(bmr + totalNeat + avgSplitEat + (5.5 * weight * ptHrs) + tef);

  const surplus = kcal - todayTdee, proteinPerKg = protein / weight;
  const baseMo = { beginner: 0.95, intermediate: 0.50, advanced: 0.22 }[bc.exp] || 0.95;
  const proteinF = proteinPerKg >= 1.6 ? 1.0 : (proteinPerKg >= 1.2 ? 0.65 + ((proteinPerKg - 1.2) / 0.4) * 0.35 : Math.max(0.25, (proteinPerKg / 1.2) * 0.65));
  const sleepF = sleepHrs >= 7.5 ? 1.0 : (sleepHrs >= 6.5 ? 0.84 : 0.62), stimF = bc.syncSelectedDay ? (liftMins > 0 || splitInfo.liftDefaultMin > 0 ? 1.0 : 0.85) : (liftMins >= 25 ? 1.0 : 0.10);
  const maxWkMuscle = (baseMo / 4.33) * (sex === 'female' ? 0.58 : 1.0) * (age <= 22 ? 1.05 : (age <= 30 ? 1.0 : 0.85)) * proteinF * sleepF * stimF;

  let weeklyMuscleKg = 0, weeklyFatKg = 0;
  if (surplus > 0) {
    const effWk = surplus * 7 * 0.90, pRatio = Math.min(0.74, 0.35 + 0.25 * proteinF + 0.14 * sleepF) * (stimF >= 0.8 ? 1 : 0.15);
    weeklyMuscleKg = Math.min(maxWkMuscle, (effWk * pRatio) / 2800);
    if (bc.exp === 'beginner' && proteinPerKg >= 1.5 && stimF >= 0.8 && weeklyMuscleKg < maxWkMuscle * 0.35) weeklyMuscleKg = Math.min(maxWkMuscle, weeklyMuscleKg + 0.03);
    weeklyFatKg = (effWk - weeklyMuscleKg * 2800) / 7700;
  } else if (surplus === 0 && proteinPerKg >= 1.5 && stimF >= 0.8 && bc.exp !== 'advanced') {
    weeklyMuscleKg = maxWkMuscle * 0.28; weeklyFatKg = -(weeklyMuscleKg * 2800) / 7700;
  } else if (surplus < 0) {
    const wkDef = surplus * 7;
    if (proteinPerKg >= 1.6 && stimF >= 0.8) { weeklyMuscleKg = bc.exp === 'beginner' && surplus > -350 ? maxWkMuscle * 0.15 : 0; weeklyFatKg = (wkDef - weeklyMuscleKg * 2800) / 7700; }
    else { weeklyMuscleKg = (wkDef * 0.25) / 2800; weeklyFatKg = (wkDef * 0.75) / 7700; }
  }

  const baseGly = weight * (sex === 'male' ? 0.42 : 0.36) * 15 + 90, hydF = dObj.water >= 2.5 ? 1.0 : 0.75;
  const shiftPct = surplus > 50 ? Math.min(0.20, (surplus / 500) * 0.18) * hydF : (surplus < -150 ? Math.max(-0.25, (surplus / 600) * 0.22) : 0);
  const acuteGlycogenScaleKg = (baseGly * shiftPct * 4) / 1000, weeklyGlycogenScaleKg = (Math.max(0, weeklyMuscleKg) * 16 * 4) / 1000 + (surplus > 150 ? 0.03 : 0);

  return { weight, bmi: weight / Math.pow(height / 100, 2), formulaUsed, sleepHrs, studyHrs, liftMins, liftMet, walkKm, runKm, runEffort, kcal, protein, proteinPerKg, trackedHrs, remLeisureHrs, bmr, totalNeat, totalEat, tef, todayTdee, weeklyAvgTdee, surplus, weeklyMuscleKg, weeklyFatKg, acuteGlycogenScaleKg, weeklyGlycogenScaleKg, totalWeeklyScaleKg: weeklyMuscleKg + weeklyFatKg + weeklyGlycogenScaleKg, leanBulkTarget: todayTdee + 280, standardBulkTarget: todayTdee + 450, proteinF, sleepF };
}

function renderBodyCompSection(data) {
  const bc = ensureNdaProfile().bodyComp, res = calculateBodyCompAndTdee(data);
  document.getElementById('bmrFormulaBadge').textContent = res.formulaUsed;
  const setVal = (id, v) => { const el = document.getElementById(id); if (el && document.activeElement !== el) el.value = v; };
  document.getElementById('compSyncDayCheck').checked = !!bc.syncSelectedDay;
  setVal('bcSex', bc.sex); setVal('bcAge', bc.age); setVal('bcHeight', bc.height); setVal('bcWeight', bc.weight); setVal('bcBf', bc.bf); setVal('bcExp', bc.exp);
  setVal('actSleep', res.sleepHrs); setVal('actStudy', res.studyHrs); setVal('actStand', bc.standHrs); setVal('actSteps', bc.steps);
  setVal('actLiftMins', res.liftMins); setVal('actLiftIntensity', String(res.liftMet)); setVal('actWalkKm', res.walkKm);
  setVal('actRunKm', res.runKm); setVal('actRunEffort', res.runEffort); setVal('actPtMins', bc.ptMins); setVal('actKcal', res.kcal); setVal('actProtein', res.protein);

  const totPos = Math.max(0.01, Math.max(0, res.weeklyMuscleKg) + Math.max(0, res.weeklyFatKg) + Math.max(0, res.weeklyGlycogenScaleKg));
  const musclePct = res.surplus > 0 ? (Math.max(0, res.weeklyMuscleKg) / totPos) * 100 : 100;
  const sign = n => `${n >= 0 ? '+' : ''}${n.toFixed(2)}`, sCls = res.surplus > 100 ? 'gain-pos' : (res.surplus < -100 ? 'gain-neg' : 'gain-neu');

  document.getElementById('bodyCompOutputs').innerHTML = `
    <div class="comp-results-grid" style="margin-bottom:10px;">
      <div class="comp-stat-card tdee"><div style="font-size:10.5px;color:var(--text-muted);font-weight:600;text-transform:uppercase;">Today Maintenance</div><div style="font-size:15px;font-weight:700;">${res.todayTdee} kcal</div><div style="font-size:10.5px;color:var(--text-muted);">7-Day Avg: <strong>${res.weeklyAvgTdee}</strong> · BMI ${res.bmi.toFixed(1)}</div></div>
      <div class="comp-stat-card muscle"><div style="font-size:10.5px;color:var(--text-muted);font-weight:600;text-transform:uppercase;">Expected Muscle</div><div style="font-size:15px;font-weight:700;">${sign(res.weeklyMuscleKg)} kg/wk</div><div style="font-size:10.5px;color:var(--text-muted);">${sign(res.weeklyMuscleKg * 4.33)} kg/mo · ${res.proteinPerKg.toFixed(1)}g/kg</div></div>
      <div class="comp-stat-card fat"><div style="font-size:10.5px;color:var(--text-muted);font-weight:600;text-transform:uppercase;">Expected Fat</div><div style="font-size:15px;font-weight:700;">${sign(res.weeklyFatKg)} kg/wk</div><div style="font-size:10.5px;color:var(--text-muted);">Surplus: <span class="gain-pill ${sCls}">${res.surplus >= 0 ? '+' : ''}${Math.round(res.surplus)}</span></div></div>
      <div class="comp-stat-card glycogen"><div style="font-size:10.5px;color:var(--text-muted);font-weight:600;text-transform:uppercase;">Glycogen + Water</div><div style="font-size:15px;font-weight:700;">${sign(res.acuteGlycogenScaleKg)} kg pool</div><div style="font-size:10.5px;color:var(--text-muted);">${sign(res.weeklyGlycogenScaleKg)} kg/wk (1g=3g H₂O)</div></div>
    </div>
    <div style="display:grid;grid-template-columns:1fr auto;gap:12px;align-items:center;background:var(--bg-subtle);border:1px solid var(--border-soft);border-radius:6px;padding:10px 12px;">
      <div>
        <div style="font-size:11px;font-weight:700;margin-bottom:5px;">24-Hr Maintenance (${res.trackedHrs.toFixed(1)}h tracked + ${res.remLeisureHrs.toFixed(1)}h rest = 24h)</div>
        <div class="tdee-bar"><div style="width:${((res.bmr / res.todayTdee) * 100).toFixed(1)}%;background:#93a3c7;"></div><div style="width:${((res.totalNeat / res.todayTdee) * 100).toFixed(1)}%;background:#92ada9;"></div><div style="width:${((res.totalEat / res.todayTdee) * 100).toFixed(1)}%;background:#c495aa;"></div><div style="width:${((res.tef / res.todayTdee) * 100).toFixed(1)}%;background:#c4b291;"></div></div>
        <div class="tdee-legend"><span><i class="legend-dot" style="background:#93a3c7;"></i>BMR: ${Math.round(res.bmr)}</span><span><i class="legend-dot" style="background:#92ada9;"></i>NEAT: ${Math.round(res.totalNeat)}</span><span><i class="legend-dot" style="background:#c495aa;"></i>Exercise: ${Math.round(res.totalEat)}</span><span><i class="legend-dot" style="background:#c4b291;"></i>TEF: ${Math.round(res.tef)}</span></div>
        <div style="font-size:11px;color:var(--text-muted);margin-top:6px;"><strong>Bulk Targets:</strong> Lean <strong>${res.leanBulkTarget} kcal</strong> · Faster <strong>${res.standardBulkTarget} kcal</strong> · Scale: <strong>${sign(res.totalWeeklyScaleKg)} kg/wk</strong>${res.sleepF < 1 ? ' · <span style="color:var(--warn);">⚠ Sleep &lt;7.5h hurts gains</span>' : ''}${res.proteinF < 0.9 ? ' · <span style="color:var(--warn);">⚠ Aim ' + Math.round(res.weight * 1.7) + 'g+ protein</span>' : ''}</div>
      </div>
      <div style="text-align:center;">${createDonutSvg(musclePct, '#3b7a57', 74)}<div style="font-size:10px;color:var(--text-muted);margin-top:3px;">${res.surplus > 0 ? 'Muscle Share' : 'Lean Hold'}</div></div>
    </div>`;
}

function updateCoachStatusPill() {
  const hasKey = !!(localStorage.getItem(GEMINI_KEY_STORAGE) || '').trim(), pill = document.getElementById('coachStatusPill');
  pill.textContent = hasKey ? '🟢 Gemini AI Connected' : '🟡 Offline Smart Coach Ready';
  pill.className = 'gain-pill ' + (hasKey ? 'gain-pos' : 'gain-neu');
}

function formatCoachMarkdown(text) {
  let safe = escapeHtml(text).replace(/^#{2,3} (.*)$/gm, '<h4>$1</h4>').replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>').replace(/`([^`]+)`/g, '<code>$1</code>');
  let out = '', inList = false;
  for (const line of safe.split('\n')) {
    const t = line.trim();
    if (/^[-*] /.test(t)) { if (!inList) { out += '<ul>'; inList = true; } out += `<li>${t.slice(2)}</li>`; }
    else { if (inList) { out += '</ul>'; inList = false; } out += t === '' ? '<div style="height:5px;"></div>' : (t.startsWith('<h4>') ? t : `<div>${t}</div>`); }
  }
  return inList ? out + '</ul>' : out;
}

function appendCoachMessage(role, text) {
  const box = document.getElementById('coachChatBox'), div = document.createElement('div');
  div.className = `chat-msg ${role}`;
  div.innerHTML = role === 'bot' ? formatCoachMarkdown(text) : escapeHtml(text);
  box.appendChild(div); box.scrollTop = box.scrollHeight; return div;
}

function initCoachUI() {
  document.getElementById('geminiKeyInput').value = localStorage.getItem(GEMINI_KEY_STORAGE) || '';
  document.getElementById('geminiModelSelect').value = localStorage.getItem(GEMINI_MODEL_STORAGE) || 'gemini-2.5-flash';
  updateCoachStatusPill();
  appendCoachMessage('bot', `Jai Hind, Cadet! 🫡 I am your **AI NDA Coach & Mentor**.\n- **With Gemini Key:** Paste your free Google AI Studio key above and tap **Save Key**.\n- **Without Key:** Tap any quick button above for an instant **Smart Offline Audit** of your live stats!`);
}

function buildLiveContext() {
  const days = getDaysInMonth(currentYear, currentMonth), data = getMonthData(), prof = ensureNdaProfile();
  const st = computeNdaStats(data, days), comp = calculateBodyCompAndTdee(data), dObj = getDayObj(data, selectedDay);
  const splitToday = NDA_SPLIT[new Date(currentYear, currentMonth, selectedDay).getDay()];
  const nextRun = describeRunSession((prof.running.sessionsCompleted || 0) + 1);
  const pStats = PILLARS.map(p => { let c = 0; for (let d = 1; d <= days; d++) if (data.days[d]?.checks?.[p.key]) c++; return `${p.short}:${c}/${data.pillarGoals[p.key] || p.defaultGoal}`; }).join(', ');
  return `[NDA SNAPSHOT: Day ${selectedDay} (${splitToday.day}) | Rank: ${st.curRank.title} (${st.totalXp} XP) | Split: ${splitToday.lift} & ${splitToday.runWalk} | Today: Kcal=${dObj.kcal ?? '-'}/${data.targets.kcal}, Prot=${dObj.protein ?? '-'}g, Water=${dObj.water ?? '-'}L, Run=${dObj.run ?? 0}km, Sleep=${dObj.sleep ?? '-'}h, Study=${dObj.study ?? '-'}h | Month: ${pStats} | Run Sessions=${prof.running.sessionsCompleted}, Next=${nextRun.distKm}km, Best1.6k=${formatSec(prof.running.best1600Sec)} | TDEE=${comp.todayTdee}kcal (7d avg ${comp.weeklyAvgTdee}), Surplus=${Math.round(comp.surplus)}kcal, Muscle=${comp.weeklyMuscleKg.toFixed(2)}kg/wk, Fat=${comp.weeklyFatKg.toFixed(2)}kg/wk, GlycogenPool=${comp.acuteGlycogenScaleKg.toFixed(2)}kg]`;
}

function offlineReply(prompt) {
  const days = getDaysInMonth(currentYear, currentMonth), data = getMonthData(), comp = calculateBodyCompAndTdee(data), prof = ensureNdaProfile();
  const nextRun = describeRunSession((prof.running.sessionsCompleted || 0) + 1);
  let worst = { label: '', pct: 101 }, best = { label: '', pct: -1 };
  PILLARS.forEach(p => { let c = 0; for (let d = 1; d <= days; d++) if (data.days[d]?.checks?.[p.key]) c++; const pct = (c / Math.max(1, data.pillarGoals[p.key] || p.defaultGoal)) * 100; if (pct < worst.pct) worst = { label: p.short, pct }; if (pct > best.pct) best = { label: p.short, pct }; });
  const q = prompt.toLowerCase();
  if (q.includes('bulk') || q.includes('tdee') || q.includes('muscle')) return `### 🍖 Clean Bulk & Body Comp Audit\n- **Today's TDEE:** **${comp.todayTdee} kcal** (7-day split avg: **${comp.weeklyAvgTdee} kcal**)\n- **Projected Gains:** **${comp.weeklyMuscleKg.toFixed(2)} kg/wk muscle**, **${comp.weeklyFatKg.toFixed(2)} kg/wk fat**, **${comp.acuteGlycogenScaleKg.toFixed(2)} kg** glycogen+water pool.\n- **Target:** Eat **${comp.leanBulkTarget}–${comp.standardBulkTarget} kcal** with **${Math.round(comp.weight * 1.7)}g+ protein** & 8h sleep.`;
  if (q.includes('run') || q.includes('physical')) return `### 🏃 NDA Running Coach\n- **Next Session (#${nextRun.sessionNum}):** **${nextRun.distKm} km (${nextRun.type})**.\n- **Recovery Edge:** Heavy Monday legs gives 5 full days before Saturday's fast run. Keep Sunday strictly conversational pace!`;
  if (q.includes('written') || q.includes('ssb') || q.includes('upsc')) return `### 📚 UPSC NDA + SSB Strategy\n- **Morning Block:** 2 hrs NDA Maths (PYQs + speed). **Afternoon:** 1.5–2 hrs GAT (Physics, Polity, Current Affairs, English).\n- **OLQ Habit:** Fix **${worst.label} (${Math.round(worst.pct)}%)** first and keep phone off the bed by 10:30 PM.`;
  return `### 🫡 NDA Mentor Audit\n- **Strongest:** **${best.label}** (${Math.round(best.pct)}%) · **Needs Work:** **${worst.label}** (${Math.round(worst.pct)}%)\n- **Maintenance TDEE:** **${comp.todayTdee} kcal** · Lean Bulk: **${comp.leanBulkTarget} kcal**\n- **Next Run:** **${nextRun.distKm} km** (${nextRun.type}).`;
}

async function sendToCoach(userPrompt) {
  const prompt = userPrompt.trim(); if (!prompt) return;
  appendCoachMessage('user', prompt); document.getElementById('coachUserInput').value = '';
  const apiKey = (localStorage.getItem(GEMINI_KEY_STORAGE) || '').trim(), model = document.getElementById('geminiModelSelect').value || 'gemini-2.5-flash';
  if (!apiKey) { appendCoachMessage('bot', offlineReply(prompt)); return; }
  const thinkingEl = appendCoachMessage('bot', 'Analyzing your NDA stats...');
  const ctx = document.getElementById('shareContextCheck').checked ? `\n\n${buildLiveContext()}` : '';
  coachHistory.push({ role: 'user', parts: [{ text: prompt + ctx }] });
  try {
    const resp = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify({ systemInstruction: { parts: [{ text: "You are an experienced NDA Khadakwasla Mentor, SSB Coach, and Sports Nutritionist. Give concise, actionable, motivating coaching using the aspirant's live metrics (TDEE, muscle/fat/glycogen partitioning, running progression, Mon-Sun split, UPSC Maths/GAT & SSB OLQs)." }] }, contents: coachHistory.slice(-10), generationConfig: { temperature: 0.7, maxOutputTokens: 1100 } })
    });
    const json = await resp.json(); if (!resp.ok) throw new Error(json?.error?.message || `HTTP ${resp.status}`);
    const aiText = json?.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('') || 'No response.';
    coachHistory.push({ role: 'model', parts: [{ text: aiText }] }); thinkingEl.innerHTML = formatCoachMarkdown(aiText);
  } catch (err) { coachHistory.pop(); thinkingEl.innerHTML = formatCoachMarkdown(`**Gemini Error:** ${err.message}\n\n${offlineReply(prompt)}`); }
  document.getElementById('coachChatBox').scrollTop = document.getElementById('coachChatBox').scrollHeight;
}

document.addEventListener('input', e => {
  const t = e.target;
  if (!['bcAge','bcHeight','bcWeight','bcBf','actSleep','actStudy','actStand','actSteps','actLiftMins','actWalkKm','actRunKm','actPtMins','actKcal','actProtein'].includes(t.id)) return;
  const bc = ensureNdaProfile().bodyComp, v = t.value === '' ? '' : parseFloat(t.value);
  if (t.id === 'bcAge') bc.age = v || 18; if (t.id === 'bcHeight') bc.height = v || 173; if (t.id === 'bcWeight') bc.weight = v || 56; if (t.id === 'bcBf') bc.bf = v;
  if (t.id === 'actStand') bc.standHrs = v || 0; if (t.id === 'actSteps') bc.steps = v || 0; if (t.id === 'actPtMins') bc.ptMins = v || 0;
  if (['actSleep','actStudy','actLiftMins','actWalkKm','actRunKm','actKcal','actProtein'].includes(t.id)) {
    bc.syncSelectedDay = false;
    if (t.id === 'actSleep') bc.sleepHrs = v || 0; if (t.id === 'actStudy') bc.studyHrs = v || 0; if (t.id === 'actLiftMins') bc.liftMins = v || 0;
    if (t.id === 'actWalkKm') bc.walkKm = v || 0; if (t.id === 'actRunKm') bc.runKm = v || 0; if (t.id === 'actKcal') bc.kcal = v || 0; if (t.id === 'actProtein') bc.protein = v || 0;
  }
  saveState(false); renderBodyCompSection(getMonthData());
});

document.addEventListener('change', e => {
  const t = e.target;
  if (['compSyncDayCheck','bcSex','bcExp','actLiftIntensity','actRunEffort'].includes(t.id)) {
    const bc = ensureNdaProfile().bodyComp;
    if (t.id === 'compSyncDayCheck') bc.syncSelectedDay = t.checked;
    if (t.id === 'bcSex') bc.sex = t.value; if (t.id === 'bcExp') bc.exp = t.value;
    if (t.id === 'actLiftIntensity') { bc.syncSelectedDay = false; bc.liftMet = parseFloat(t.value) || 0; bc.liftMins = bc.liftMet === 0 ? 0 : (bc.liftMins || 60); }
    if (t.id === 'actRunEffort') bc.runEffort = t.value;
    saveState(false); renderBodyCompSection(getMonthData());
  } else if (t.id === 'runSessionsInput') {
    const prof = ensureNdaProfile(); prof.running.sessionsCompleted = Math.max(0, parseInt(t.value, 10) || 0);
    document.getElementById('runLogKmInput').value = describeRunSession(prof.running.sessionsCompleted + 1).distKm;
    saveState(true); renderAll();
  }
});

document.getElementById('completeRunSessionBtn').addEventListener('click', () => {
  const prof = ensureNdaProfile(), data = getMonthData(), dObj = getDayObj(data, selectedDay);
  const nextInfo = describeRunSession((prof.running.sessionsCompleted || 0) + 1), kmVal = parseFloat(document.getElementById('runLogKmInput').value);
  const loggedKm = !isNaN(kmVal) && kmVal > 0 ? kmVal : nextInfo.distKm, sec = parseTimeToSec(document.getElementById('run1600TimeInput').value);
  if (sec) { prof.running.latest1600Sec = sec; if (!prof.running.best1600Sec || sec < prof.running.best1600Sec) prof.running.best1600Sec = sec; }
  prof.running.sessionsCompleted = (prof.running.sessionsCompleted || 0) + 1; dObj.run = loggedKm;
  if (loggedKm >= nextInfo.distKm || loggedKm >= (Number(data.targets.run) || 0)) dObj.checks.run = true;
  document.getElementById('runLogKmInput').value = describeRunSession(prof.running.sessionsCompleted + 1).distKm;
  document.getElementById('run1600TimeInput').value = ''; saveState(true); renderAll();
});

document.getElementById('syncRunTargetBtn').addEventListener('click', () => {
  const prof = ensureNdaProfile(), data = getMonthData(), dow = new Date(currentYear, currentMonth, selectedDay).getDay();
  if (dow === 6 || dow === 0) { const nextKm = describeRunSession((prof.running.sessionsCompleted || 0) + 1).distKm; data.targets.run = nextKm; showToast(`Run target set to ${nextKm} km!`); }
  else { data.targets.run = 2.0; showToast('Mon–Fri 2.0 km walk target applied!'); }
  saveState(false); renderAll();
});

document.getElementById('syncWeightTrackerBtn').addEventListener('click', () => {
  const data = getMonthData(); ensureNdaProfile().bodyComp.weight = getLatestTrackerWeight(data);
  saveState(true); renderBodyCompSection(data);
});

document.getElementById('saveGeminiKeyBtn').addEventListener('click', () => {
  const k = document.getElementById('geminiKeyInput').value.trim();
  if (k) localStorage.setItem(GEMINI_KEY_STORAGE, k); else localStorage.removeItem(GEMINI_KEY_STORAGE);
  localStorage.setItem(GEMINI_MODEL_STORAGE, document.getElementById('geminiModelSelect').value);
  updateCoachStatusPill(); showToast(k ? 'Gemini Key saved!' : 'Gemini Key cleared');
});
document.getElementById('geminiModelSelect').addEventListener('change', e => localStorage.setItem(GEMINI_MODEL_STORAGE, e.target.value));
document.getElementById('clearChatBtn').addEventListener('click', () => { coachHistory = []; document.getElementById('coachChatBox').innerHTML = ''; initCoachUI(); });
document.getElementById('sendCoachBtn').addEventListener('click', () => sendToCoach(document.getElementById('coachUserInput').value));
document.getElementById('coachUserInput').addEventListener('keydown', e => { if (e.key === 'Enter') sendToCoach(e.target.value); });
document.querySelectorAll('[data-quick-prompt]').forEach(btn => btn.addEventListener('click', () => sendToCoach(btn.dataset.quickPrompt)));

initCoachUI();
renderAll();
