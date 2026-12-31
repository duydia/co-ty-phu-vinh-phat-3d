// Main controller for 3D Three.js Cờ Tỷ Phú Vĩnh Phát – Bản Hugo
import {
  GROUPS,
  BOARD,
  BILLS,
  CHANCE_CARDS,
  CHEST_CARDS,
  PLAYER_PALETTE,
  breakdownCash
} from './data.js';
import { Monopoly3DScene } from './scene3d.js';
import {
  toggleSound,
  sfxCash,
  sfxPay,
  sfxJail,
  sfxCard
} from './audio.js';

// =========================================================================
// 1. GAME STATE
// =========================================================================
const G = {
  mode: 'childhood', // 'childhood' | 'classic' | 'fast'
  players: [],
  turn: 0,
  round: 1,
  phase: 'roll', // 'roll' | 'moving' | 'decision' | 'endTurn' | 'debt' | 'gameOver'
  doublesCount: 0,
  lastRoll: [1, 1],
  rolledDouble: false,
  props: {},
  housesLeft: 32,
  hotelsLeft: 12,
  chanceDeck: [],
  chestDeck: [],
  pendingDebt: null,
  pendingBuySq: null,
  pendingTaxSq: null,
  lastCardRentMod: null,
  aiTimer: null
};

let scene3d = null;
let modalClosable = true;
let currentDeedFilter = 'all';
let allDeedsFlipped = false;

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function fmt$(n) {
  return '$' + Number(n).toLocaleString('en-US');
}

function currentPlayer() {
  return G.players[G.turn];
}

function activePlayers() {
  return G.players.filter(p => !p.bankrupt);
}

function housesNeededForHotel() {
  return G.mode === 'classic' ? 4 : 3;
}

function ownsFullGroup(playerId, groupKey) {
  return BOARD.filter(s => s.group === groupKey).every(s => G.props[s.id].owner === playerId);
}

function groupHasAnyMortgaged(groupKey) {
  return BOARD.filter(s => s.group === groupKey).some(s => G.props[s.id].mortgaged);
}

function computeNetWorth(playerId) {
  const pl = G.players[playerId];
  let total = pl.cash;
  for (const [id, st] of Object.entries(G.props)) {
    if (st.owner === playerId) {
      const sq = BOARD[Number(id)];
      total += st.mortgaged ? sq.mortgage : sq.price;
      if (st.houses > 0) {
        const count = st.houses === 5 ? housesNeededForHotel() + 1 : st.houses;
        total += count * sq.houseCost;
      }
    }
  }
  return total;
}

function computeRent(sq, diceSum, mod = null) {
  const st = G.props[sq.id];
  if (!st || st.owner === null || st.mortgaged) return 0;
  const ownerId = st.owner;
  if (sq.type === 'prop') {
    if (st.houses === 0) {
      return ownsFullGroup(ownerId, sq.group) ? sq.rents[0] * 2 : sq.rents[0];
    }
    return sq.rents[st.houses];
  }
  if (sq.type === 'bus') {
    const count = BOARD.filter(s => s.type === 'bus' && G.props[s.id].owner === ownerId && !G.props[s.id].mortgaged).length;
    const base = [0, 25, 50, 100, 200][Math.max(1, count)];
    return mod === 'doubleBus' ? base * 2 : base;
  }
  if (sq.type === 'util') {
    const count = BOARD.filter(s => s.type === 'util' && G.props[s.id].owner === ownerId && !G.props[s.id].mortgaged).length;
    const mult = (mod === 'tenUtil' || count >= 2) ? 10 : 4;
    return diceSum * mult;
  }
  return 0;
}

// =========================================================================
// 2. HTML CARDS & BILLS RENDERERS (USED IN MODALS & REFERENCE DRAWERS)
// =========================================================================

function renderBillHTML(bill, countBadge = null) {
  return `
    <div class="vp-bill" style="background:${bill.outer}; color:${bill.ink};">
      <div class="vp-bill-inner" style="background-color:${bill.inner};">
        <span class="vp-bill-corner vp-bill-tl"></span>
        <span class="vp-bill-corner vp-bill-tr"></span>
        <span class="vp-bill-corner vp-bill-bl"></span>
        <span class="vp-bill-corner vp-bill-br"></span>
        <div class="vp-bill-top">
          <span>VP VĨNH PHÁT</span>
          <span>$${bill.value}</span>
        </div>
        <div class="vp-bill-title">CỜ TỶ PHÚ<span class="vp-bang">!</span></div>
        <div class="vp-bill-val">${bill.value}</div>
        ${countBadge !== null ? `<span class="vp-bill-count">×${countBadge}</span>` : ''}
      </div>
    </div>
  `;
}

function renderDeedCardHTML(sq, flipped = false, ownerInfo = null) {
  const grp = GROUPS[sq.group];
  let frontBody = '';

  if (sq.type === 'prop') {
    frontBody = `
      <div class="deed-banner" style="background:${grp.color}; color:${grp.text};">
        <span class="deed-num">${sq.deedNo}</span>
        <div class="deed-name">${sq.name}</div>
      </div>
      <div class="deed-rows">
        <div class="deed-row deed-row-head"><span>Giá mua đất</span><span>$${sq.price}</span></div>
        <div class="deed-row"><span>Tiền thuê đất trống</span><strong>$${sq.rents[0]}</strong></div>
        <div class="deed-row deed-row-green"><span>Khi đủ bộ cùng màu</span><strong>$${sq.rents[0] * 2}</strong></div>
        <div class="deed-row"><span>Có 1 nhà</span><span>$${sq.rents[1]}</span></div>
        <div class="deed-row"><span>Có 2 nhà</span><span>$${sq.rents[2]}</span></div>
        <div class="deed-row"><span>Có 3 nhà</span><span>$${sq.rents[3]}</span></div>
        <div class="deed-row"><span>Có 4 nhà</span><span>$${sq.rents[4]}</span></div>
        <div class="deed-row deed-row-hotel"><span>Có 1 khách sạn</span><strong>$${sq.rents[5]}</strong></div>
        <div class="deed-row"><span>Giá xây 1 nhà</span><span>$${sq.houseCost}</span></div>
        <div class="deed-row"><span>Xây khách sạn</span><span>$${sq.houseCost} + 4 nhà</span></div>
        <div class="deed-row"><span>Giá cầm cố</span><span>$${sq.mortgage}</span></div>
      </div>
      <div class="deed-foot">Sở hữu trọn bộ cùng màu: tiền thuê đất trống tăng gấp đôi.</div>
    `;
  } else if (sq.type === 'bus') {
    frontBody = `
      <div class="deed-banner" style="background:#1f2937; color:#ffffff;">
        <span class="deed-num">${sq.deedNo}</span>
        <div class="deed-name">${sq.name}</div>
      </div>
      <div class="deed-rows">
        <div class="deed-icon">🚌</div>
        <div class="deed-row deed-row-head"><span>Giá mua bến xe</span><span>$${sq.price}</span></div>
        <div class="deed-row"><span>Sở hữu 1 bến xe</span><strong>$25</strong></div>
        <div class="deed-row"><span>Sở hữu 2 bến xe</span><strong>$50</strong></div>
        <div class="deed-row"><span>Sở hữu 3 bến xe</span><strong>$100</strong></div>
        <div class="deed-row deed-row-hotel"><span>Sở hữu đủ 4 bến xe</span><strong>$200</strong></div>
        <div class="deed-row"><span>Giá cầm cố</span><span>$${sq.mortgage}</span></div>
      </div>
      <div class="deed-foot">Thẻ Cơ Hội đến bến xe gần nhất: trả gấp đôi giá thuê.</div>
    `;
  } else if (sq.type === 'util') {
    frontBody = `
      <div class="deed-banner" style="background:#374151; color:#fef08a;">
        <span class="deed-num">${sq.deedNo}</span>
        <div class="deed-name">${sq.name}</div>
      </div>
      <div class="deed-rows">
        <div class="deed-icon">${sq.icon === 'bulb' ? '💡' : '🚰'}</div>
        <div class="deed-row deed-row-head"><span>Giá mua (chuẩn)</span><span>$${sq.price}</span></div>
        <div class="deed-note-box">Mặt bàn in <strong>$${sq.printedPrice}</strong>, mặt sau Bằng Khoán in cầm cố <strong>$${sq.mortgage}</strong> (giá gốc $150).</div>
        <div class="deed-util-text">
          • Có <strong>1 công ty</strong>: 4× xúc xắc.<br/>
          • Có <strong>2 công ty</strong>: 10× xúc xắc.
        </div>
        <div class="deed-row"><span>Giá cầm cố</span><span>$${sq.mortgage}</span></div>
      </div>
      <div class="deed-foot">Công ty Tiện Ích TP.HCM • Vĩnh Phát</div>
    `;
  }

  const ownerBadge = ownerInfo
    ? `<div class="deed-owner-badge" style="background:${ownerInfo.bg};color:${ownerInfo.color};">${ownerInfo.text}</div>`
    : '';

  return `
    <div class="deed-scene ${flipped ? 'flipped' : ''}" onclick="this.classList.toggle('flipped')">
      <div class="deed-card-inner">
        <div class="deed-face deed-front">
          ${frontBody}
          ${ownerBadge}
        </div>
        <div class="deed-face deed-back">
          <div class="deed-back-title">${sq.name}</div>
          <div class="deed-back-mid">
            <div class="deed-dot">•</div>
            <div class="deed-back-amt">Đã cầm cố<br/>với $${sq.mortgage}</div>
            <div class="deed-back-sub">(Chuộc lại: $${Math.ceil(sq.mortgage * 1.1)} gồm 10% lãi)</div>
            <div class="deed-dot">•</div>
          </div>
          <div class="deed-back-foot">Khi đất đã cầm cố<br/>phải lật mặt này của bằng khoán lên</div>
        </div>
      </div>
    </div>
  `;
}

