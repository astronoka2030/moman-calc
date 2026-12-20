let configData = {};
let techBonusData = [];
let daysData = [];
let activeDay = 1;
let showAllDays = false;

const BONUS_TWO_LINE_LABELS = {
  b_resource: { name: '領地資源生産', scroll: '善政の巻' },
  b_toramoku: { name: '虎杢', scroll: '神行の巻' },
  b_ship: { name: '船団派遣', scroll: '蓄財の巻' },
  b_land: { name: '土地獲得', scroll: '雄図の巻' },
  b_kokando: { name: '知己好感度', scroll: '情義の巻' },
  b_shosho: { name: '通商緊急詔書', scroll: '文心の巻' },
  b_advisor: { name: '顧問選抜', scroll: '義集い巻' },
  b_stamina: { name: '遠征スタミナ', scroll: '威徳の巻' },
  b_research: { name: '研究・精研・技巧', scroll: '匠心の巻' }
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
    const daysContainer = document.getElementById('days-container');
    if (daysContainer) {
      daysContainer.innerHTML = `<div style="background:#fee2e2;color:#991b1b;padding:12px;border-radius:10px;font-size:0.86rem;">データの読み込みに失敗しました: ${err.message}</div>`;
    }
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

function showNoteModal(title, text) {
  const modal = document.getElementById('note-modal');
  const t = document.getElementById('note-modal-title');
  const b = document.getElementById('note-modal-body');
  if (modal && t && b) {
    t.innerText = title || 'ℹ️ 補足・メモ';
    b.innerText = text || '';
    modal.style.display = 'flex';
  }
}

function closeNoteModal() {
  const modal = document.getElementById('note-modal');
  if (modal) {
    modal.style.display = 'none';
  }
}

function escAttr(str) {
  return String(str || '').replace(/&/g, '&amp;').replace(/'/g, '&#39;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function bonusBadgeHtml(techKey) {
  if (!techKey) return '';
  const info = BONUS_TWO_LINE_LABELS[techKey];
  const label = info ? info.scroll : 'ボーナス';
  return `<span class="bonus-badge" title="技巧ボーナス対象：${escAttr(info ? info.name : '')}">✨ ${label}</span>`;
}

function openNoteFromBtn(btn, event) {
  if (event) event.stopPropagation();
  const title = btn.getAttribute('data-note-title') || 'ℹ️ 補足・メモ';
  const text = btn.getAttribute('data-note-text') || '';
  showNoteModal(title, text);
}

function actionBtnsHtml(item) {
  let btns = '';
  if (item.note) {
    btns += `<button type="button" class="note-btn" data-note-title="${escAttr(item.label)}" data-note-text="${escAttr(item.note)}" onclick="openNoteFromBtn(this, event)">ℹ️ ヒント</button>`;
  }
  if (item.help_img) {
    btns += `<button type="button" class="help-btn" onclick="event.stopPropagation(); showModal('${escAttr(item.help_img)}')">💡 場所</button>`;
  }
  return btns ? `<div class="btn-group">${btns}</div>` : '';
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
  const isFixed = ['fixed_ship', 'fixed_simple', 'd3_resource_fixed'].includes(item.type);
  const spanClass = (isFixed || extraClass === 'span-2') ? 'span-2' : '';

  let html = `<div class="item-row ${spanClass} is-empty" id="row_${item.id}" data-has-input="${isFixed ? 'false' : 'true'}" data-filled="false">`;
  html += `
    <div class="label-container">
      <div class="label-main">
        <label for="${item.id}">${item.label}</label>
        ${bonusBadgeHtml(item.tech_key)}
      </div>
      ${actionBtnsHtml(item)}
    </div>
  `;

  if (isFixed) {
    html += `<div class="sub-preview" id="${item.id}_disp"></div>`;
  } else {
    html += `<input type="text" id="${item.id}" class="save-input" placeholder="${item.placeholder || ''}" value="${item.default_value || ''}" oninput="calc()">`;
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

      const info = BONUS_TWO_LINE_LABELS[item.id] || { name: item.name, scroll: '' };
      div.innerHTML = `
        <div class="bonus-label" title="${escAttr(item.name)}">
          <span class="bonus-name">${info.name}</span>
          ${info.scroll ? `<span class="bonus-scroll">${info.scroll}</span>` : ''}
        </div>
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

    let gridRows = '';

    // 1日目：盛唐夜市（大きい1枠）
    if (day.day === 1 && day.night_market) {
      const helpBtn = day.night_market.help_img
        ? `<button type="button" class="help-btn" onclick="event.stopPropagation(); showModal('${escAttr(day.night_market.help_img)}')">💡 場所</button>`
        : '';
      const sendenItem = (day.items || []).find(it => it.id === 'd1_senden');
      gridRows += `
        <div class="item-row span-2 is-empty" id="row_d1_night_group" data-has-input="true" data-filled="false">
          <div class="label-container">
            <div class="label-main"><label>盛唐夜市</label></div>
            ${helpBtn ? `<div class="btn-group">${helpBtn}</div>` : ''}
          </div>
          <div class="group-grid-2">
            <div class="group-field">
              <label for="d1_night_speed">来客人数 (人/時間)</label>
              <input type="text" id="d1_night_speed" class="save-input" placeholder="例: 2.67万" value="${day.night_market.default_speed || ''}" oninput="calc()">
            </div>
            <div class="group-field">
              <label for="d1_senden">宣伝札 (1枚=10分)</label>
              <input type="text" id="d1_senden" class="save-input" placeholder="${sendenItem?.placeholder || '枚数 (例: 100)'}" value="${sendenItem?.default_value || ''}" oninput="calc()">
              <div class="sub-preview" id="d1_senden-p"></div>
            </div>
          </div>
          <div class="group-grid-2">
            <div class="group-field">
              <label for="d1_night_72h">貯めた時間 (最大72時間)</label>
              <input type="text" id="d1_night_72h" class="save-input" placeholder="例: 72" value="${day.night_market.default_h72 || ''}" oninput="calc()">
              <div class="sub-preview" id="d1_night_72h-p"></div>
            </div>
            <div class="group-field">
              <label for="d1_night_22h">時間経過蓄積分 (最大22時間)</label>
              <input type="text" id="d1_night_22h" class="save-input" placeholder="例: 22" value="${day.night_market.default_h22 || ''}" oninput="calc()">
              <div class="sub-preview" id="d1_night_22h-p"></div>
            </div>
          </div>
        </div>
      `;
    }

    // 2日目：エジプト（大きい1枠：加工工場3列＋72時間MAX目安、貯めた時間欄は削除）
    if (day.day === 2) {
      const f1 = (day.items || []).find(i => i.id === 'd2_factory_1');
      const f2 = (day.items || []).find(i => i.id === 'd2_factory_2');
      const f3 = (day.items || []).find(i => i.id === 'd2_factory_3');
      const e22 = (day.items || []).find(i => i.id === 'd2_egypt_22h');
      const trib = (day.items || []).find(i => i.id === 'd2_trib');
      const ratio = (day.items || []).find(i => i.id === 'd2_sand_ratio');
      const sand = (day.items || []).find(i => i.id === 'd2_sand');

      const helpBtn = ratio?.help_img
        ? `<button type="button" class="help-btn" onclick="event.stopPropagation(); showModal('${escAttr(ratio.help_img)}')">💡 場所</button>`
        : '';
      const noteText = '※貢物3万以上は受取不可仕様のため、2.99万に調整して3日分貯めて受取→5.??万からさらに3日分貯める運用がMAX目安です。
※「時の砂」との二重計上を防ぐため、貯めた時間の入力欄は外し、上の72時間MAX目安を参考に時の砂を入力する形式にしています。';

      gridRows += `
        <div class="item-row span-2 is-empty" id="row_d2_egypt_group" data-has-input="true" data-filled="false">
          <div class="label-container">
            <div class="label-main"><label>エジプト</label></div>
            <div class="btn-group">
              <button type="button" class="note-btn" data-note-title="エジプトの注意点" data-note-text="${escAttr(noteText)}" onclick="openNoteFromBtn(this, event)">ℹ️ ヒント</button>
              ${helpBtn}
            </div>
          </div>
          <div class="factory-grid">
            <div class="factory-field">
              <label for="d2_factory_1">加工工場1号 (個/分)</label>
              <input type="text" id="d2_factory_1" class="save-input" placeholder="${f1?.placeholder || '例: 2.30'}" value="${f1?.default_value || ''}" oninput="calc()">
            </div>
            <div class="factory-field">
              <label for="d2_factory_2">加工工場2号 (個/分)</label>
              <input type="text" id="d2_factory_2" class="save-input" placeholder="${f2?.placeholder || '例: 2.10'}" value="${f2?.default_value || ''}" oninput="calc()">
            </div>
            <div class="factory-field">
              <label for="d2_factory_3">加工工場3号 (個/分)</label>
              <input type="text" id="d2_factory_3" class="save-input" placeholder="${f3?.placeholder || '例: 1.90'}" value="${f3?.default_value || ''}" oninput="calc()">
            </div>
          </div>
          <div class="egypt-max-guide" id="d2_egypt_72h_guide"></div>
          <div class="group-grid-2">
            <div class="group-field">
              <label for="d2_egypt_22h">時間経過蓄積分 (最大22時間)</label>
              <input type="text" id="d2_egypt_22h" class="save-input" placeholder="${e22?.placeholder || '例: 22'}" value="${e22?.default_value || ''}" oninput="calc()">
              <div class="sub-preview" id="d2_egypt_22h-p"></div>
            </div>
            <div class="group-field">
              <label for="d2_trib">貢物数 (100個=祈祷1回/25pt)</label>
              <input type="text" id="d2_trib" class="save-input" placeholder="${trib?.placeholder || '例: 60000'}" value="${trib?.default_value || ''}" oninput="calc()">
              <div class="sub-preview" id="d2_trib-p"></div>
            </div>
          </div>
          <div class="group-grid-2">
            <div class="group-field">
              <label for="d2_sand_ratio">時の砂1個あたりの貢物数</label>
              <input type="text" id="d2_sand_ratio" class="save-input" placeholder="${ratio?.placeholder || '例: 57'}" value="${ratio?.default_value || ''}" oninput="calc()">
            </div>
            <div class="group-field">
              <label for="d2_sand">時の砂</label>
              <input type="text" id="d2_sand" class="save-input" placeholder="${sand?.placeholder || '例: 2075'}" value="${sand?.default_value || ''}" oninput="calc()">
              <div class="sub-preview" id="d2_sand-p"></div>
            </div>
          </div>
        </div>
      `;
    }

    // 4日目：巡回まとめ（大きい1枠）
    if (day.day === 4) {
      const landVal = (day.items || []).find(i => i.id === 'd4_patrol_land_val');
      const patrolItem = (day.items || []).find(i => i.id === 'd4_patrol_item');
      const helpBtn = landVal?.help_img
        ? `<button type="button" class="help-btn" onclick="event.stopPropagation(); showModal('${escAttr(landVal.help_img)}')">💡 場所</button>`
        : '';
      gridRows += `
        <div class="item-row span-2 is-empty" id="row_d4_patrol_group" data-has-input="true" data-filled="false">
          <div class="label-container">
            <div class="label-main">
              <label>巡回（土地重視）</label>
              ${bonusBadgeHtml('b_land')}
            </div>
            ${helpBtn ? `<div class="btn-group">${helpBtn}</div>` : ''}
          </div>
          <div class="group-grid-2">
            <div class="group-field">
              <label for="d4_patrol_land_val">1回の土地獲得数</label>
              <input type="text" id="d4_patrol_land_val" class="save-input" placeholder="${landVal?.placeholder || '例: 2.24万'}" value="${landVal?.default_value || ''}" oninput="calc()">
            </div>
            <div class="group-field">
              <label for="d4_patrol_item">回復薬 (1個=巡回1回分)</label>
              <input type="text" id="d4_patrol_item" class="save-input" placeholder="${patrolItem?.placeholder || '例: 50'}" value="${patrolItem?.default_value || ''}" oninput="calc()">
              <div class="sub-preview" id="d4_patrol_item-p"></div>
            </div>
          </div>
        </div>
      `;
    }

    // 5日目：諸子百家（大きい1枠）
    if (day.day === 5 && day.kangaku_market) {
      const helpBtn = day.kangaku_market.help_img
        ? `<button type="button" class="help-btn" onclick="event.stopPropagation(); showModal('${escAttr(day.kangaku_market.help_img)}')">💡 場所</button>`
        : '';
      const cardPeople = (day.items || []).find(i => i.id === 'd5_kangaku_card_people');
      const cardItem = (day.items || []).find(i => i.id === 'd5_kangaku');
      gridRows += `
        <div class="item-row span-2 is-empty" id="row_d5_kangaku_group" data-has-input="true" data-filled="false">
          <div class="label-container">
            <div class="label-main"><label>諸子百家</label></div>
            ${helpBtn ? `<div class="btn-group">${helpBtn}</div>` : ''}
          </div>
          <div class="group-grid-3">
            <div class="group-field">
              <label for="d5_kangaku_speed">学習人数 (人/分)</label>
              <input type="text" id="d5_kangaku_speed" class="save-input" placeholder="例: 410" value="${day.kangaku_market.default_speed || ''}" oninput="calc()">
            </div>
            <div class="group-field">
              <label for="d5_kangaku_card_people">勧学札1枚あたり</label>
              <input type="text" id="d5_kangaku_card_people" class="save-input" placeholder="例: 410" value="${cardPeople?.default_value || '410'}" oninput="calc()">
              <div class="sub-preview" id="d5_kangaku_card_people-p"></div>
            </div>
            <div class="group-field">
              <label for="d5_kangaku">勧学札 (枚数)</label>
              <input type="text" id="d5_kangaku" class="save-input" placeholder="${cardItem?.placeholder || '例: 100'}" value="${cardItem?.default_value || ''}" oninput="calc()">
              <div class="sub-preview" id="d5_kangaku-p"></div>
            </div>
          </div>
          <div class="group-grid-2">
            <div class="group-field">
              <label for="d5_kangaku_72h">貯めた時間 (最大72時間)</label>
              <input type="text" id="d5_kangaku_72h" class="save-input" placeholder="例: 72" value="${day.kangaku_market.default_h72 || ''}" oninput="calc()">
              <div class="sub-preview" id="d5_kangaku_72h-p"></div>
            </div>
            <div class="group-field">
              <label for="d5_kangaku_22h">時間経過蓄積分 (最大22時間)</label>
              <input type="text" id="d5_kangaku_22h" class="save-input" placeholder="例: 22" value="${day.kangaku_market.default_h22 || ''}" oninput="calc()">
              <div class="sub-preview" id="d5_kangaku_22h-p"></div>
            </div>
          </div>
        </div>
      `;
    }

    // 6日目：富貴栄華（大きい1枠）
    if (day.day === 6) {
      const sp = (day.items || []).find(i => i.id === 'd6_fukuryo_speed');
      const hr = (day.items || []).find(i => i.id === 'd6_fukuryo_hours');
      const el = (day.items || []).find(i => i.id === 'd6_fukuryo_elapsed_h');
      const it = (day.items || []).find(i => i.id === 'd6_fukuryo');
      const helpBtn = sp?.help_img
        ? `<button type="button" class="help-btn" onclick="event.stopPropagation(); showModal('${escAttr(sp.help_img)}')">💡 場所</button>`
        : '';
      const noteBtn = sp?.note
        ? `<button type="button" class="note-btn" data-note-title="富貴栄華" data-note-text="${escAttr(sp.note)}" onclick="openNoteFromBtn(this, event)">ℹ️ ヒント</button>`
        : '';
      gridRows += `
        <div class="item-row span-2 is-empty" id="row_d6_fukuryo_group" data-has-input="true" data-filled="false">
          <div class="label-container">
            <div class="label-main"><label>富貴栄華</label></div>
            <div class="btn-group">${noteBtn}${helpBtn}</div>
          </div>
          <div class="group-grid-2">
            <div class="group-field">
              <label for="d6_fukuryo_speed">移動速度</label>
              <input type="text" id="d6_fukuryo_speed" class="save-input" placeholder="${sp?.placeholder || '例: 300'}" value="${sp?.default_value || ''}" oninput="calc()">
            </div>
            <div class="group-field">
              <label for="d6_fukuryo">茯苓餅 (1個=30分間)</label>
              <input type="text" id="d6_fukuryo" class="save-input" placeholder="${it?.placeholder || '例: 370'}" value="${it?.default_value || ''}" oninput="calc()">
              <div class="sub-preview" id="d6_fukuryo-p"></div>
            </div>
          </div>
          <div class="group-grid-2">
            <div class="group-field">
              <label for="d6_fukuryo_hours">貯めた時間 (最大200時間)</label>
              <input type="text" id="d6_fukuryo_hours" class="save-input" placeholder="${hr?.placeholder || '例: 200'}" value="${hr?.default_value || ''}" oninput="calc()">
              <div class="sub-preview" id="d6_fukuryo_hours-p"></div>
            </div>
            <div class="group-field">
              <label for="d6_fukuryo_elapsed_h">時間経過蓄積分 (最大22時間)</label>
              <input type="text" id="d6_fukuryo_elapsed_h" class="save-input" placeholder="${el?.placeholder || '例: 22'}" value="${el?.default_value || ''}" oninput="calc()">
              <div class="sub-preview" id="d6_fukuryo_elapsed_h-p"></div>
            </div>
          </div>
        </div>
      `;
    }

    const handledIds = new Set([
      'd1_senden',
      'd2_factory_1', 'd2_factory_2', 'd2_factory_3', 'd2_egypt_72h', 'd2_egypt_22h', 'd2_egypt_time_summary', 'd2_trib', 'd2_sand_ratio', 'd2_sand',
      'd4_patrol_land_val', 'd4_patrol_item',
      'd5_kangaku_card_people', 'd5_kangaku',
      'd6_fukuryo_speed', 'd6_fukuryo_hours', 'd6_fukuryo_elapsed_h', 'd6_fukuryo'
    ]);

    const chikiIds = new Set(['d1_flower', 'd1_kanzashi', 'd1_gyoku', 'd6_flower', 'd6_kanzashi', 'd6_gyoku']);
    const chikiItems = day.items ? day.items.filter(item => chikiIds.has(item.id)) : [];
    let chikiRendered = false;

    if (day.items) {
      day.items.forEach(item => {
        if (handledIds.has(item.id)) return;

        if (chikiItems.length === 3 && chikiIds.has(item.id)) {
          if (!chikiRendered) {
            chikiRendered = true;
            const shortNames = ['お花 (+1)', '簪 (+3)', '玉 (+10)'];
            const fieldsHtml = chikiItems.map((c, idx) => `
              <div class="group-field">
                <label for="${c.id}">${shortNames[idx] || c.label}</label>
                <input type="text" id="${c.id}" class="save-input" placeholder="${c.placeholder || '個数'}" value="${c.default_value || ''}" oninput="calc()">
                <div class="sub-preview" id="${c.id}-p"></div>
              </div>
            `).join('');
            gridRows += `
              <div class="item-row span-2 is-empty" id="row_d${day.day}_chiki_group" data-has-input="true" data-filled="false">
                <div class="label-container">
                  <div class="label-main">
                    <label>知己アイテム（3列）</label>
                    ${bonusBadgeHtml('b_kokando')}
                  </div>
                </div>
                <div class="group-grid-3">${fieldsHtml}</div>
              </div>
            `;
          }
          return;
        }

        gridRows += buildItemRowHtml(item);
      });
    }

    dayWrap.innerHTML = `
      <div class="day-title" onclick="toggleDay(this.parentElement)">
        <span>${day.title}</span>
        <span class="day-subtotal" id="d${day.day}_total_disp">0 pt</span>
      </div>
      <div class="day-card"><div class="items-grid">${gridRows}</div></div>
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
      if (input.id === 'd1_night_speed') input.value = '2.67';
      else if (input.id === 'd1_night_72h') input.value = '72';
      else if (input.id === 'd1_night_22h') input.value = '22';
      else if (input.id === 'd2_sand_ratio') input.value = '57';
      else if (input.id === 'd2_factory_1') input.value = '2.30';
      else if (input.id === 'd2_factory_2') input.value = '2.10';
      else if (input.id === 'd2_factory_3') input.value = '1.90';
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
      if (p72El) p72El.innerText = d1_h72 ? `${d1_h72}h ➔ ${pt72.toLocaleString(undefined, {maximumFractionDigits: 1})} pt` : '';

      const p22El = document.getElementById('d1_night_22h-p');
      if (p22El) p22El.innerText = d1_h22 ? `${d1_h22}h ➔ ${pt22.toLocaleString(undefined, {maximumFractionDigits: 1})} pt` : '';

      dayTotal += (pt72 + pt22);
    }

    // 2日目：エジプト72時間MAX目安＆時間経過蓄積分
    if (day.day === 2) {
      const r1 = parseNum(document.getElementById('d2_factory_1')?.value);
      const r2 = parseNum(document.getElementById('d2_factory_2')?.value);
      const r3 = parseNum(document.getElementById('d2_factory_3')?.value);
      const totalRatePerMin = r1 + r2 + r3;

      const trib72 = totalRatePerMin * 60 * 72;
      const prayers72 = Math.floor(trib72 / 100);
      const pt72 = prayers72 * 25;
      const guideEl = document.getElementById('d2_egypt_72h_guide');
      if (guideEl) {
        guideEl.innerHTML = `72時間MAX目安（合計 ${totalRatePerMin.toFixed(2)}個/分）：貢物 約${Math.floor(trib72).toLocaleString()}個（祈祷約${prayers72.toLocaleString()}回 / 約${pt72.toLocaleString()}pt）※下の「時の砂」入力の目安`;
      }

      const h22 = parseNum(document.getElementById('d2_egypt_22h')?.value);
      const trib22 = totalRatePerMin * 60 * h22;
      const prayers22 = Math.floor(trib22 / 100);
      const pt22 = prayers22 * 25;
      const p22El = document.getElementById('d2_egypt_22h-p');
      if (p22El) {
        p22El.innerHTML = h22 ? `貢物${Math.floor(trib22).toLocaleString()} (祈祷${prayers22.toLocaleString()}回) ➔ <span class="boost-pt">${pt22.toLocaleString()} pt</span>` : '';
      }
      dayTotal += pt22;
    }

    // 5日目：諸子百家経過計算
    if (day.kangaku_market) {
      const d5_speed = parseNum(document.getElementById('d5_kangaku_speed')?.value);
      const d5_h72 = parseNum(document.getElementById('d5_kangaku_72h')?.value);
      const d5_h22 = parseNum(document.getElementById('d5_kangaku_22h')?.value);

      const pt72 = d5_speed * 60 * d5_h72 * 0.01;
      const pt22 = d5_speed * 60 * d5_h22 * 0.01;

      const p72El = document.getElementById('d5_kangaku_72h-p');
      if (p72El) p72El.innerText = d5_h72 ? `${d5_h72}h ➔ ${pt72.toLocaleString(undefined, {maximumFractionDigits: 1})} pt` : '';

      const p22El = document.getElementById('d5_kangaku_22h-p');
      if (p22El) p22El.innerText = d5_h22 ? `${d5_h22}h ➔ ${pt22.toLocaleString(undefined, {maximumFractionDigits: 1})} pt` : '';

      dayTotal += (pt72 + pt22);
    }

    if (day.items) {
      day.items.forEach(item => {
        if (['d2_factory_rate', 'd2_egypt_time_summary'].includes(item.type)) return;

        const mult = item.tech_key ? getMult(item.tech_key) : 1;
        let itemPt = 0;

        if (item.type === 'senden') {
          const d1_speed = parseNum(document.getElementById('d1_night_speed')?.value);
          const sendenN = parseNum(document.getElementById(item.id)?.value);
          itemPt = sendenN * ((d1_speed / 10000) / 6) * 100;
          const pEl = document.getElementById(`${item.id}-p`);
          if (pEl) pEl.innerText = sendenN ? `${sendenN.toLocaleString()}枚 ➔ ${itemPt.toLocaleString(undefined, {maximumFractionDigits: 1})} pt` : '';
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
            pEl.innerText = hoursVal ? `約${trips.toFixed(1)}回 / ${Math.floor(totalDist).toLocaleString()}里 ➔ ${itemPt.toLocaleString(undefined, {maximumFractionDigits: 1})} pt` : '';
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
            pEl.innerText = elapsedH ? `+${chargeH}h分 (約${trips.toFixed(1)}回) ➔ ${itemPt.toLocaleString(undefined, {maximumFractionDigits: 1})} pt` : '';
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
            pEl.innerText = itemN ? `約${trips.toFixed(1)}回 / ${Math.floor(totalDist).toLocaleString()}里 ➔ ${itemPt.toLocaleString(undefined, {maximumFractionDigits: 1})} pt` : '';
          }
        }
        else if (item.type === 'patrol_item') {
          const itemN = parseNum(document.getElementById(item.id)?.value);
          const kokandoPtPerTimes = 20.8 * mult;
          itemPt = itemN * kokandoPtPerTimes;

          const pEl = document.getElementById(`${item.id}-p`);
          if (pEl) pEl.innerText = itemN ? `巡回${itemN.toLocaleString()}回分 ➔ ${itemPt.toLocaleString(undefined, {maximumFractionDigits: 1})} pt (期待値)` : '';
        }
        else if (item.type === 'd4_patrol_item') {
          const itemN = parseNum(document.getElementById(item.id)?.value);
          const rawLandVal = parseNum(document.getElementById('d4_patrol_land_val')?.value);
          const landValInMan = rawLandVal / 10000;
          const landPtPerTimes = landValInMan * 5 * mult;
          const dropItemPt = 4.467;
          itemPt = itemN * (landPtPerTimes + dropItemPt);

          const pEl = document.getElementById(`${item.id}-p`);
          if (pEl) pEl.innerText = itemN ? `巡回${itemN.toLocaleString()}回分 ➔ ${itemPt.toLocaleString(undefined, {maximumFractionDigits: 1})} pt (期待値)` : '';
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
          if (pEl) pEl.innerText = num ? `貢物${tribTotal.toLocaleString()}個 (祈祷${count.toLocaleString()}回) ➔ ${itemPt.toLocaleString(undefined, {maximumFractionDigits: 1})} pt` : '';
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
          if (el) el.innerText = `${Math.floor(itemPt).toLocaleString()} pt 固定`;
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
              el.innerHTML = `基本: ${basePt.toLocaleString()} ➔ <span class="boost-pt">${itemPt.toLocaleString(undefined, {maximumFractionDigits: 1})} pt</span> (22時間÷10分×3pt)`;
            } else {
              el.innerHTML = `➔ <span class="boost-pt">${itemPt.toLocaleString(undefined, {maximumFractionDigits: 1})} pt</span> (22時間÷10分×3pt)`;
            }
          }
        }
        else {
          const num = parseNum(document.getElementById(item.id)?.value);
          itemPt = num * item.unit_pt * mult;

          const pEl = document.getElementById(`${item.id}-p`);
          if (pEl) {
            if (num) {
              pEl.innerHTML = `<span class="boost-pt">${itemPt.toLocaleString(undefined, {maximumFractionDigits: 1})} pt</span>`;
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
