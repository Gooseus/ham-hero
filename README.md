# Morse Hero - Radio Defender

A retro-style morse code learning game where you operate a radio to defuse bombs by transmitting the correct morse code sequences.

## Quick Start (CDN - No Build Required)

**Important**: You need to serve the files via a local web server (not `file://` protocol).

### Option 1: Python (if installed)
```bash
python3 -m http.server 8000
```
Then open http://localhost:8000 in your browser

### Option 2: Node.js http-server
```bash
npx http-server -p 8000
```
Then open http://localhost:8000 in your browser

### Option 3: VS Code Live Server
If you use VS Code, install the "Live Server" extension and right-click `index.html` → "Open with Live Server"

The game uses React from CDN and Babel for JSX transformation - no build step required!

## Development Setup (Optional)

For a better development experience with hot reloading:

1. Install dependencies:
   ```bash
   npm install
   ```

2. Start the development server:
   ```bash
   npm run dev
   ```

3. Build for production:
   ```bash
   npm run build
   ```

## How to Play

- **Learning Mode**: Repeat the dots and dashes shown on the bomb
- **Normal Mode**: Translate letters to morse code
- **Advanced Mode**: Words and prosigns

### Controls

- **SPACEBAR** or **CLICK/TAP**: Hold to transmit
  - Short press = DIT (.)
  - Long press = DAH (-)
- **ESC**: Pause game / Return to menu

### Game Mechanics

- Bombs fall from the sky with morse code patterns
- Match the code to defuse them before they hit the ground
- Each bomb plays its code when it spawns
- Lose a life if a bomb hits the ground
- Score points for successful defuses
- Difficulty increases with each level

## Features

- Three game modes (Learning, Normal, Advanced)
- Real-time morse code audio playback
- Visual feedback with CRT-style graphics
- Progressive difficulty
- Streak tracking
- Pause functionality

## Browser Support

Works in all modern browsers that support:
- Web Audio API
- Canvas API
- ES6+ JavaScript

## License

MIT