// =========================================================================
// 3. PROPERTY BUILDING / MORTGAGE ACTIONS
// =========================================================================

function canBuildOn(playerId, sqId) {
  const sq = BOARD[sqId];
  if (!sq || sq.type !== 'prop') return { ok: false, reason: 'Không phải đất xây nhà' };
  const st = G.props[sqId];
  const pl = G.players[playerId];
  if (st.owner !== playerId) return { ok: false, reason: 'Chưa sở hữu' };
  if (st.mortgaged) return { ok: false, reason: 'Đang cầm cố' };
  if (st.houses >= 5) return { ok: false, reason: 'Đã có Khách Sạn' };
  if (pl.cash < sq.houseCost) return { ok: false, reason: `Cần ${fmt$(sq.houseCost)}` };

  const needed = housesNeededForHotel();
  const willBeHotel = st.houses === needed;
  if (willBeHotel && G.hotelsLeft <= 0) return { ok: false, reason: 'Hết Khách Sạn' };
  if (!willBeHotel && G.housesLeft <= 0) return { ok: false, reason: 'Hết Nhà' };

  if (G.mode === 'classic' || G.mode === 'fast') {
    if (!ownsFullGroup(playerId, sq.group)) return { ok: false, reason: 'Cần đủ bộ màu' };
    if (groupHasAnyMortgaged(sq.group)) return { ok: false, reason: 'Có ô cùng màu cầm cố' };
    const minH = Math.min(...BOARD.filter(s => s.group === sq.group).map(s => G.props[s.id].houses));
    if (st.houses > minH) return { ok: false, reason: 'Phải xây đều nhóm màu' };
  }
  return { ok: true, willBeHotel, cost: sq.houseCost };
}

function buildOn(playerId, sqId) {
  const check = canBuildOn(playerId, sqId);
  if (!check.ok) return false;
  const sq = BOARD[sqId];
  const st = G.props[sqId];
  const pl = G.players[playerId];
  pl.cash -= sq.houseCost;
  if (check.willBeHotel) {
    G.housesLeft += st.houses;
    G.hotelsLeft -= 1;
    st.houses = 5;
    addLog(`🏨 <strong>${pl.name}</strong> xây <strong>Khách Sạn 3D</strong> tại <strong>${sq.name}</strong> (-${fmt$(sq.houseCost)}).`);
  } else {
    G.housesLeft -= 1;
    st.houses += 1;
    addLog(`🏠 <strong>${pl.name}</strong> xây nhà thứ ${st.houses} tại <strong>${sq.name}</strong> (-${fmt$(sq.houseCost)}).`);
  }
  renderAll();
  return true;
}

function canSellHouseOn(playerId, sqId) {
  const sq = BOARD[sqId];
  const st = G.props[sqId];
  if (!sq || sq.type !== 'prop' || st.owner !== playerId || st.houses <= 0) return false;
  if (G.mode === 'classic' || G.mode === 'fast') {
    const maxH = Math.max(...BOARD.filter(s => s.group === sq.group).map(s => G.props[s.id].houses));
    if (st.houses < maxH) return false;
  }
  return true;
}

function sellHouseOn(playerId, sqId) {
  if (!canSellHouseOn(playerId, sqId)) return false;
  const sq = BOARD[sqId];
  const st = G.props[sqId];
  const pl = G.players[playerId];
  const refund = Math.floor(sq.houseCost / 2);
  if (st.houses === 5) {
    G.hotelsLeft += 1;
    const used = Math.min(G.housesLeft, housesNeededForHotel());
    G.housesLeft -= used;
    st.houses = used;
  } else {
    G.housesLeft += 1;
    st.houses -= 1;
  }
  pl.cash += refund;
  addLog(`🔨 <strong>${pl.name}</strong> bán công trình tại <strong>${sq.name}</strong> (+${fmt$(refund)}).`);
  sfxCash();
  checkPendingDebtSatisfied();
  renderAll();
  return true;
}

function canMortgage(playerId, sqId) {
  const sq = BOARD[sqId];
  const st = G.props[sqId];
  if (!st || st.owner !== playerId || st.mortgaged) return false;
  if (sq.type === 'prop') {
    if (G.mode === 'classic' || G.mode === 'fast') {
      if (BOARD.filter(s => s.group === sq.group).some(s => G.props[s.id].houses > 0)) return false;
    } else if (st.houses > 0) return false;
  }
  return true;
}

function mortgageProp(playerId, sqId) {
  if (!canMortgage(playerId, sqId)) return false;
  const sq = BOARD[sqId];
  G.props[sqId].mortgaged = true;
  G.players[playerId].cash += sq.mortgage;
  addLog(`📄 <strong>${G.players[playerId].name}</strong> cầm cố <strong>${sq.name}</strong> (+${fmt$(sq.mortgage)}).`);
  sfxCash();
  checkPendingDebtSatisfied();
  renderAll();
  return true;
}

function unmortgageProp(playerId, sqId) {
  const sq = BOARD[sqId];
  const st = G.props[sqId];
  const pl = G.players[playerId];
  if (!st || st.owner !== playerId || !st.mortgaged) return false;
  const cost = Math.ceil(sq.mortgage * 1.1);
  if (pl.cash < cost) return false;
  st.mortgaged = false;
  pl.cash -= cost;
  addLog(`✅ <strong>${pl.name}</strong> chuộc lại <strong>${sq.name}</strong> (-${fmt$(cost)}).`);
  sfxPay();
  renderAll();
  return true;
}

// =========================================================================
// 4. CORE TURN LOOP, 3D DICE, 3D HOPPING, CARDS & DEBT
// =========================================================================

