const http = require("http");
const WebSocket = require("ws");

const PORT = process.env.PORT || 3000;
const server = http.createServer((req, res) => {
  res.writeHead(200, { "content-type": "text/plain; charset=utf-8" });
  res.end("Backrooms multiplayer server is running.");
});
const wss = new WebSocket.Server({ server });
const rooms = new Map();

function send(ws, data) {
  if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(data));
}
function snapshot(room) {
  const players = {};
  for (const [id, p] of room.players) players[id] = p.state;
  for (const p of room.players.values()) send(p.socket, { type: "players", players });
}
wss.on("connection", (ws) => {
  ws.id = Math.random().toString(36).slice(2, 10);
  ws.roomCode = null;
  ws.on("message", (raw) => {
    let msg;
    try { msg = JSON.parse(raw.toString()); } catch { return; }
    if (msg.type === "create" || msg.type === "join") {
      let code = String(msg.code || "").trim();
      if (msg.type === "create") {
        do { code = String(Math.floor(1000 + Math.random() * 9000)); } while (rooms.has(code));
        rooms.set(code, { players: new Map(), keys: [false, false, false] });
      }
      const room = rooms.get(code);
      if (!room) return send(ws, { type: "error", message: "Bunday xona topilmadi." });
      if (room.players.size >= 4) return send(ws, { type: "error", message: "Xona to‘la (maksimum 4 o‘yinchi)." });
      if (ws.roomCode) return;
      ws.roomCode = code;
      room.players.set(ws.id, { socket: ws, state: { id: ws.id, x: 1.5, y: 1.5, a: 0 } });
      send(ws, { type: "joined", code, id: ws.id, host: room.players.size === 1,
        players: Object.fromEntries([...room.players].map(([id, p]) => [id, p.state])) });
      for (const p of room.players.values()) send(p.socket, { type: "sharedKeys", keys: room.keys });
      snapshot(room);
      return;
    }
    const room = ws.roomCode && rooms.get(ws.roomCode);
    if (!room) return;
    if (msg.type === "state") {
      const p = room.players.get(ws.id);
      if (!p) return;
      const x = Number(msg.x), y = Number(msg.y), a = Number(msg.a);
      if (Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(a) && x >= 0 && x < 15 && y >= 0 && y < 15) {
        p.state = { id: ws.id, x, y, a };
      }
      if (Array.isArray(msg.keys)) {
        room.keys = room.keys.map((v, i) => v || !!msg.keys[i]);
        for (const p2 of room.players.values()) send(p2.socket, { type: "sharedKeys", keys: room.keys });
      }
      snapshot(room);
    } else if (msg.type === "leave") removePlayer(ws);
  });
  ws.on("close", () => removePlayer(ws));
});
function removePlayer(ws) {
  const code = ws.roomCode;
  if (!code) return;
  ws.roomCode = null;
  const room = rooms.get(code);
  if (!room) return;
  room.players.delete(ws.id);
  if (room.players.size === 0) rooms.delete(code);
  else snapshot(room);
}
server.listen(PORT, () => console.log(`Backrooms server listening on ${PORT}`));
