# Cop vs Zombies

A top-down survival game for the browser. Play alone, or with up to 4 players on the same Wi-Fi.
Works on computers and phones.

## Play together

You need [Node.js](https://nodejs.org) 18 or newer on one computer.

```sh
npm install
npm start
```

The terminal shows two addresses. Open the first on the computer itself, and the "same Wi-Fi" one on
every other device. One player chooses **Play together** and creates a room, the others tap it in the list.

If other devices cannot connect, allow Node.js through the computer's firewall, and check that the
Wi-Fi is not a guest network, since those often keep devices apart. To use another port:
`PORT=8081 npm start`.

## Play alone

Open `index.html`, or use the server as above.

## Files

- `sim.js`: the rules. Runs in the browser for solo play and on the server for co-op.
- `game.js`: drawing, sound and input.
- `effects.js`: blood, debris, smoke and dust. Only for show.
- `server.js`: serves the files and runs the co-op rooms.
- `net.js`, `touch.js`, `music.js`: connection, phone controls and soundtrack.