function initGame(config) {
  clearTimeout(G.aiTimer);
  G.mode = config.mode || 'childhood';
  const startCash = config.startCash || 1500;
  G.players = config.players.map((p, idx) => ({
    id: idx,
    name: p.name,
    isAI: p.isAI,
    color: PLAYER_PALETTE[idx].color,
    bg: PLAYER_PALETTE[idx].bg,
    short: PLAYER_PALETTE[idx].short,
    pos: 0,
    cash: startCash,
    inJail: false,
    jailTurns: 0,
    jailFreeCards: [],
    bankrupt: false
  }));
  G.turn = 0;
  G.round = 1;
  G.phase = 'roll';
  G.doublesCount = 0;
  G.lastRoll = [1, 1];
  G.rolledDouble = false;
  G.housesLeft = 32;
  G.hotelsLeft = 12;
  G.pendingDebt = null;
  G.pendingBuySq = null;
  G.pendingTaxSq = null;
  G.lastCardRentMod = null;

  G.props = {};
  BOARD.forEach(sq => {
    if (sq.type === 'prop' || sq.type === 'bus' || sq.type === 'util') {
      G.props[sq.id] = { owner: null, houses: 0, mortgaged: false };
    }
  });
  G.chanceDeck = shuffle(CHANCE_CARDS.map((_, i) => i));
  G.chestDeck = shuffle(CHEST_CARDS.map((_, i) => i));

  document.getElementById('game-log').innerHTML = '';

  if (G.mode === 'fast') {
    const ids = shuffle(Object.keys(G.props).map(Number));
    G.players.forEach(pl => {
      const picked = ids.splice(0, 3);
      picked.forEach(id => { G.props[id].owner = pl.id; });
      addLog(`🎁 <strong>${pl.name}</strong> nhận sẵn 3 Bằng Khoán: ${picked.map(i => BOARD[i].name).join(', ')}.`);
    });
  }

  scene3d.setupPlayers(G.players);

  const modeNames = { childhood: 'Luật Tuổi Thơ VN', classic: 'Luật Chuẩn Monopoly', fast: 'Ván Cờ Nhanh' };
  document.getElementById('mode-pill').textContent = modeNames[G.mode];
  addLog(`🎲 Bắt đầu ván 3D <strong>Cờ Tỷ Phú Vĩnh Phát</strong> (${modeNames[G.mode]}) – Vốn khởi đầu <strong>${fmt$(startCash)}</strong>.`);
  renderAll();
  scheduleAIIfNeeded();
}

function addLog(html) {
  const el = document.getElementById('game-log');
  const div = document.createElement('div');
  div.className = 'log-item';
  div.innerHTML = html;
  el.prepend(div);
}

function chargePlayer(debtorId, creditorId, amount, reason, onPaid, customLog = null) {
  const debtor = G.players[debtorId];
  if (amount <= 0) { if (onPaid) onPaid(); return; }
  if (debtor.cash >= amount) {
    debtor.cash -= amount;
    if (customLog) addLog(customLog);
    else if (creditorId !== null) {
      G.players[creditorId].cash += amount;
      addLog(`💸 <strong>${debtor.name}</strong> trả <strong>${fmt$(amount)}</strong> cho <strong>${G.players[creditorId].name}</strong> (${reason}).`);
    } else {
      addLog(`💸 <strong>${debtor.name}</strong> nộp <strong>${fmt$(amount)}</strong> cho Ngân Hàng (${reason}).`);
    }
    sfxPay();
    renderAll();
    if (onPaid) onPaid();
    return;
  }

  if (debtor.isAI) {
    aiRaiseFunds(debtorId, amount);
    if (debtor.cash >= amount) chargePlayer(debtorId, creditorId, amount, reason, onPaid, customLog);
    else declareBankruptcy(debtorId, creditorId, reason);
    return;
  }

  G.pendingDebt = { debtorId, creditorId, amount, reason, onPaid, customLog };
  G.phase = 'debt';
  addLog(`⚠️ <strong>${debtor.name}</strong> thiếu tiền (cần ${fmt$(amount)} cho ${reason}). Hãy bán nhà hoặc cầm cố đất!`);
  renderAll();
}

function checkPendingDebtSatisfied() {
  if (!G.pendingDebt) return;
  const d = G.pendingDebt;
  if (G.players[d.debtorId].cash >= d.amount) {
    G.pendingDebt = null;
    chargePlayer(d.debtorId, d.creditorId, d.amount, d.reason, d.onPaid, d.customLog);
  }
}

function aiRaiseFunds(playerId, targetAmount) {
  const pl = G.players[playerId];
  let guard = 0;
  while (pl.cash < targetAmount && guard++ < 60) {
    const sellable = Object.keys(G.props).map(Number).filter(id => canSellHouseOn(playerId, id));
    if (!sellable.length) break;
    sellable.sort((a, b) => BOARD[a].price - BOARD[b].price);
    sellHouseOn(playerId, sellable[0]);
  }
  guard = 0;
  while (pl.cash < targetAmount && guard++ < 40) {
    const mortg = Object.keys(G.props).map(Number).filter(id => canMortgage(playerId, id));
    if (!mortg.length) break;
    mortg.sort((a, b) => BOARD[a].mortgage - BOARD[b].mortgage);
    mortgageProp(playerId, mortg[0]);
  }
}

function declareBankruptcy(debtorId, creditorId, reason) {
  const debtor = G.players[debtorId];
  debtor.bankrupt = true;
  G.pendingDebt = null;

  for (const [id, st] of Object.entries(G.props)) {
    if (st.owner === debtorId) {
      const sq = BOARD[Number(id)];
      if (st.houses > 0) {
        if (st.houses === 5) G.hotelsLeft += 1;
        else G.housesLeft += st.houses;
        debtor.cash += Math.floor(sq.houseCost / 2) * (st.houses === 5 ? housesNeededForHotel() + 1 : st.houses);
        st.houses = 0;
      }
      if (creditorId !== null) st.owner = creditorId;
      else { st.owner = null; st.mortgaged = false; }
    }
  }

  if (creditorId !== null) {
    G.players[creditorId].cash += Math.max(0, debtor.cash);
    G.players[creditorId].jailFreeCards.push(...debtor.jailFreeCards);
  }
  debtor.cash = 0;
  debtor.jailFreeCards = [];

  addLog(`💥 <strong>${debtor.name}</strong> đã <strong>PHÁ SẢN</strong> (${reason})!`);
  sfxJail();

  const alive = activePlayers();
  if (alive.length <= 1 || G.mode === 'fast') {
    finishGame();
    return;
  }
  if (G.turn === debtorId) nextTurn(true);
  else renderAll();
}

function finishGame() {
  G.phase = 'gameOver';
  clearTimeout(G.aiTimer);
  const ranked = G.players.slice().sort((a, b) => {
    if (a.bankrupt !== b.bankrupt) return a.bankrupt ? 1 : -1;
    return computeNetWorth(b.id) - computeNetWorth(a.id);
  });
  const w = ranked[0];
  addLog(`🏆 <strong>${w.name}</strong> giành chiến thắng TỶ PHÚ với tổng tài sản <strong>${fmt$(computeNetWorth(w.id))}</strong>!`);
  sfxCash();
  renderAll();

  showModal(
    '🏆 Vinh Danh Tỷ Phú 3D!',
    `
      <div class="win-box">
        <div class="win-crown">👑</div>
        <div class="win-name" style="color:${w.color};">${w.name}</div>
        <div class="win-sub">Tổng tài sản: <strong>${fmt$(computeNetWorth(w.id))}</strong></div>
        <div class="win-list">
          ${ranked.map((p, i) => `
            <div class="win-row">
              <span>#${i + 1} ${p.name} ${p.bankrupt ? '(Phá sản)' : ''}</span>
              <strong>${fmt$(computeNetWorth(p.id))}</strong>
            </div>
          `).join('')}
        </div>
      </div>
    `,
    `<button class="btn btn-primary" onclick="window._app.closeModal();window._app.openSetupModal();">Chơi Ván Mới</button>`
  );
}

