// The connection to a co-op room. The server runs the game and sends about 20 snapshots a second.
// They are shown slightly in the past, so movement between two of them can be drawn smoothly.
window.createNet = ({ onRoom, onEvent, onError, onStatus, onExpired }) => {
  const DELAY = 100,
    INPUT_GAP = 33,
    SEAT = 'dead-shift-seat';
  let ws = null,
    snapshots = [],
    clockGap = Infinity,
    me = null,
    lastInput = '',
    lastInputAt = 0,
    leaving = false,
    retries = 0;

  function readSeat() {
    try {
      return JSON.parse(sessionStorage.getItem(SEAT));
    } catch {
      return null;
    }
  }
  function saveSeat(seat) {
    try {
      if (seat) sessionStorage.setItem(SEAT, JSON.stringify(seat));
      else sessionStorage.removeItem(SEAT);
    } catch {
      // Without storage, only rejoining after a page reload is lost.
    }
  }
  function send(message) {
    if (ws?.readyState === 1) ws.send(JSON.stringify(message));
  }
  function open(first) {
    leaving = false;
    ws?.close();
    const socket = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}`);
    ws = socket;
    socket.onopen = () => send(first);
    socket.onmessage = ({ data }) => {
      if (socket === ws) receive(JSON.parse(data));
    };
    socket.onclose = () => {
      if (socket !== ws || leaving) return;
      const seat = readSeat();
      snapshots = [];
      if (!seat) return onError('COULD NOT REACH THE SERVER');
      if (++retries > 30) {
        saveSeat(null);
        onExpired();
        return;
      }
      onStatus('CONNECTION LOST  /  TRYING AGAIN');
      setTimeout(() => {
        if (socket === ws && !leaving) open({ t: 'rejoin', ...seat });
      }, 1500);
    };
  }
  function close() {
    leaving = true;
    ws?.close();
  }
  function receive(message) {
    if (message.t === 'room') {
      retries = 0;
      me = message.id;
      saveSeat({ code: message.code, token: message.token });
      onStatus('');
      onRoom(message);
    } else if (message.t === 's') {
      const gap = performance.now() - message.s.time;
      // A new run restarts the server's clock. Slow drift lets the estimate recover after a bad moment.
      const previous = snapshots.at(-1);
      if (previous && message.s.time < previous.time) {
        snapshots = [];
        clockGap = Infinity;
      }
      clockGap = Math.min(clockGap + 0.2, gap);
      if (gap - clockGap > 1000) clockGap = gap;
      snapshots.push(message.s);
      if (snapshots.length > 20) snapshots.shift();
      for (const event of message.ev) onEvent(...event);
    } else if (message.t === 'error') {
      close();
      onError(message.text);
    } else if (message.t === 'expired') {
      close();
      saveSeat(null);
      onExpired();
    }
  }

  // Blends the listed positions of matching ids. Lists hold packed arrays, see snapshot() in sim.js.
  function blend(from, to, k, fields) {
    const before = new Map(from.map((o) => [o[0], o]));
    return to.map((o) => {
      const old = before.get(o[0]);
      if (!old) return o;
      const mixed = [...o];
      for (const f of fields) mixed[f] = old[f] + (o[f] - old[f]) * k;
      return mixed;
    });
  }
  function sample() {
    const latest = snapshots.at(-1);
    if (!latest) return null;
    const time = performance.now() - clockGap - DELAY;
    while (snapshots.length > 2 && snapshots[1].time <= time) snapshots.shift();
    const [a, b = a] = snapshots,
      k = b === a ? 1 : Math.max(0, Math.min(1, (time - a.time) / (b.time - a.time)));
    const sameFloor = a.floor === b.floor;
    return {
      ...b,
      // Your own numbers are always the newest ones.
      players: b.players.map((p) => {
        if (p.id === me) return { ...(latest.players.find((other) => other.id === me) || p) };
        const old = sameFloor && a.players.find((other) => other.id === p.id);
        if (!old) return { ...p };
        return {
          ...p,
          x: old.x + (p.x - old.x) * k,
          y: old.y + (p.y - old.y) * k,
          step: old.step + (p.step - old.step) * k,
        };
      }),
      state: latest.state,
      scrap: latest.scrap,
      enemies: blend(a.enemies, b.enemies, k, [2, 3, 6]),
      bullets: blend(a.bullets, b.bullets, k, [1, 2]),
      bots: sameFloor ? blend(a.bots, b.bots, k, [1, 2, 6]) : b.bots,
    };
  }
  return {
    create: (player) => open({ t: 'create', ...player }),
    join: (code, player) => open({ t: 'join', code, ...player }),
    // Returns true when this tab has a seat to go back to.
    resume() {
      const seat = readSeat();
      if (seat) open({ t: 'rejoin', ...seat });
      return Boolean(seat);
    },
    start: () => send({ t: 'start' }),
    setWeapon: (weapon) => send({ t: 'weapon', weapon }),
    command: (...c) => send({ t: 'do', c }),
    input({ dx, dy, angle, fire }) {
      const text = JSON.stringify({ t: 'in', dx, dy, angle: Math.round(angle * 100) / 100, fire }),
        now = performance.now();
      if (text === lastInput && now - lastInputAt < 500) return;
      // Pressing or letting go is sent at once. Pure aiming can wait for the next slot.
      const urgent = lastInput.replace(/"angle":[^,]+/, '') !== text.replace(/"angle":[^,]+/, '');
      if (now - lastInputAt < (urgent ? 8 : INPUT_GAP)) return;
      lastInput = text;
      lastInputAt = now;
      if (ws?.readyState === 1) ws.send(text);
    },
    leave() {
      send({ t: 'leave' });
      close();
      saveSeat(null);
      snapshots = [];
    },
    sample,
  };
};
