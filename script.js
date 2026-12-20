let configData = {};
let techBonusData = [];
let daysData = [];
let activeDay = 1;
let showAllDays = false;

const BONUS_SHORT_LABELS = {
  b_resource: '領地資源',
  b_toramoku: '虎杢',
  b_ship: '船団派遣',
  b_land: '土地獲得',
  b_kokando: '知己好感',
  b_shosho: '緊急詔書',
  b_advisor: '顧問選抜',
  b_stamina: 'スタミナ',
  b_research: '研究'
};

async function loadAllJSON() {
  try {
    const [configRes, techRes, d1Res, d2Res, d3Res, d4Res, d5Res, d6Res] = await Promise.all([
      fetch('config.json'),
      fetch('tech_bonus.json'),
      fetch('day1.json'),
      fetch('day2.json'),
      fetch('day3.json'),
      fetch('day4.json'),
      fetch('day5.json'),
      fetch('day6.json')
    ]);

    configData = await configRes.json();
    techBonusData = await techRes.json();
    daysData = [
      await d1Res.json(),
      await d2Res.json(),
      await d3Res.json(),
      await d4Res.json(),
      await d5Res.json(),
      await d6Res.json()
    ];

    renderUI();
    loadInputs();
    calc();
    switchDayTab(activeDay);
    applyFilters();
  } catch (err) {
    console.error('JSON読み込みエラー:', err);
  }
}

function showModal(imgSrc) {
  const modal = document.getElementById('image-modal');
  const img = document.getElementById('modal-img');
  if (modal && img) {
    img.src = imgSrc;
    modal.style.display = 'flex';
  }
}

function closeModal() {
  const modal = document.getElementById('image-modal');
  if (modal) {
    modal.style.display = 'none';
  }
}

function toggleDay(wrapperEl) {
  if (wrapperEl) {
    wrapperEl.classList.toggle('collapsed');
  }
}

function switchDayTab(dayNum) {
  activeDay = dayNum;
  showAllDays = false;
  updateViewModeButton();

  document.querySelectorAll('.day-tab').forEach(btn => {
    btn.classList.toggle('active', Number(btn.dataset.day) === dayNum);
  });

  document.querySelectorAll('.day-wrapper').forEach(wrap => {
    const isMatch = Number(wrap.dataset.day) === dayNum;
    wrap.classList.toggle('tab-hidden', !isMatch);
    if (isMatch) wrap.classList.remove('collapsed');
  });
}

function toggleViewMode() {
  showAllDays = !showAllDays;
  updateViewModeButton();

  document.querySelectorAll('.day-wrapper').forEach(wrap => {
    if (showAllDays) {
      wrap.classList.remove('tab-hidden');
    } else {
      wrap.classList.toggle('tab-hidden', Number(wrap.dataset.day) !== activeDay);
    }
  });

  document.querySelectorAll('.day-tab').forEach(btn => {
    btn.classList.toggle('active', !showAllDays && Number(btn.dataset.day) === activeDay);
  });
}

function updateViewModeButton() {
  const btn = document.getElementById('view-mode-btn');
  if (btn) {
    btn.innerText = showAllDays ? 'タブ表示に戻す' : '全日程表示に切替';
  }
}

function applyFilters() {
  const onlyFilled = Boolean(document.getElementById('only-filled-toggle')?.checked);
  document.querySelectorAll('.item-row').forEach(row => {
    const hasInput = row.dataset.hasInput === 'true';
    const isFilled = row.dataset.filled === 'true';
    const shouldHide = onlyFilled && hasInput && !isFilled;
    row.classList.toggle('filter-hidden', shouldHide);
  });
}