function rollDiceAction() {
  if (G.phase !== 'roll') return;
  const pl = currentPlayer();
  if (pl.bankrupt) { nextTurn(true); return; }

  G.phase = 'moving';
  renderTurnPanel();

  const d1 = Math.floor(Math.random() * 6) + 1;
  const d2 = Math.floor(Math.random() * 6) + 1;
  const sum = d1 + d2;
  const isDouble = d1 === d2;
  G.lastRoll = [d1, d2];
  G.rolledDouble = isDouble;

  document.getElementById('dice-readout').innerHTML = `Đang tung xúc xắc 3D...`;

  scene3d.rollDice3D(d1, d2, () => {
    document.getElementById('dice-readout').innerHTML =
      `<span class="die-pill">${d1}</span> + <span class="die-pill">${d2}</span> = <strong>${sum}</strong>${isDouble ? ' <span class="double-tag">SỐ ĐÔI!</span>' : ''}`;

    if (pl.inJail) {
      handleJailRoll(pl, d1, d2, isDouble);
      return;
    }

    if (isDouble) {
      G.doublesCount += 1;
      if (G.doublesCount >= 3) {
        addLog(`🚔 <strong>${pl.name}</strong> tung số đôi 3 lần liên tiếp → <strong>Vào Tù!</strong>`);
        sendToJail(pl);
        return;
      }
    } else {
      G.doublesCount = 0;
    }

    addLog(`🎲 <strong>${pl.name}</strong> tung <strong>${d1} + ${d2} = ${sum}</strong>${isDouble ? ' (Số đôi!)' : ''}.`);
    animatePlayerMove(pl, sum);
  });
}

function handleJailRoll(pl, d1, d2, isDouble) {
  const sum = d1 + d2;
  if (isDouble) {
    pl.inJail = false;
    pl.jailTurns = 0;
    G.rolledDouble = false;
    addLog(`🔓 <strong>${pl.name}</strong> tung đôi (${d1}-${d2}) và <strong>Ra Tù miễn phí</strong>!`);
    animatePlayerMove(pl, sum);
  } else {
    pl.jailTurns += 1;
    if (pl.jailTurns >= 3) {
      addLog(`⚖️ <strong>${pl.name}</strong> hết 3 lượt tù, đóng phạt <strong>$50</strong> để ra tù.`);
      pl.inJail = false;
      pl.jailTurns = 0;
      chargePlayer(pl.id, null, 50, 'phạt ra tù lượt 3', () => animatePlayerMove(pl, sum));
    } else {
      addLog(`🔒 <strong>${pl.name}</strong> chưa ra đôi (lượt tù ${pl.jailTurns}/3).`);
      G.phase = 'endTurn';
      renderAll();
      scheduleAIIfNeeded();
    }
  }
}

function payJailFine() {
  const pl = currentPlayer();
  if (!pl.inJail || G.phase !== 'roll' || pl.cash < 50) return;
  pl.cash -= 50;
  pl.inJail = false;
  pl.jailTurns = 0;
  addLog(`💵 <strong>${pl.name}</strong> nộp phạt <strong>$50</strong> ra tù ngay.`);
  sfxPay();
  renderAll();
}

function useJailFreeCard() {
  const pl = currentPlayer();
  if (!pl.inJail || G.phase !== 'roll' || !pl.jailFreeCards.length) return;
  const dk = pl.jailFreeCards.pop();
  if (dk === 'chance') G.chanceDeck.push(8);
  else G.chestDeck.push(12);
  pl.inJail = false;
  pl.jailTurns = 0;
  addLog(`🕊️ <strong>${pl.name}</strong> dùng thẻ <strong>Tự Do Ra Tù</strong>!`);
  sfxCard();
  renderAll();
}

function sendToJail(pl) {
  pl.pos = 10;
  pl.inJail = true;
  pl.jailTurns = 0;
  G.rolledDouble = false;
  G.doublesCount = 0;
  G.phase = 'endTurn';
  sfxJail();
  renderAll();
  scheduleAIIfNeeded();
}

function animatePlayerMove(pl, steps) {
  scene3d.animatePawnSteps(
    pl.id,
    pl.pos,
    steps,
    G.players,
    () => {
      pl.cash += 200;
      addLog(`💰 <strong>${pl.name}</strong> đi qua ô <strong>BẮT ĐẦU</strong> → Lãnh lương <strong>+$200</strong>!`);
      sfxCash();
      renderPlayers();
    },
    () => {
      renderAll();
      resolveLanding(pl);
    }
  );
}

function moveDirectTo(pl, targetPos, passGoReward = true) {
  const steps = (targetPos - pl.pos + 40) % 40;
  if (steps === 0) {
    if (passGoReward && targetPos === 0) {
      pl.cash += 200;
      addLog(`💰 <strong>${pl.name}</strong> lãnh lương <strong>+$200</strong> tại ô BẮT ĐẦU.`);
      sfxCash();
    }
    resolveLanding(pl);
    return;
  }
  animatePlayerMove(pl, steps);
}

function resolveLanding(pl) {
  const sq = BOARD[pl.pos];
  const diceSum = G.lastRoll[0] + G.lastRoll[1];
  const rentMod = G.lastCardRentMod;
  G.lastCardRentMod = null;

  if (sq.type === 'go') { addLog(`🏁 <strong>${pl.name}</strong> dừng tại ô <strong>BẮT ĐẦU</strong>.`); finishStep(); return; }
  if (sq.type === 'jail') { addLog(`👀 <strong>${pl.name}</strong> ghé <strong>Thăm Tù</strong>.`); finishStep(); return; }
  if (sq.type === 'park') { addLog(`🚗 <strong>${pl.name}</strong> nghỉ tại <strong>Bãi Đậu Xe Miễn Phí</strong>.`); finishStep(); return; }
  if (sq.type === 'gojail') { addLog(`👮 <strong>${pl.name}</strong> bước vào ô <strong>VÀO TÙ</strong>!`); sendToJail(pl); return; }
  if (sq.type === 'chance') { drawCard(pl, 'chance'); return; }
  if (sq.type === 'chest') { drawCard(pl, 'chest'); return; }
  if (sq.type === 'tax') {
    if (sq.flexible && !pl.isAI) {
      G.pendingTaxSq = sq;
      G.phase = 'decision';
      renderAll();
      return;
    }
    const amt = sq.flexible ? Math.min(200, Math.round(computeNetWorth(pl.id) * 0.1)) : sq.amount;
    chargePlayer(pl.id, null, amt, sq.name, () => finishStep());
    return;
  }

  const st = G.props[sq.id];
  if (st.owner === null) {
    if (pl.isAI) {
      const owned = Object.values(G.props).filter(x => x.owner === pl.id).length;
      if (pl.cash >= sq.price + 120 || (pl.cash >= sq.price && owned < 3)) {
        buyProperty(pl.id, sq.id);
      } else {
        addLog(`⏭️ <strong>${pl.name}</strong> bỏ qua không mua <strong>${sq.name}</strong>.`);
      }
      finishStep();
    } else {
      G.pendingBuySq = sq;
      G.phase = 'decision';
      renderAll();
    }
    return;
  }
  if (st.owner === pl.id) {
    addLog(`🏡 <strong>${pl.name}</strong> ghé đất của mình: <strong>${sq.name}</strong>.`);
    finishStep();
    return;
  }
  if (st.mortgaged) {
    addLog(`📄 <strong>${sq.name}</strong> đang cầm cố → miễn tiền thuê!`);
    finishStep();
    return;
  }
  const rent = computeRent(sq, diceSum, rentMod);
  chargePlayer(pl.id, st.owner, rent, `tiền thuê ${sq.name}`, () => finishStep());
}

function buyProperty(playerId, sqId) {
  const pl = G.players[playerId];
  const sq = BOARD[sqId];
  if (pl.cash < sq.price) return false;
  pl.cash -= sq.price;
  G.props[sqId].owner = playerId;
  G.pendingBuySq = null;
  addLog(`🏷️ <strong>${pl.name}</strong> mua <strong>${sq.name}</strong> (${fmt$(sq.price)}).`);
  sfxCash();
  return true;
}

