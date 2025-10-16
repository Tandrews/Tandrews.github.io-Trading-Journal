
// Use idb library for easy IndexedDB CRUD https://github.com/jakearchibald/idb
const dbPromise = idb.openDB('tradingJournalDB', 1, {
  upgrade(db) {
    db.createObjectStore('trades', { keyPath: 'id', autoIncrement: true });
  }
});

async function addTrade(trade) {
  const db = await dbPromise;
  await db.add('trades', trade);
  await renderTrades();
}

async function deleteTrade(id) {
  const db = await dbPromise;
  await db.delete('trades', id);
  await renderTrades();
}

async function getAllTrades() {
  const db = await dbPromise;
  return await db.getAll('trades');
}

function calculateMetrics(trades) {
  let totalPL = trades.reduce((sum, t) => sum + Number(t.net_pl), 0);
  let wins = trades.filter(t => t.outcome == 'Win').length;
  let losses = trades.filter(t => t.outcome == 'Loss').length;
  let total = wins + losses;
  let winRate = total ? Math.round((wins / total) * 100) : 0;
  let avgWin = wins ? (trades.filter(t=>t.outcome=='Win').reduce((s,t)=>s+Number(t.net_pl),0)) / wins : 0;
  let avgLoss = losses ? (trades.filter(t=>t.outcome=='Loss').reduce((s,t)=>s+Number(t.net_pl),0)) / losses : 0;
  return { totalPL, wins, losses, winRate, avgWin, avgLoss, total };
}

async function renderTrades() {
  let trades = await getAllTrades();
  let tBody = document.querySelector('#tradeTable tbody');
  tBody.innerHTML = trades.map(t => `
    <tr>
      <td>${t.date}</td>
      <td>${t.ticker}</td>
      <td>${t.strategy}</td>
      <td>${t.premium}</td>
      <td class="${t.net_pl >=0 ? 'green' : 'red'}">${t.net_pl}</td>
      <td class="${t.outcome == 'Win' ? 'green' : 'red'}">${t.outcome}</td>
      <td><button onclick="deleteTrade(${t.id})">Delete</button></td>
    </tr>
  `).join('');

  // Metrics
  let m = calculateMetrics(trades);
  document.getElementById('summary').innerHTML = `
    <div>Total P&L: <span class="${m.totalPL>=0?'green':'red'}">${m.totalPL}</span></div>
    <div>Total Trades: ${m.total}</div>
    <div>Win Rate: <span class="${m.winRate>=50?'green':'red'}">${m.winRate}%</span></div>
    <div>Avg Win: <span class="green">${m.avgWin.toFixed(2)}</span></div>
    <div>Avg Loss: <span class="red">${m.avgLoss.toFixed(2)}</span></div>
  `;
}

document.getElementById('tradeForm').onsubmit = async function(e) {
  e.preventDefault();
  const trade = {
    date: document.getElementById('date').value,
    ticker: document.getElementById('ticker').value,
    strategy: document.getElementById('strategy').value,
    premium: document.getElementById('premium').value,
    net_pl: document.getElementById('net_pl').value,
    outcome: document.getElementById('outcome').value
  };
  await addTrade(trade);
  document.getElementById('tradeForm').reset();
};

window.onload = renderTrades;