function buildItemRowHtml(item, extraClass = '') {
  const helpBtn = item.help_img
    ? `<button type="button" class="help-btn" onclick="event.stopPropagation(); showModal('${item.help_img}')">💡 場所を確認</button>`
    : '';

  let displayLabel = item.label;
  if (displayLabel.includes("盛唐夜市：来客")) displayLabel = "盛唐夜市：来客人数 (人/時間)";
  if (displayLabel === "砂時計1個あたりの貢物数" || displayLabel === '"時の砂"1個あたりの貢物数') displayLabel = "エジプト：時の砂1個あたりの貢物数";
  if (displayLabel === "エジプト：砂時計") displayLabel = "エジプト：時の砂";

  const isFixed = ['fixed_ship', 'fixed_simple', 'd3_resource_fixed', 'd2_egypt_time_summary'].includes(item.type);
  const spanClass = (isFixed || item.id === 'd2_egypt_72h' || extraClass === 'span-2') ? 'span-2' : '';

  let html = `<div class="item-row ${spanClass} is-empty" id="row_${item.id}" data-has-input="${isFixed ? 'false' : 'true'}" data-filled="false">`;
  html += `
    <div class="label-container">
      <label for="${item.id}">${displayLabel}</label>
      ${helpBtn}
    </div>
  `;

  if (isFixed) {
    if (item.note) html += `<div class="note-text">${item.note}</div>`;
    html += `<div class="sub-preview" id="${item.id}_disp"></div>`;
  } else if (['sand_ratio', 'd4_patrol_land_val', 'd6_fukuryo_speed', 'd2_factory_rate'].includes(item.type)) {
    html += `<input type="text" id="${item.id}" class="save-input" placeholder="${item.placeholder || ''}" value="${item.default_value || ''}" oninput="calc()">`;
    if (item.id === 'd2_egypt_72h') {
      html += `<div class="note-text egypt-cap-note">※貢物3万以上は受取不可仕様のため、2.99万に調整して3日分貯めて受取→5.??万からさらに3日分貯める運用がMAX目安です。</div>`;
    }
    if (item.note) html += `<div class="note-text">${item.note}</div>`;
  } else {
    html += `<input type="text" id="${item.id}" class="save-input" placeholder="${item.placeholder || ''}" value="${item.default_value || ''}" oninput="calc()">`;
    if (item.note) html += `<div class="note-text">${item.note}</div>`;
    html += `<div class="sub-preview" id="${item.id}-p"></div>`;
  }

  html += `</div>`;
  return html;
}