function humanBuyDecision(wantBuy) {
  const pl = currentPlayer();
  const sq = G.pendingBuySq;
  if (!sq) return;
  G.pendingBuySq = null;
  if (wantBuy) buyProperty(pl.id, sq.id);
  else addLog(`⏭️ <strong>${pl.name}</strong> từ chối mua <strong>${sq.name}</strong>.`);
  finishStep();
}

function humanTaxDecision(mode) {
  const pl = currentPlayer();
  const sq = G.pendingTaxSq;
  if (!sq) return;
  G.pendingTaxSq = null;
  const amt = mode === 'percent' ? Math.round(computeNetWorth(pl.id) * 0.1) : 200;
  chargePlayer(pl.id, null, amt, `${sq.name} (${mode === 'percent' ? '10%' : '$200'})`, () => finishStep());
}

function drawCard(pl, deckType) {
  sfxCard();
  const isChance = deckType === 'chance';
  scene3d.animateCardDraw(isChance);

  const deck = isChance ? G.chanceDeck : G.chestDeck;
  if (!deck.length) deck.push(...shuffle((isChance ? CHANCE_CARDS : CHEST_CARDS).map((_, i) => i)));
  const cardIdx = deck.shift();
  const card = isChance ? CHANCE_CARDS[cardIdx] : CHEST_CARDS[cardIdx];
  if (card.action !== 'jailFree') deck.push(cardIdx);

  addLog(`${isChance ? '🔴 <strong>Cơ Hội</strong>' : '🟡 <strong>Khí Vận</strong>'} #${card.no} (${pl.name}): <strong>${card.title}</strong> – ${card.desc}`);

  const executeCard = () => {
    if (card.action === 'gain') { pl.cash += card.amount; sfxCash(); finishStep(); }
    else if (card.action === 'pay') { chargePlayer(pl.id, null, card.amount, card.title, () => finishStep()); }
    else if (card.action === 'payEach') {
      const others = activePlayers().filter(o => o.id !== pl.id);
      const total = others.length * card.amount;
      chargePlayer(
        pl.id, null, total, card.title,
        () => { others.forEach(o => { o.cash += card.amount; }); finishStep(); },
        `💸 <strong>${pl.name}</strong> trả mỗi người chơi khác <strong>${fmt$(card.amount)}</strong> (tổng ${fmt$(total)} – ${card.title}).`
      );
    } else if (card.action === 'collectEach') {
      activePlayers().filter(o => o.id !== pl.id).forEach(o => {
        const paid = Math.min(o.cash, card.amount);
        o.cash -= paid;
        pl.cash += paid;
      });
      sfxCash();
      finishStep();
    } else if (card.action === 'repairs') {
      let h = 0, ht = 0;
      Object.values(G.props).forEach(st => {
        if (st.owner === pl.id && st.houses > 0) {
          if (st.houses === 5) ht += 1; else h += st.houses;
        }
      });
      const cost = h * card.house + ht * card.hotel;
      chargePlayer(pl.id, null, cost, `${card.title} (${h} nhà, ${ht} KS)`, () => finishStep());
    } else if (card.action === 'jail') { sendToJail(pl); }
    else if (card.action === 'jailFree') { pl.jailFreeCards.push(card.deck); finishStep(); }
    else if (card.action === 'back') { animatePlayerMove(pl, -card.steps); }
    else if (card.action === 'goto') { moveDirectTo(pl, card.target, true); }
    else if (card.action === 'nearestBus') {
      const target = [5, 15, 25, 35].find(b => b > pl.pos) ?? 5;
      G.lastCardRentMod = 'doubleBus';
      moveDirectTo(pl, target, true);
    } else if (card.action === 'nearestUtil') {
      const target = [12, 28].find(u => u > pl.pos) ?? 12;
      G.lastCardRentMod = 'tenUtil';
      G.lastRoll = [Math.floor(Math.random() * 6) + 1, Math.floor(Math.random() * 6) + 1];
      moveDirectTo(pl, target, true);
    }
  };

  if (pl.isAI) {
    setTimeout(executeCard, 720);
  } else {
    setTimeout(() => {
      const bg = isChance ? '#dc2626' : '#facc15';
      const fg = isChance ? '#ffffff' : '#18181b';
      const border = isChance ? '#7f1d1d' : '#a16207';
      showModal(
        isChance ? '🔴 Rút Thẻ Cơ Hội' : '🟡 Rút Thẻ Khí Vận',
        `
          <div class="drawn-card" style="background:${bg};color:${fg};border:3px solid ${border};">
            <div class="drawn-card-top"><span>${isChance ? 'CƠ HỘI' : 'KHÍ VẬN'}</span><span>#${card.no}</span></div>
            <div class="drawn-card-title">${card.title}</div>
            <div class="drawn-card-desc">${card.desc}</div>
          </div>
        `,
        `<button id="btn-accept-card" class="btn btn-primary">Thực hiện lệnh thẻ</button>`,
        false
      );
      document.getElementById('btn-accept-card').onclick = () => { closeModal(); executeCard(); };
    }, 480);
  }
}

function finishStep() {
  if (G.phase === 'gameOver' || G.phase === 'debt') return;
  const pl = currentPlayer();
  if (G.rolledDouble && !pl.inJail && !pl.bankrupt) {
    G.phase = 'roll';
    addLog(`✨ <strong>${pl.name}</strong> được tung thêm lượt nhờ số đôi!`);
  } else {
    G.phase = 'endTurn';
  }
  renderAll();
  scheduleAIIfNeeded();
}

function nextTurn(force = false) {
  if (!force && G.phase !== 'endTurn') return;
  G.doublesCount = 0;
  G.rolledDouble = false;
  G.pendingBuySq = null;
  G.pendingTaxSq = null;

  const n = G.players.length;
  let tries = 0;
  do {
    G.turn = (G.turn + 1) % n;
    if (G.turn === 0) G.round += 1;
    tries += 1;
  } while (G.players[G.turn].bankrupt && tries <= n);

  G.phase = 'roll';
  renderAll();
  scheduleAIIfNeeded();
}

function scheduleAIIfNeeded() {
  clearTimeout(G.aiTimer);
  if (G.phase === 'gameOver' || G.phase === 'moving' || G.phase === 'debt') return;
  const pl = currentPlayer();
  if (!pl || !pl.isAI || pl.bankrupt) return;

  G.aiTimer = setTimeout(() => {
    if (G.phase === 'roll') {
      if (pl.inJail) {
        if (pl.jailFreeCards.length) useJailFreeCard();
        else if (pl.cash >= 250 && Object.values(G.props).filter(x => x.owner === null).length > 8) payJailFine();
      }
      rollDiceAction();
    } else if (G.phase === 'endTurn') {
      aiSmartManage(pl.id);
      nextTurn();
    }
  }, 680);
}

function aiSmartManage(playerId) {
  const pl = G.players[playerId];
  Object.entries(G.props).forEach(([id, st]) => {
    if (st.owner === playerId && st.mortgaged) {
      const cost = Math.ceil(BOARD[Number(id)].mortgage * 1.1);
      if (pl.cash >= cost + 250) unmortgageProp(playerId, Number(id));
    }
  });
  for (let k = 0; k < 2; k++) {
    const buildable = Object.keys(G.props).map(Number).filter(id => {
      const c = canBuildOn(playerId, id);
      return c.ok && pl.cash >= c.cost + 220;
    });
    if (!buildable.length) break;
    buildable.sort((a, b) => BOARD[b].price - BOARD[a].price);
    buildOn(playerId, buildable[0]);
  }
}

// =========================================================================
// 5. HUD & MODAL RENDERING
// =========================================================================

