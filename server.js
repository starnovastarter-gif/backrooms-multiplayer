
const http = require("http");
const WebSocket = require("ws");

const PORT = process.env.PORT || 3000;
const server = http.createServer((req, res) => {
  res.writeHead(200, {
    "Content-Type": "text/plain; charset=utf-8"
  });
  res.end("Backrooms V47 Server is running!");
});

const wss = new WebSocket.Server({ server });
const rooms = new Map();

function send(ws, data) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(data));
  }
}

function sendRoom(room) {
  const players = {};
  for (const [id, p] of room.players) {
    players[id] = p.state;
  }

  for (const p of room.players.values()) {
    send(p.socket, { type: "players", players });
    send(p.socket, { type: "sharedKeys", keys: room.keys });
  }
}

function removePlayer(ws) {
  const code = ws.roomCode;
  if (!code) return;

  const room = rooms.get(code);
  if (!room) return;

  room.players.delete(ws.id);
  ws.roomCode = null;

  if (room.players.size === 0) {
    rooms.delete(code);
  } else {
    sendRoom(room);
  }
}

wss.on("connection", (ws) => {
  ws.id = Math.random().toString(36).slice(2, 10);
  ws.roomCode = null;

  ws.on("message", (raw) => {
    let msg;
    try {
      msg = JSON.parse(raw.toString());
    } catch {
      return;
    }

    if (msg.type === "create" || msg.type === "join") {
      if (ws.roomCode) return;

      let code = String(msg.code || "").trim();

      if (msg.type === "create") {
        do {
          code = String(Math.floor(1000 + Math.random() * 9000));
        } while (rooms.has(code));

        rooms.set(code, {
          players: new Map(),
          keys: [false, false, false]
        });
      }

      const room = rooms.get(code);

      if (!room) {
        return send(ws, {
          type: "error",
          message: "Bunday xona topilmadi."
        });
      }

      if (room.players.size >= 4) {
        return send(ws, {
          type: "error",
          message: "Xona to‘la!"
        });
      }

      const player = {
        id: ws.id,
        name: String(msg.name || "Player").slice(0, 16),
        x: 1.5,
        y: 1.5,
        a: 0
      };

      ws.roomCode = code;
      room.players.set(ws.id, {
        socket: ws,
        state: player
      });

      send(ws, {
        type: "joined",
        code,
        id: ws.id,
        host: room.players.size === 1,
        players: Object.fromEntries(
          [...room.players].map(([id, p]) => [id, p.state])
        )
      });

      sendRoom(room);
      return;
    }

    const room = rooms.get(ws.roomCode);
    if (!room) return;

    if (msg.type === "state") {
      const p = room.players.get(ws.id);
      if (!p) return;

      const x = Number(msg.x);
      const y = Number(msg.y);
      const a = Number(msg.a);

      if (
        Number.isFinite(x) &&
        Number.isFinite(y) &&
        Number.isFinite(a)
      ) {
        p.state.x = x;
        p.state.y = y;
        p.state.a = a;
      }

      if (Array.isArray(msg.keys)) {
        room.keys = room.keys.map(
          (value, i) => value || Boolean(msg.keys[i])
        );
      }

      sendRoom(room);
    }
  });

  ws.on("close", () => removePlayer(ws));
  ws.on("error", () => removePlayer(ws));
});

server.listen(PORT, () => {
  console.log("Backrooms V47 running on " + PORT);
});