function renderUI() {
  const bonusContainer = document.getElementById('bonus-container');
  if (bonusContainer) {
    bonusContainer.innerHTML = '';
    techBonusData.forEach(item => {
      const div = document.createElement('div');
      div.className = 'bonus-item';

      let optionsHtml = '';
      if (configData.level_options) {
        configData.level_options.forEach(opt => {
          const selected = (opt.level === configData.default_level) ? 'selected' : '';
          optionsHtml += `<option value="${opt.bonus}" ${selected}>Lv.${opt.level} (+${opt.bonus}%)</option>`;
        });
      }

      const shortName = BONUS_SHORT_LABELS[item.id] || item.name;
      div.innerHTML = `
        <span class="bonus-label" title="${item.name}">${shortName}</span>
        <select id="${item.id}" class="bonus-select" onchange="calc()">${optionsHtml}</select>
      `;
      bonusContainer.appendChild(div);
    });
  }

  const tabsContainer = document.getElementById('day-tabs');
  if (tabsContainer) {
    tabsContainer.innerHTML = '';
    daysData.forEach(day => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `day-tab ${day.day === activeDay ? 'active' : ''}`;
      btn.dataset.day = String(day.day);
      btn.onclick = () => switchDayTab(day.day);
      btn.innerHTML = `<span>${day.day}日目</span><span class="tab-sub" id="tab_d${day.day}_pt">0 pt</span>`;
      tabsContainer.appendChild(btn);
    });
  }

  const daysContainer = document.getElementById('days-container');
  if (!daysContainer) return;
  daysContainer.innerHTML = '';

  daysData.forEach(day => {
    const dayWrap = document.createElement('div');
    dayWrap.className = `day-wrapper ${day.day === activeDay || showAllDays ? '' : 'tab-hidden'}`;
    dayWrap.dataset.day = String(day.day);

    let setupRows = '';
    let consumeRows = '';

    // 1日目：盛唐夜市（時間部分）
    if (day.day === 1 && day.night_market) {
      const helpBtn = day.night_market.help_img
        ? `<button type="button" class="help-btn" onclick="event.stopPropagation(); showModal('${day.night_market.help_img}')">💡 場所を確認</button>`
        : '';
      setupRows += `
        <div class="item-row span-2 is-empty" id="row_d1_night_speed" data-has-input="true" data-filled="false">
          <div class="label-container">
            <label for="d1_night_speed">盛唐夜市：来客人数 (人/時間)</label>
            ${helpBtn}
          </div>
          <input type="text" id="d1_night_speed" class="save-input" placeholder="例: 2.73万 または 27300" value="${day.night_market.default_speed || ''}" oninput="calc()">
        </div>
        <div class="item-row is-empty" id="row_d1_night_72h" data-has-input="true" data-filled="false">
          <div class="label-container"><label for="d1_night_72h">盛唐夜市：貯めた時間 (時間 / 最大72時間)</label></div>
          <input type="text" id="d1_night_72h" class="save-input" placeholder="時間 (例: 72)" value="${day.night_market.default_h72 || ''}" oninput="calc()">
          <div class="sub-preview" id="d1_night_72h-p"></div>
        </div>
        <div class="item-row is-empty" id="row_d1_night_22h" data-has-input="true" data-filled="false">
          <div class="label-container"><label for="d1_night_22h">盛唐夜市：時間経過 (時間 / 最大22時間)</label></div>
          <input type="text" id="d1_night_22h" class="save-input" placeholder="時間 (例: 22)" value="${day.night_market.default_h22 || ''}" oninput="calc()">
          <div class="sub-preview" id="d1_night_22h-p"></div>
        </div>
      `;
    }

    // 5日目：諸子百家（時間部分）
    if (day.day === 5 && day.kangaku_market) {
      const helpBtn = day.kangaku_market.help_img
        ? `<button type="button" class="help-btn" onclick="event.stopPropagation(); showModal('${day.kangaku_market.help_img}')">💡 場所を確認</button>`
        : '';
      setupRows += `
        <div class="item-row span-2 is-empty" id="row_d5_kangaku_speed" data-has-input="true" data-filled="false">
          <div class="label-container">
            <label for="d5_kangaku_speed">諸子百家：学習人数 (人/分)</label>
            ${helpBtn}
          </div>
          <input type="text" id="d5_kangaku_speed" class="save-input" placeholder="例: 410" value="${day.kangaku_market.default_speed || ''}" oninput="calc()">
        </div>
        <div class="item-row is-empty" id="row_d5_kangaku_72h" data-has-input="true" data-filled="false">
          <div class="label-container"><label for="d5_kangaku_72h">諸子百家：貯めた時間 (時間 / 最大72時間)</label></div>
          <input type="text" id="d5_kangaku_72h" class="save-input" placeholder="時間 (例: 72)" value="${day.kangaku_market.default_h72 || ''}" oninput="calc()">
          <div class="sub-preview" id="d5_kangaku_72h-p"></div>
        </div>
        <div class="item-row is-empty" id="row_d5_kangaku_22h" data-has-input="true" data-filled="false">
          <div class="label-container"><label for="d5_kangaku_22h">諸子百家：時間経過 (時間 / 最大22時間)</label></div>
          <input type="text" id="d5_kangaku_22h" class="save-input" placeholder="時間 (例: 22)" value="${day.kangaku_market.default_h22 || ''}" oninput="calc()">
          <div class="sub-preview" id="d5_kangaku_22h-p"></div>
        </div>
      `;
    }

    // アイテムを「基礎・時間経過」と「消費アイテム」に仕分け
    const setupTypes = new Set([
      'sand_ratio',
      'd4_patrol_land_val',
      'd6_fukuryo_speed',
      'd6_fukuryo_hours',
      'd6_fukuryo_elapsed',
      'd2_factory_rate',
      'd2_egypt_time_summary',
      'd3_resource_fixed',
      'kangaku_card_people'
    ]);

    const factoryItems = day.day === 2 && day.items
      ? day.items.filter(item => ['d2_factory_1', 'd2_factory_2', 'd2_factory_3'].includes(item.id))
      : [];
    let factoryRendered = false;

    if (day.items) {
      day.items.forEach(item => {
        if (factoryItems.length === 3 && ['d2_factory_1', 'd2_factory_2', 'd2_factory_3'].includes(item.id)) {
          if (!factoryRendered) {
            factoryRendered = true;
            const fieldsHtml = factoryItems.map((f, idx) => `
              <div class="factory-field">
                <label for="${f.id}">${idx + 1}号 (個/分)</label>
                <input type="text" id="${f.id}" class="save-input" placeholder="${f.placeholder || ''}" value="${f.default_value || ''}" oninput="calc()">
              </div>
            `).join('');
            setupRows += `
              <div class="item-row span-2 is-empty" id="row_d2_factory_group" data-has-input="true" data-filled="false">
                <div class="label-container"><label>エジプト：加工工場（1〜3号）</label></div>
                <div class="factory-grid">${fieldsHtml}</div>
              </div>
            `;
          }
          return;
        }

        if (setupTypes.has(item.type)) {
          setupRows += buildItemRowHtml(item);
        } else {
          consumeRows += buildItemRowHtml(item);
        }
      });
    }

    let bodyHtml = '';
    if (setupRows) {
      bodyHtml += `
        <div class="section-block">
          <div class="section-heading">基礎設定・時間経過</div>
          <div class="items-grid">${setupRows}</div>
        </div>
      `;
    }
    if (consumeRows) {
      bodyHtml += `
        <div class="section-block">
          <div class="section-heading">消費アイテム・アクション</div>
          <div class="items-grid">${consumeRows}</div>
        </div>
      `;
    }

    dayWrap.innerHTML = `
      <div class="day-title" onclick="toggleDay(this.parentElement)">
        <span>${day.title}</span>
        <span class="day-subtotal" id="d${day.day}_total_disp">0 pt</span>
      </div>
      <div class="day-card">${bodyHtml}</div>
    `;
    daysContainer.appendChild(dayWrap);
  });
}