function renderPlayers() {
  const el = document.getElementById('players-list');
  document.getElementById('round-badge').textContent = `Vòng ${G.round} • Kho: ${G.housesLeft} nhà, ${G.hotelsLeft} KS`;
  el.innerHTML = G.players.map(p => {
    const owned = Object.values(G.props).filter(st => st.owner === p.id).length;
    const isTurn = p.id === G.turn && !p.bankrupt;
    return `
      <div class="player-row ${isTurn ? 'is-turn' : ''} ${p.bankrupt ? 'is-bankrupt' : ''}">
        <div class="player-left">
          <span class="player-dot" style="background:${p.color};">${p.short}</span>
          <div class="player-meta">
            <div class="player-name">${p.name}${p.inJail ? ' <span class="jail-pill">Tù</span>' : ''}</div>
            <div class="player-sub">${BOARD[p.pos].name} • ${owned} đất</div>
          </div>
        </div>
        <div class="player-right">
          <div class="player-cash">${fmt$(p.cash)}</div>
          <div class="player-worth">TS ${fmt$(computeNetWorth(p.id))}</div>
        </div>
      </div>
    `;
  }).join('');
}

function renderTurnPanel() {
  const pl = currentPlayer();
  if (!pl) return;
  document.getElementById('cur-dot').style.background = pl.color;
  const suffix = pl.isAI && !pl.name.includes('Máy') ? ' (Máy)' : '';
  document.getElementById('cur-name').textContent = pl.name + suffix;
  document.getElementById('cur-cash').textContent = fmt$(pl.cash);

  const act = document.getElementById('action-area');
  if (G.phase === 'gameOver') {
    act.innerHTML = `<button class="btn btn-primary btn-block" onclick="window._app.openSetupModal()">Ván Đấu Kết Thúc – Chơi Ván Mới</button>`;
    return;
  }
  if (pl.isAI) {
    act.innerHTML = `<div class="ai-banner">🤖 ${pl.name} đang thao tác trên bàn cờ 3D...</div>`;
    return;
  }
  if (G.phase === 'moving') {
    act.innerHTML = `<div class="ai-banner">🎲 Đang tung xúc xắc &amp; di chuyển quân cờ 3D...</div>`;
    return;
  }
  if (G.phase === 'debt' && G.pendingDebt) {
    const d = G.pendingDebt;
    act.innerHTML = `
      <div class="debt-box">
        <div class="debt-title">Thiếu tiền! Cần ${fmt$(d.amount)} (${d.reason})</div>
        <div class="btn-row">
          <button class="btn btn-primary" onclick="window._app.openPortfolioModal()">Bán nhà / Cầm cố</button>
          <button class="btn btn-danger" onclick="window._app.declareBankruptcy(${d.debtorId}, ${d.creditorId === null ? 'null' : d.creditorId}, '${d.reason.replace(/'/g, '')}')">Phá sản</button>
        </div>
      </div>
    `;
    return;
  }
  if (G.phase === 'decision' && G.pendingBuySq) {
    const sq = G.pendingBuySq;
    const canAfford = pl.cash >= sq.price;
    act.innerHTML = `
      <div class="decision-box">
        <div class="decision-head"><span>Mua <strong>${sq.name}</strong>?</span><strong>${fmt$(sq.price)}</strong></div>
        <div class="btn-row">
          <button class="btn btn-success" ${canAfford ? '' : 'disabled'} onclick="window._app.humanBuyDecision(true)">Mua (${fmt$(sq.price)})</button>
          <button class="btn btn-secondary" onclick="window._app.humanBuyDecision(false)">Bỏ qua</button>
        </div>
      </div>
    `;
    return;
  }
  if (G.phase === 'decision' && G.pendingTaxSq) {
    const tenPct = Math.round(computeNetWorth(pl.id) * 0.1);
    act.innerHTML = `
      <div class="decision-box">
        <div class="decision-head"><span>Thuế Thu Nhập:</span></div>
        <div class="btn-row">
          <button class="btn btn-warn" onclick="window._app.humanTaxDecision('fixed')">Nộp $200</button>
          <button class="btn btn-warn" onclick="window._app.humanTaxDecision('percent')">Nộp 10% (${fmt$(tenPct)})</button>
        </div>
      </div>
    `;
    return;
  }
  if (G.phase === 'roll') {
    let jailRow = '';
    if (pl.inJail) {
      jailRow = `
        <div class="btn-row" style="margin-bottom:6px;">
          <button class="btn btn-warn" ${pl.cash >= 50 ? '' : 'disabled'} onclick="window._app.payJailFine()">Nộp $50 Ra Tù</button>
          <button class="btn btn-success" ${pl.jailFreeCards.length ? '' : 'disabled'} onclick="window._app.useJailFreeCard()">Dùng Thẻ (${pl.jailFreeCards.length})</button>
        </div>
      `;
    }
    act.innerHTML = `
      ${jailRow}
      <button class="btn btn-primary btn-block btn-lg" onclick="window._app.rollDiceAction()">
        🎲 ${pl.inJail ? `Thử tung đôi ra tù (${pl.jailTurns + 1}/3)` : 'Tung Xúc Xắc 3D'}
      </button>
    `;
    return;
  }
  if (G.phase === 'endTurn') {
    const sq = BOARD[pl.pos];
    let quickBuild = '';
    if (sq.type === 'prop') {
      const chk = canBuildOn(pl.id, sq.id);
      if (chk.ok) {
        quickBuild = `<button class="btn btn-success btn-block" style="margin-bottom:6px;" onclick="window._app.buildOn(${pl.id},${sq.id})">${chk.willBeHotel ? '🏨 Xây Khách Sạn 3D' : '🏠 Xây 1 Nhà 3D'} tại ${sq.name} (-${fmt$(chk.cost)})</button>`;
      }
    }
    act.innerHTML = `
      ${quickBuild}
      <button class="btn btn-primary btn-block" onclick="window._app.nextTurn()">Kết thúc lượt → Người kế tiếp</button>
    `;
  }
}

function renderAll() {
  scene3d.syncState(G.players, G.props, G.turn);
  renderPlayers();
  renderTurnPanel();
}

// =========================================================================
// 6. MODALS (INSPECT SQUARE, 28 DEEDS, 9 BILLS & 32 CARDS, PORTFOLIO, SETUP)
// =========================================================================

function showModal(title, bodyHTML, footerHTML = '', closable = true, wide = false) {
  modalClosable = closable;
  const box = document.getElementById('modal-box');
  box.classList.toggle('modal-wide', wide);
  document.getElementById('modal-title').textContent = title;
  const bodyEl = document.getElementById('modal-body');
  bodyEl.innerHTML = bodyHTML;
  bodyEl.scrollTop = 0;
  document.getElementById('modal-footer').innerHTML = footerHTML;
  document.getElementById('modal-close').style.display = closable ? 'flex' : 'none';
  document.getElementById('modal-backdrop').classList.add('open');
}

function closeModal() {
  document.getElementById('modal-backdrop').classList.remove('open');
}

