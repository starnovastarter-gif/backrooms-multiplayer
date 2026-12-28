const http = require("http");
const WebSocket = require("ws");

const PORT = process.env.PORT || 3000;
const MAX_PLAYERS = 4;

const server = http.createServer((req, res) => {
  res.writeHead(200, {
    "Content-Type": "text/plain; charset=utf-8"
  });
  res.end("Backrooms multiplayer server is running!");
});

const wss = new WebSocket.Server({ server });
const rooms = new Map();

function send(socket, data) {
  if (socket.readyState === WebSocket.OPEN) {
    socket.send(JSON.stringify(data));
  }
}

function playersOf(room) {
  const players = {};

  for (const [id, player] of room.players) {
    players[id] = player.state;
  }

  return players;
}

function broadcast(room) {
  const players = playersOf(room);

  for (const player of room.players.values()) {
    send(player.socket, {
      type: "players",
      players
    });

    send(player.socket, {
      type: "sharedKeys",
      keys: room.keys
    });
  }
}

function leaveRoom(socket) {
  if (!socket.roomCode) return;

  const code = socket.roomCode;
  socket.roomCode = null;

  const room = rooms.get(code);
  if (!room) return;

  room.players.delete(socket.id);

  if (room.players.size === 0) {
    rooms.delete(code);
  } else {
    broadcast(room);
  }
}

wss.on("connection", socket => {
  socket.id = Math.random().toString(36).slice(2, 10);
  socket.roomCode = null;

  socket.on("message", raw => {
    let msg;

    try {
      msg = JSON.parse(raw.toString());
    } catch {
      return;
    }

    if (msg.type === "create" || msg.type === "join") {
      if (socket.roomCode) return;

      let code = String(msg.code || "").trim();
      let room;

      if (msg.type === "create") {
        do {
          code = String(
            Math.floor(1000 + Math.random() * 9000)
          );
        } while (rooms.has(code));

        room = {
          players: new Map(),
          keys: [false, false, false]
        };

        rooms.set(code, room);
      } else {
        room = rooms.get(code);
      }

      if (!room) {
        send(socket, {
          type: "error",
          message: "Bunday xona topilmadi."
        });
        return;
      }

      if (room.players.size >= MAX_PLAYERS) {
        send(socket, {
          type: "error",
          message: "Xona to‘la (maksimum 4 o‘yinchi)."
        });
        return;
      }

      const name = String(msg.name || "Player")
        .replace(/[<>]/g, "")
        .trim()
        .slice(0, 16) || "Player";

      const avatar =
        typeof msg.avatar === "string" &&
        msg.avatar.startsWith("data:image/") &&
        msg.avatar.length <= 180000
          ? msg.avatar
          : "";

      const state = {
        id: socket.id,
        name,
        avatar,
        x: 1.5,
        y: 1.5,
        a: 0
      };

      socket.roomCode = code;

      room.players.set(socket.id, {
        socket,
        state
      });

      send(socket, {
        type: "joined",
        code,
        id: socket.id,
        host: room.players.size === 1,
        players: playersOf(room)
      });

      broadcast(room);
      return;
    }

    const room = socket.roomCode
      ? rooms.get(socket.roomCode)
      : null;

    if (!room) return;

    if (msg.type === "state") {
      const player = room.players.get(socket.id);
      if (!player) return;

      const x = Number(msg.x);
      const y = Number(msg.y);
      const a = Number(msg.a);

      if (
        Number.isFinite(x) &&
        Number.isFinite(y) &&
        Number.isFinite(a) &&
        x >= 0 && x < 10000 &&
        y >= 0 && y < 10000
      ) {
        player.state.x = x;
        player.state.y = y;
        player.state.a = a;
      }

      if (typeof msg.name === "string") {
        player.state.name = msg.name
          .replace(/[<>]/g, "")
          .trim()
          .slice(0, 16) || "Player";
      }

      if (Array.isArray(msg.keys)) {
        room.keys = room.keys.map(
          (old, i) => old || Boolean(msg.keys[i])
        );
      }

      broadcast(room);
    }

    if (msg.type === "leave") {
      leaveRoom(socket);
    }
  });

  socket.on("close", () => leaveRoom(socket));
  socket.on("error", () => leaveRoom(socket));
});

server.listen(PORT, () => {
  console.log(
    `Backrooms avatar server listening on ${PORT}`
  );
});