function parseNum(val) {
  if (!val) return 0;
  val = String(val).trim().replace(/,/g, '');
  if (val.endsWith('万')) {
    const num = parseFloat(val.replace('万', ''));
    return isNaN(num) ? 0 : Math.round(num * 10000);
  }
  const num = parseFloat(val);
  return isNaN(num) ? 0 : num;
}

function fmtDayPt(pt) {
  const floorPt = Math.floor(pt);
  return floorPt >= 10000 ? `${(floorPt / 10000).toFixed(2)}万 pt` : `${floorPt.toLocaleString()} pt`;
}

function getMult(id) {
  const el = document.getElementById(id);
  const val = el ? parseFloat(el.value) || 0 : 0;
  return 1 + (val / 100);
}

function saveInputs() {
  document.querySelectorAll('.save-input').forEach(input => {
    localStorage.setItem('moman_' + input.id, input.value);
  });
  document.querySelectorAll('.bonus-select').forEach(sel => {
    localStorage.setItem('moman_' + sel.id, sel.value);
  });
  document.querySelectorAll('.save-check').forEach(chk => {
    localStorage.setItem('moman_' + chk.id, chk.checked);
  });
}

function loadInputs() {
  document.querySelectorAll('.save-input').forEach(input => {
    const savedVal = localStorage.getItem('moman_' + input.id);
    if (savedVal !== null) input.value = savedVal;
  });

  document.querySelectorAll('.bonus-select').forEach(sel => {
    const savedVal = localStorage.getItem('moman_' + sel.id);
    if (savedVal !== null) {
      const exists = Array.from(sel.options).some(opt => opt.value === savedVal);
      const defaultBonus = configData.level_options ? configData.level_options.find(o => o.level === configData.default_level)?.bonus : 75;
      sel.value = exists ? savedVal : String(defaultBonus);
    }
  });

  document.querySelectorAll('.save-check').forEach(chk => {
    const savedVal = localStorage.getItem('moman_' + chk.id);
    if (savedVal !== null) chk.checked = (savedVal === 'true');
  });
}