function inspectSquare(sqId) {
  const sq = BOARD[sqId];
  if (sq.type === 'prop' || sq.type === 'bus' || sq.type === 'util') {
    const st = G.props[sqId];
    let ownerInfo = { bg: '#f3f4f6', color: '#374151', text: 'Chưa có chủ (Ngân Hàng giữ)' };
    if (st.owner !== null) {
      const o = G.players[st.owner];
      const extra = st.mortgaged ? ' • ĐANG CẦM CỐ' : (st.houses === 5 ? ' • 1 Khách Sạn' : (st.houses > 0 ? ` • ${st.houses} Nhà` : ''));
      ownerInfo = { bg: o.bg, color: o.color, text: `Chủ: ${o.name}${extra}` };
    }
    showModal(
      `Bằng Khoán: ${sq.name}`,
      `<div style="max-width:300px;margin:0 auto;">${renderDeedCardHTML(sq, st.mortgaged, ownerInfo)}</div>
       <p class="modal-hint">Bấm vào tấm Bằng Khoán để lật 3D xem mặt cầm cố!</p>`,
      `<button class="btn btn-secondary" onclick="window._app.closeModal()">Đóng</button>`
    );
  } else {
    const infoMap = {
      go: 'Đi ngang hoặc dừng tại ô BẮT ĐẦU nhận lương $200.',
      jail: 'Dừng bình thường là Thăm Tù. Nếu bị bắt vào tù: tung số đôi trong 3 lượt, dùng thẻ Tự Do Ra Tù, hoặc nộp phạt $50.',
      park: 'Bãi Đậu Xe Miễn Phí – nơi nghỉ ngơi an toàn.',
      gojail: 'Đi thẳng vào nhà giam (ô Ở Tù), không nhận lương $200.',
      chance: 'Rút 1 lá từ xấp 16 thẻ Cơ Hội màu đỏ.',
      chest: 'Rút 1 lá từ xấp 16 thẻ Khí Vận màu vàng.',
      tax: sq.flexible ? 'Thuế Thu Nhập: chọn nộp $200 hoặc 10% tổng tài sản.' : 'Thuế Đặc Biệt: nộp cố định $100.'
    };
    showModal(sq.name, `<p style="line-height:1.6;">${infoMap[sq.type]}</p>`, `<button class="btn btn-secondary" onclick="window._app.closeModal()">Đóng</button>`);
  }
}

function openPortfolioModal() {
  const pl = currentPlayer();
  if (!pl || pl.isAI) {
    showModal('Quản Lý Đất & Nhà 3D', `<p class="modal-hint">Đợi tới lượt người chơi để xây nhà, khách sạn hoặc cầm cố đất.</p>`, `<button class="btn btn-secondary" onclick="window._app.closeModal()">Đóng</button>`);
    return;
  }
  const owned = BOARD.filter(s => G.props[s.id] && G.props[s.id].owner === pl.id);
  if (!owned.length) {
    showModal(`Tài Sản – ${pl.name}`, `<p class="modal-hint">Bạn chưa sở hữu Bằng Khoán nào. Hãy tung xúc xắc và mua đất trên bàn cờ 3D!</p>`, `<button class="btn btn-secondary" onclick="window._app.closeModal()">Đóng</button>`);
    return;
  }

  const rows = owned.map(sq => {
    const st = G.props[sq.id];
    const grp = GROUPS[sq.group];
    const chk = canBuildOn(pl.id, sq.id);
    const canSell = canSellHouseOn(pl.id, sq.id);
    const canMort = canMortgage(pl.id, sq.id);
    const unmortCost = Math.ceil(sq.mortgage * 1.1);
    const statusTxt = st.mortgaged ? 'Đang cầm cố' : (st.houses === 5 ? '🏨 1 Khách Sạn' : (st.houses > 0 ? `🏠 ${st.houses} Nhà` : 'Đất trống'));
    return `
      <div class="port-row">
        <div class="port-left">
          <span class="port-bar" style="background:${grp.color};"></span>
          <div>
            <div class="port-name">${sq.name}</div>
            <div class="port-sub">${statusTxt} • Cầm cố: $${sq.mortgage}</div>
          </div>
        </div>
        <div class="port-actions">
          ${sq.type === 'prop' ? `
            <button class="btn btn-sm btn-success" ${chk.ok ? '' : 'disabled'} title="${chk.ok ? '' : chk.reason}" onclick="window._app.buildOn(${pl.id},${sq.id});window._app.openPortfolioModal();">${chk.willBeHotel ? '+KS' : '+Nhà'} ($${sq.houseCost})</button>
            <button class="btn btn-sm btn-warn" ${canSell ? '' : 'disabled'} onclick="window._app.sellHouseOn(${pl.id},${sq.id});window._app.openPortfolioModal();">Bán (+$${Math.floor(sq.houseCost / 2)})</button>
          ` : ''}
          ${st.mortgaged
            ? `<button class="btn btn-sm btn-primary" ${pl.cash >= unmortCost ? '' : 'disabled'} onclick="window._app.unmortgageProp(${pl.id},${sq.id});window._app.openPortfolioModal();">Chuộc ($${unmortCost})</button>`
            : `<button class="btn btn-sm btn-secondary" ${canMort ? '' : 'disabled'} onclick="window._app.mortgageProp(${pl.id},${sq.id});window._app.openPortfolioModal();">Cầm cố (+$${sq.mortgage})</button>`
          }
        </div>
      </div>
    `;
  }).join('');

  showModal(
    `Xây Nhà 3D & Cầm Cố – ${pl.name} (${fmt$(pl.cash)})`,
    `<div class="port-list">${rows}</div>`,
    `<button class="btn btn-primary" onclick="window._app.closeModal()">Xong</button>`
  );
}

function openDeedsCatalogModal() {
  const filterOpts = [
    { key: 'all', label: 'Tất cả (28)', color: null },
    ...Object.entries(GROUPS).map(([k, v]) => ({ key: k, label: v.name, color: v.color }))
  ];
  const deeds = BOARD
    .filter(sq => sq.type === 'prop' || sq.type === 'bus' || sq.type === 'util')
    .filter(sq => currentDeedFilter === 'all' || sq.group === currentDeedFilter)
    .sort((a, b) => Number(a.deedNo) - Number(b.deedNo));

  const html = `
    <div class="filter-wrap">
      ${filterOpts.map(f => `
        <button class="chip ${currentDeedFilter === f.key ? 'active' : ''}" onclick="window._app.setDeedFilter('${f.key}')">
          ${f.color ? `<span class="chip-dot" style="background:${f.color};"></span>` : ''}${f.label}
        </button>
      `).join('')}
    </div>
    <div class="catalog-grid">
      ${deeds.map(sq => renderDeedCardHTML(sq, allDeedsFlipped)).join('')}
    </div>
  `;
  showModal(
    'Trọn Bộ 28 Bằng Khoán Vĩnh Phát (Bấm từng tấm để lật 2 mặt)',
    html,
    `
      <button class="btn btn-secondary" onclick="window._app.toggleFlipAllDeeds()">${allDeedsFlipped ? 'Lật sang mặt Giá Thuê' : 'Lật sang mặt Cầm Cố'}</button>
      <button class="btn btn-primary" onclick="window._app.closeModal()">Đóng</button>
    `,
    true,
    true
  );
}

function openMoneyAndCardsModal(focusSection = 'bills') {
  const pl = currentPlayer();
  const walletParts = pl ? breakdownCash(pl.cash) : [];
  const html = `
    <div class="section-block">
      <h4 class="sec-h">💰 Ví Hiện Tại Của ${pl ? pl.name : ''} (${pl ? fmt$(pl.cash) : '$0'})</h4>
      <div class="bill-grid">
        ${walletParts.length
          ? walletParts.map(p => renderBillHTML(BILLS.find(b => b.value === p.value), p.count)).join('')
          : '<p class="modal-hint">Không có tiền mặt.</p>'}
      </div>
    </div>
    <div class="section-block">
      <h4 class="sec-h">💵 Đủ 9 Mệnh Giá Tiền Giấy Vĩnh Phát ($1 → $2000)</h4>
      <div class="bill-grid">
        ${BILLS.map(b => renderBillHTML(b)).join('')}
      </div>
    </div>
    <div class="section-block" id="sec-chance">
      <h4 class="sec-h">🔴 16 Thẻ Cơ Hội (Nguyên Văn Vĩnh Phát)</h4>
      <div class="cards-grid">
        ${CHANCE_CARDS.map(c => `
          <div class="ref-card ref-red">
            <div class="ref-card-top"><span>Cơ Hội</span><span>#${c.no}</span></div>
            <div class="ref-card-title">${c.title}</div>
            <div class="ref-card-desc">${c.desc}</div>
          </div>
        `).join('')}
      </div>
    </div>
    <div class="section-block" id="sec-chest">
      <h4 class="sec-h">🟡 16 Thẻ Khí Vận (Nguyên Văn Vĩnh Phát)</h4>
      <div class="cards-grid">
        ${CHEST_CARDS.map(c => `
          <div class="ref-card ref-yellow">
            <div class="ref-card-top"><span>Khí Vận</span><span>#${c.no}</span></div>
            <div class="ref-card-title">${c.title}</div>
            <div class="ref-card-desc">${c.desc}</div>
          </div>
        `).join('')}
      </div>
    </div>
  `;
  showModal('9 Tờ Tiền Vĩnh Phát & 32 Thẻ Cơ Hội / Khí Vận', html, `<button class="btn btn-primary" onclick="window._app.closeModal()">Đóng</button>`, true, true);
  if (focusSection === 'chance') {
    setTimeout(() => document.getElementById('sec-chance')?.scrollIntoView({ behavior: 'smooth' }), 60);
  } else if (focusSection === 'chest') {
    setTimeout(() => document.getElementById('sec-chest')?.scrollIntoView({ behavior: 'smooth' }), 60);
  }
}

