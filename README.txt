# BACKROOMS V39 — online multiplayer starter

## What this version does
- Creates real 4-digit rooms through a WebSocket server.
- Allows up to 4 players in one room.
- Sends player positions so other players appear in the maze.
- Shares collected keys between players.
- Keeps the existing solo game, map, flashlight, joystick and touch-look controls.

## Important
The HTML file alone cannot host multiplayer. The server must be running online, and all friends must open the same hosted HTML page. Do not use `localhost` for friends' phones.

## 1) Deploy the server
1. Create a folder named `backrooms-server` on a computer.
2. Put `server.js` and `package.json` in it.
3. Upload that folder to a private or public Git repository.
4. Create a Node web service on a hosting provider that supports WebSockets.
5. Build command: `npm install`
6. Start command: `npm start`
7. After deployment, copy the service URL. It should look like `https://your-service.example.com`.

## 2) Connect the game to the server
1. Open `Backrooms_V39_Online.html` in a text editor.
2. Find this line near the top of the script:
   `const SERVER_URL = "wss://YOUR-SERVER-ADDRESS.onrender.com";`
3. Replace the sample host with your real service hostname, keeping `wss://`.
   Example format: `const SERVER_URL = "wss://your-service.example.com";`
4. Save the HTML file.

## 3) Host the HTML page
Upload the edited HTML file to a static website host. Share that one website link with friends.
Everyone opens the same link, taps MULTIPLAYER, and either creates a room or enters the 4-digit code.

## Notes
- This is a first online multiplayer version, not a production game backend.
- The server stores room/player state in memory. If the host restarts, rooms close.
- Up to 4 players per room.
- Use only a hosting provider that permits WebSocket connections on its free or chosen plan; provider limits can change.
- Never put passwords, private tokens, or personal information in the HTML file.
