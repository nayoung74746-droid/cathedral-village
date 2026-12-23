// 트래픽 한도 지킴이
// 서버가 인터넷으로 내보낸 데이터(요금이 붙는 쪽)를 10초마다 세어서
// 하루·한 달 한도를 넘지 않게 해요. 날짜는 한국 시간 기준이에요.
const fs = require('fs');

const GB = 1e9; // 1GB = 10억 바이트 (iwinv가 1,073,741,824 바이트로 세더라도 우리가 더 일찍 멈춰서 안전해요)

function kstDate(d = new Date()) {
  return new Date(d.getTime() + 9 * 3600e3).toISOString().slice(0, 10);
}

// 인터넷으로 나가는 기본 네트워크 장치 이름 (예: eth0)
function defaultIface() {
  try {
    const lines = fs.readFileSync('/proc/net/route', 'utf8').trim().split('\n').slice(1);
    for (const line of lines) {
      const [iface, dest] = line.split(/\s+/);
      if (dest === '00000000') return iface;
    }
  } catch {}
  return null;
}

function createMeter({ monthGB, dayGB, stateFile, appBytes }) {
  // TRAFFIC_SOURCE=app 이면 장치 숫자 대신 앱이 보낸 양으로 셈 (시험용)
  const iface = process.env.TRAFFIC_SOURCE === 'app' ? null : defaultIface();
  const txPath = iface && `/sys/class/net/${iface}/statistics/tx_bytes`;
  const readTx = () => {
    if (!txPath) return null;
    try { return Number(fs.readFileSync(txPath, 'utf8')); } catch { return null; }
  };
  const source = readTx() !== null ? `network:${iface}` : 'app';

  const st = { day: '', month: '', dayBytes: 0, monthBytes: 0, lastTx: null, lastApp: 0 };
  try { Object.assign(st, JSON.parse(fs.readFileSync(stateFile, 'utf8'))); } catch {}
  let lastAppThisRun = null;

  function tick() {
    const today = kstDate(), month = today.slice(0, 7);
    if (st.month !== month) { st.month = month; st.monthBytes = 0; }
    if (st.day !== today) { st.day = today; st.dayBytes = 0; }

    let delta = 0;
    const tx = readTx();
    if (tx !== null) {
      // 재부팅하면 장치 숫자가 0부터 다시 시작해요
      if (st.lastTx !== null) delta = tx >= st.lastTx ? tx - st.lastTx : tx;
      st.lastTx = tx;
    } else {
      // 장치 숫자를 못 읽으면 앱이 보낸 양에 여유 15%를 더해 셈
      const a = appBytes();
      if (lastAppThisRun !== null) delta = (a - lastAppThisRun) * 1.15;
      lastAppThisRun = a;
    }
    st.dayBytes += delta;
    st.monthBytes += delta;
    try {
      fs.writeFileSync(stateFile + '.tmp', JSON.stringify(st));
      fs.renameSync(stateFile + '.tmp', stateFile);
    } catch {}
  }

  const dayRatio = () => st.dayBytes / (dayGB * GB);
  const monthRatio = () => st.monthBytes / (monthGB * GB);
  const ratio = () => Math.max(dayRatio(), monthRatio());

  function closedReason() {
    if (monthRatio() >= 1) return '이번 달 이용량을 다 썼어요. 다음 달 1일에 다시 열려요.';
    if (dayRatio() >= 1) return '오늘 이용량을 다 썼어요. 내일 0시(한국 시간)에 다시 열려요.';
    return null;
  }

  function report() {
    return {
      source,
      todayGB: +(st.dayBytes / GB).toFixed(2), dayLimitGB: dayGB,
      monthGB: +(st.monthBytes / GB).toFixed(2), monthLimitGB: monthGB,
      usedPercent: Math.round(ratio() * 100),
    };
  }

  tick();
  setInterval(tick, 10000).unref();
  return { tick, ratio, closedReason, report };
}

module.exports = { createMeter, kstDate };