function clearAll() {
  if (confirm('すべての入力数値をクリア（リセット）しますか？')) {
    document.querySelectorAll('.save-input').forEach(input => {
      if (input.id === 'd1_night_speed') input.value = '2.73万';
      else if (input.id === 'd1_night_72h') input.value = '72';
      else if (input.id === 'd1_night_22h') input.value = '22';
      else if (input.id === 'd2_sand_ratio') input.value = '57';
      else if (input.id === 'd2_factory_1') input.value = '2.30';
      else if (input.id === 'd2_factory_2') input.value = '2.10';
      else if (input.id === 'd2_factory_3') input.value = '1.90';
      else if (input.id === 'd2_egypt_72h') input.value = '72';
      else if (input.id === 'd2_egypt_22h') input.value = '22';
      else if (input.id === 'd4_patrol_land_val') input.value = '2.24万';
      else if (input.id === 'd5_kangaku_speed') input.value = '410';
      else if (input.id === 'd5_kangaku_card_people') input.value = '410';
      else if (input.id === 'd5_kangaku_72h') input.value = '72';
      else if (input.id === 'd5_kangaku_22h') input.value = '22';
      else if (input.id === 'd6_fukuryo_speed') input.value = '300';
      else if (input.id === 'd6_fukuryo_hours') input.value = '200';
      else if (input.id === 'd6_fukuryo_elapsed_h') input.value = '22';
      else input.value = '';
      localStorage.removeItem('moman_' + input.id);
    });
    calc();
  }
}

function updateRowStates() {
  document.querySelectorAll('.item-row').forEach(row => {
    const inputs = Array.from(row.querySelectorAll('.save-input'));
    if (inputs.length === 0) return;
    const filled = inputs.some(inp => String(inp.value || '').trim() !== '');
    row.dataset.filled = filled ? 'true' : 'false';
    row.classList.toggle('is-filled', filled);
    row.classList.toggle('is-empty', !filled);
  });
  applyFilters();
}