function openSetupModal() {
  const defs = [
    { name: 'Bạn (Hugo Đỏ)', type: 'human', color: '#ef4444' },
    { name: 'Máy 1 (Xanh Dương)', type: 'ai', color: '#2563eb' },
    { name: 'Máy 2 (Xanh Lá)', type: 'ai', color: '#16a34a' },
    { name: 'Máy 3 (Vàng Cam)', type: 'ai', color: '#f59e0b' }
  ];
  showModal(
    'Cài Đặt Ván Cờ 3D Mới',
    `
      <div class="setup-form">
        <label class="field-lbl">Chế độ luật chơi</label>
        <select id="cfg-mode" class="field-ctrl">
          <option value="childhood" ${G.mode === 'childhood' ? 'selected' : ''}>Luật Tuổi Thơ VN (Mua đất là xây nhà được ngay, 3 nhà → 1 KS)</option>
          <option value="classic" ${G.mode === 'classic' ? 'selected' : ''}>Luật Chuẩn Monopoly (Đủ bộ màu mới xây, 4 nhà → 1 KS)</option>
          <option value="fast" ${G.mode === 'fast' ? 'selected' : ''}>Ván Cờ Nhanh (Chia sẵn 3 Bằng Khoán/người, 3 nhà → 1 KS)</option>
        </select>

        <label class="field-lbl">Vốn khởi đầu</label>
        <select id="cfg-cash" class="field-ctrl">
          <option value="1500" selected>$1,500 (Chuẩn Vĩnh Phát)</option>
          <option value="2000">$2,000 (Vốn lớn)</option>
          <option value="3000">$3,000 (Đại gia)</option>
        </select>

        <label class="field-lbl">Người chơi (2 – 4 người)</label>
        <div class="setup-players">
          ${defs.map((d, i) => `
            <div class="setup-prow">
              <span class="setup-dot" style="background:${d.color};"></span>
              <input id="cfg-name-${i}" class="field-ctrl" type="text" value="${d.name}" />
              <select id="cfg-type-${i}" class="field-ctrl" style="width:110px;">
                <option value="human" ${d.type === 'human' ? 'selected' : ''}>Người</option>
                <option value="ai" ${d.type === 'ai' ? 'selected' : ''}>Máy AI</option>
                ${i >= 2 ? '<option value="off">Tắt</option>' : ''}
              </select>
            </div>
          `).join('')}
        </div>
      </div>
    `,
    `
      <button class="btn btn-secondary" onclick="window._app.closeModal()">Hủy</button>
      <button class="btn btn-primary" onclick="window._app.applySetupAndStart()">Bắt Đầu Chơi 3D</button>
    `
  );
}

function applySetupAndStart() {
  const mode = document.getElementById('cfg-mode').value;
  const startCash = Number(document.getElementById('cfg-cash').value) || 1500;
  const players = [];
  for (let i = 0; i < 4; i++) {
    const type = document.getElementById(`cfg-type-${i}`).value;
    if (type === 'off') continue;
    const name = document.getElementById(`cfg-name-${i}`).value.trim() || `Người chơi ${i + 1}`;
    players.push({ name, isAI: type === 'ai' });
  }
  if (players.length < 2) return;
  closeModal();
  initGame({ mode, startCash, players });
}

// =========================================================================
// 7. BOOTSTRAP
// =========================================================================

function setCam(preset) {
  document.querySelectorAll('.cam-btn').forEach(b => b.classList.toggle('active', b.dataset.cam === preset));
  const pl = currentPlayer();
  scene3d.setCameraPreset(preset, pl ? pl.pos : 0);
}

window._app = {
  rollDiceAction,
  nextTurn,
  humanBuyDecision,
  humanTaxDecision,
  payJailFine,
  useJailFreeCard,
  buildOn,
  sellHouseOn,
  mortgageProp,
  unmortgageProp,
  declareBankruptcy,
  openPortfolioModal,
  openDeedsCatalogModal,
  openMoneyAndCardsModal,
  openSetupModal,
  applySetupAndStart,
  closeModal,
  setCam,
  setDeedFilter: (k) => { currentDeedFilter = k; openDeedsCatalogModal(); },
  toggleFlipAllDeeds: () => { allDeedsFlipped = !allDeedsFlipped; openDeedsCatalogModal(); },
  toggleSoundBtn: () => {
    const on = toggleSound();
    const btn = document.getElementById('btn-sound');
    if (btn) btn.innerHTML = on ? '🔊<span class="hide-sm"> Âm thanh</span>' : '🔇<span class="hide-sm"> Tắt</span>';
  },
  toggleHud: () => {
    const panel = document.getElementById('hud-panel');
    panel.classList.toggle('collapsed');
    const isCollapsed = panel.classList.contains('collapsed');
    const mBtn = document.getElementById('btn-mobile-drawer');
    if (mBtn) mBtn.textContent = isCollapsed ? '👥 Bảng & Nhật ký ▲' : '▼ Thu gọn bảng';
  }
};

window.addEventListener('DOMContentLoaded', () => {
  if (window.innerWidth <= 768) {
    document.getElementById('hud-panel').classList.add('collapsed');
  }
  const tooltip = document.getElementById('hover-tooltip');
  scene3d = new Monopoly3DScene(document.getElementById('canvas-host'), {
    onSquareClick: (sqId) => inspectSquare(sqId),
    onDeckClick: (deck) => openMoneyAndCardsModal(deck),
    onSquareHover: (sqId, x, y) => {
      if (sqId === null) {
        tooltip.style.display = 'none';
        return;
      }
      const sq = BOARD[sqId];
      const st = G.props[sqId];
      let sub = sq.sub || (sq.price ? `Giá $${sq.price}` : 'Bấm xem chi tiết');
      if (st && st.owner !== null) {
        const o = G.players[st.owner];
        sub = `${o.name}` + (st.mortgaged ? ' (Cầm cố)' : (st.houses === 5 ? ' • 🏨 KS' : (st.houses ? ` • 🏠×${st.houses}` : '')));
      }
      tooltip.innerHTML = `<strong>${sq.name}</strong><span>${sub}</span>`;
      tooltip.style.left = Math.min(window.innerWidth - 190, x + 14) + 'px';
      tooltip.style.top = Math.max(58, y - 34) + 'px';
      tooltip.style.display = 'flex';
    }
  });

  document.getElementById('modal-backdrop').addEventListener('click', (ev) => {
    if (ev.target.id === 'modal-backdrop' && modalClosable) closeModal();
  });

  initGame({
    mode: 'childhood',
    startCash: 1500,
    players: [
      { name: 'Bạn (Hugo Đỏ)', isAI: false },
      { name: 'Máy 1 (Xanh Dương)', isAI: true },
      { name: 'Máy 2 (Xanh Lá)', isAI: true },
      { name: 'Máy 3 (Vàng Cam)', isAI: true }
    ]
  });
});