function calc() {
  saveInputs();
  let grandTotal = 0;

  daysData.forEach(day => {
    let dayTotal = 0;

    // 1日目：盛唐夜市経過計算
    if (day.night_market) {
      const d1_speed = parseNum(document.getElementById('d1_night_speed')?.value);
      const d1_h72 = parseNum(document.getElementById('d1_night_72h')?.value);
      const d1_h22 = parseNum(document.getElementById('d1_night_22h')?.value);

      const pt72 = d1_h72 * (d1_speed / 10000) * 100;
      const pt22 = d1_h22 * (d1_speed / 10000) * 100;

      const p72El = document.getElementById('d1_night_72h-p');
      if (p72El) p72El.innerText = d1_h72 ? `${d1_h72}時間 ➔ ${pt72.toLocaleString(undefined, {maximumFractionDigits: 1})} pt` : '';

      const p22El = document.getElementById('d1_night_22h-p');
      if (p22El) p22El.innerText = d1_h22 ? `${d1_h22}時間 ➔ ${pt22.toLocaleString(undefined, {maximumFractionDigits: 1})} pt` : '';

      dayTotal += (pt72 + pt22);
    }

    // 5日目：諸子百家経過計算
    if (day.kangaku_market) {
      const d5_speed = parseNum(document.getElementById('d5_kangaku_speed')?.value);
      const d5_h72 = parseNum(document.getElementById('d5_kangaku_72h')?.value);
      const d5_h22 = parseNum(document.getElementById('d5_kangaku_22h')?.value);

      const pt72 = d5_speed * 60 * d5_h72 * 0.01;
      const pt22 = d5_speed * 60 * d5_h22 * 0.01;

      const p72El = document.getElementById('d5_kangaku_72h-p');
      if (p72El) p72El.innerText = d5_h72 ? `${d5_h72}時間 ➔ ${pt72.toLocaleString(undefined, {maximumFractionDigits: 1})} pt` : '';

      const p22El = document.getElementById('d5_kangaku_22h-p');
      if (p22El) p22El.innerText = d5_h22 ? `${d5_h22}時間 ➔ ${pt22.toLocaleString(undefined, {maximumFractionDigits: 1})} pt` : '';

      dayTotal += (pt72 + pt22);
    }

    if (day.items) {
      day.items.forEach(item => {
        const mult = item.tech_key ? getMult(item.tech_key) : 1;
        let itemPt = 0;

        if (item.type === 'senden') {
          const d1_speed = parseNum(document.getElementById('d1_night_speed')?.value);
          const sendenN = parseNum(document.getElementById(item.id)?.value);
          itemPt = sendenN * ((d1_speed / 10000) / 6) * 100;
          const pEl = document.getElementById(`${item.id}-p`);
          if (pEl) pEl.innerText = sendenN ? `${sendenN.toLocaleString()}枚 ➔ ${itemPt.toLocaleString(undefined, {maximumFractionDigits: 1})} pt` : '';
        }
        else if (item.type === 'd2_factory_rate') {
          itemPt = 0;
        }
        else if (item.type === 'd2_egypt_time_summary') {
          const r1 = parseNum(document.getElementById('d2_factory_1')?.value);
          const r2 = parseNum(document.getElementById('d2_factory_2')?.value);
          const r3 = parseNum(document.getElementById('d2_factory_3')?.value);
          const totalRatePerMin = r1 + r2 + r3;

          const h72 = parseNum(document.getElementById('d2_egypt_72h')?.value);
          const h22 = parseNum(document.getElementById('d2_egypt_22h')?.value);
          const totalHours = h72 + h22;

          const totalTrib = totalRatePerMin * 60 * totalHours;
          const prayers = Math.floor(totalTrib / 100);
          itemPt = prayers * 25;

          const el = document.getElementById(`${item.id}_disp`);
          if (el) {
            el.innerHTML = `合計 ${totalRatePerMin.toFixed(2)}個/分 × ${totalHours}時間 = 貢物 ${Math.floor(totalTrib).toLocaleString()}個 (祈祷${prayers.toLocaleString()}回分) ➔ <span class="boost-pt">${itemPt.toLocaleString()} pt</span>`;
          }
        }
        else if (item.type === 'd6_fukuryo_hours') {
          const speedVal = parseNum(document.getElementById('d6_fukuryo_speed')?.value);
          const hoursVal = parseNum(document.getElementById(item.id)?.value);

          const oneWayMin = (175000 / (speedVal + 25)) + 68;
          const totalChargeMin = hoursVal * 60;
          const trips = totalChargeMin / oneWayMin;
          const totalDist = trips * 2800;
          const basePt = Math.floor(totalDist / 500) * 100;
          itemPt = basePt * mult;

          const pEl = document.getElementById(`${item.id}-p`);
          if (pEl) {
            pEl.innerText = hoursVal ? `${hoursVal}時間分 (移動約${trips.toFixed(1)}回 / ${Math.floor(totalDist).toLocaleString()}里) ➔ ${itemPt.toLocaleString(undefined, {maximumFractionDigits: 1})} pt` : '';
          }
        }
        else if (item.type === 'd6_fukuryo_elapsed') {
          const speedVal = parseNum(document.getElementById('d6_fukuryo_speed')?.value);
          const elapsedH = parseNum(document.getElementById(item.id)?.value);
          const chargeH = elapsedH * 3;

          const oneWayMin = (175000 / (speedVal + 25)) + 68;
          const trips = (chargeH * 60) / oneWayMin;
          const totalDist = trips * 2800;
          const basePt = Math.floor(totalDist / 500) * 100;
          itemPt = basePt * mult;

          const pEl = document.getElementById(`${item.id}-p`);
          if (pEl) {
            pEl.innerText = elapsedH ? `${elapsedH}時間 ➔ +${chargeH}時間分 (移動約${trips.toFixed(1)}回 / ${Math.floor(totalDist).toLocaleString()}里) ➔ ${itemPt.toLocaleString(undefined, {maximumFractionDigits: 1})} pt` : '';
          }
        }
        else if (item.type === 'd6_fukuryo_item') {
          const speedVal = parseNum(document.getElementById('d6_fukuryo_speed')?.value);
          const itemN = parseNum(document.getElementById(item.id)?.value);

          const oneWayMin = (175000 / (speedVal + 25)) + 68;
          const totalChargeMin = itemN * 30;
          const trips = totalChargeMin / oneWayMin;
          const totalDist = trips * 2800;
          const basePt = Math.floor(totalDist / 500) * 100;
          itemPt = basePt * mult;

          const pEl = document.getElementById(`${item.id}-p`);
          if (pEl) {
            pEl.innerText = itemN ? `${itemN.toLocaleString()}個 (移動約${trips.toFixed(1)}回 / ${Math.floor(totalDist).toLocaleString()}里) ➔ ${itemPt.toLocaleString(undefined, {maximumFractionDigits: 1})} pt` : '';
          }
        }
        else if (item.type === 'patrol_item') {
          const itemN = parseNum(document.getElementById(item.id)?.value);
          const kokandoPtPerTimes = 20.8 * mult;
          itemPt = itemN * kokandoPtPerTimes;

          const pEl = document.getElementById(`${item.id}-p`);
          if (pEl) pEl.innerText = itemN ? `${itemN.toLocaleString()}個 (巡回${itemN.toLocaleString()}回分) ➔ ${itemPt.toLocaleString(undefined, {maximumFractionDigits: 1})} pt (期待値)` : '';
        }
        else if (item.type === 'd4_patrol_item') {
          const itemN = parseNum(document.getElementById(item.id)?.value);
          const rawLandVal = parseNum(document.getElementById('d4_patrol_land_val')?.value);
          const landValInMan = rawLandVal / 10000;
          const landPtPerTimes = landValInMan * 5 * mult;
          const dropItemPt = 4.467;
          itemPt = itemN * (landPtPerTimes + dropItemPt);

          const pEl = document.getElementById(`${item.id}-p`);
          if (pEl) pEl.innerText = itemN ? `${itemN.toLocaleString()}個 (巡回${itemN.toLocaleString()}回分) ➔ ${itemPt.toLocaleString(undefined, {maximumFractionDigits: 1})} pt (期待値)` : '';
        }
        else if (item.type === 'd4_omikuji') {
          const fuzenUn = parseNum(document.getElementById(item.id)?.value);
          const draws = Math.floor(fuzenUn / 100000);

          const landPerDraw = 220000 / 15;
          const expectedLand = draws * landPerDraw;
          const baseLandPt = (expectedLand / 10000) * 5;
          itemPt = baseLandPt * mult;

          const accPerDraw = 110 / 15;
          const expectedAcc = draws * accPerDraw;

          const pEl = document.getElementById(`${item.id}-p`);
          if (pEl) {
            if (fuzenUn) {
              const landMan = (expectedLand / 10000).toFixed(2);
              const accStr = expectedAcc.toLocaleString(undefined, {maximumFractionDigits: 1});
              if (mult > 1) {
                pEl.innerHTML = `祈願${draws.toLocaleString()}回 (土地期待値: 約${landMan}万 / 加速札期待値: 約${accStr}枚)<br>基本: ${baseLandPt.toLocaleString(undefined, {maximumFractionDigits: 1})} ➔ <span class="boost-pt">${itemPt.toLocaleString(undefined, {maximumFractionDigits: 1})} pt</span>`;
              } else {
                pEl.innerHTML = `祈願${draws.toLocaleString()}回 (土地期待値: 約${landMan}万 / 加速札期待値: 約${accStr}枚) ➔ <span class="boost-pt">${itemPt.toLocaleString(undefined, {maximumFractionDigits: 1})} pt</span>`;
              }
            } else {
              pEl.innerHTML = '';
            }
          }
        }
        else if (item.type === 'unverified_exclude') {
          itemPt = 0;
          const num = parseNum(document.getElementById(item.id)?.value);
          const pEl = document.getElementById(`${item.id}-p`);
          if (pEl) {
            pEl.innerText = num ? '※計算方法未確認のため合計から除外中' : '※計算方法未確認のため一旦除外中';
          }
        }
        else if (item.type === 'kangaku_card' || item.type === 'kangaku_card_people') {
          const speedVal = parseNum(document.getElementById('d5_kangaku_speed')?.value);
          const cardN = parseNum(document.getElementById(item.id)?.value);
          itemPt = cardN * speedVal * 0.01;
          const pEl = document.getElementById(`${item.id}-p`);
          if (pEl) pEl.innerText = cardN ? `${cardN.toLocaleString()}枚 ➔ ${itemPt.toLocaleString(undefined, {maximumFractionDigits: 1})} pt` : '';
        }
        else if (item.type === 'trib') {
          const num = parseNum(document.getElementById(item.id)?.value);
          const count = Math.floor(num / 100);
          itemPt = count * 25;
          const pEl = document.getElementById(`${item.id}-p`);
          if (pEl) pEl.innerText = num ? `祈祷${count.toLocaleString()}回分 ➔ ${itemPt.toLocaleString(undefined, {maximumFractionDigits: 1})} pt` : '';
        }
        else if (item.type === 'sand') {
          const ratio = parseNum(document.getElementById('d2_sand_ratio')?.value);
          const num = parseNum(document.getElementById(item.id)?.value);
          const tribTotal = num * ratio;
          const count = Math.floor(tribTotal / 100);
          itemPt = count * 25;
          const pEl = document.getElementById(`${item.id}-p`);
          if (pEl) pEl.innerText = num ? `時の砂${num.toLocaleString()}個 (貢物${tribTotal.toLocaleString()}個 / 祈祷${count.toLocaleString()}回分) ➔ ${itemPt.toLocaleString(undefined, {maximumFractionDigits: 1})} pt` : '';
        }
        else if (['sand_ratio', 'd4_patrol_land_val', 'd6_fukuryo_speed'].includes(item.type)) {
          itemPt = 0;
        }
        else if (item.type === 'nikuman') {
          const num = parseNum(document.getElementById(item.id)?.value);
          itemPt = num * 3 * 20 * mult;
          const pEl = document.getElementById(`${item.id}-p`);
          if (pEl) pEl.innerText = num ? `スタミナ${(num*3).toLocaleString()}回復 ➔ ${itemPt.toLocaleString(undefined, {maximumFractionDigits: 1})} pt` : '';
        }
        else if (item.type === 'fixed_ship') {
          itemPt = item.base_pt * mult;
          const el = document.getElementById(`${item.id}_disp`);
          if (el) el.innerText = `${Math.floor(itemPt).toLocaleString()} pt 固定 (船団派遣倍率反映)`;
        }
        else if (item.type === 'fixed_simple') {
          itemPt = item.base_pt;
          const el = document.getElementById(`${item.id}_disp`);
          if (el) el.innerText = `${Math.floor(itemPt).toLocaleString()} pt 固定`;
        }
        else if (item.type === 'd3_resource_fixed') {
          const basePt = (22 * 60 / 10) * 3;
          itemPt = basePt * mult;
          const el = document.getElementById(`${item.id}_disp`);
          if (el) {
            if (mult > 1) {
              el.innerHTML = `基本: ${basePt.toLocaleString()} ➔ <span class="boost-pt">${itemPt.toLocaleString(undefined, {maximumFractionDigits: 1})} pt</span> (22時間÷10分×3pt / 領地資源倍率反映)`;
            } else {
              el.innerHTML = `➔ <span class="boost-pt">${itemPt.toLocaleString(undefined, {maximumFractionDigits: 1})} pt</span> (22時間÷10分×3pt)`;
            }
          }
        }
        else {
          const num = parseNum(document.getElementById(item.id)?.value);
          itemPt = num * item.unit_pt * mult;
          const baseTotal = num * item.unit_pt;

          const pEl = document.getElementById(`${item.id}-p`);
          if (pEl) {
            if (num) {
              if (mult > 1) {
                pEl.innerHTML = `基本: ${baseTotal.toLocaleString()} ➔ <span class="boost-pt">${itemPt.toLocaleString(undefined, {maximumFractionDigits: 1})} pt</span>`;
              } else {
                pEl.innerHTML = `➔ <span class="boost-pt">${itemPt.toLocaleString(undefined, {maximumFractionDigits: 1})} pt</span>`;
              }
            } else {
              pEl.innerHTML = '';
            }
          }
        }

        dayTotal += itemPt;
      });
    }

    const dayDisp = document.getElementById(`d${day.day}_total_disp`);
    if (dayDisp) dayDisp.innerText = fmtDayPt(dayTotal);

    const tabSub = document.getElementById(`tab_d${day.day}_pt`);
    if (tabSub) tabSub.innerText = fmtDayPt(dayTotal);

    grandTotal += dayTotal;
  });

  const totalPtEl = document.getElementById('total-pt');
  const totalManEl = document.getElementById('total-man');
  if (totalPtEl) totalPtEl.innerText = Math.floor(grandTotal).toLocaleString();
  if (totalManEl) totalManEl.innerText = `（約 ${(grandTotal / 10000).toFixed(2)} 万pt）`;

  updateRowStates();
}

window.addEventListener('DOMContentLoaded', () => {
  loadAllJSON();
});

function toggleBonus() {
  const wrapper = document.getElementById('bonus-wrapper');
  if (wrapper) {
    wrapper.classList.toggle('collapsed');
  }
}
