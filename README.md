# 🐍 Neon Snake

A modern, flashy Snake game clone built with TypeScript and HTML5 Canvas. Features neon aesthetics, particle effects, and synthesized sound effects.

![Neon Snake Game](https://img.shields.io/badge/Game-Snake-00ff88?style=for-the-badge)
![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white)
![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)

## ✨ Features

### 🎮 Gameplay
- Classic snake mechanics with smooth controls
- Wall and self-collision detection
- Speed increases as you eat more food
- Regular food (pink circles) and bonus food (rainbow stars worth 5x points)
- High score saved to localStorage

### 🎨 Visual Effects
- **Neon glow aesthetic** with animated grid background
- **Particle system** with:
  - Trail particles behind the snake
  - Explosion effects when eating food
  - Death particles on game over
- **Screen shake** on collision
- **Flash effects** when eating bonus food
- Pulsating food with glow effects
- Gradient-colored snake from head to tail

### 🔊 Sound Effects
All sounds are generated programmatically using the Web Audio API:
- Eating sound (rising tone)
- Power-up arpeggio for bonus food
- Dramatic game over sound
- Subtle movement ticks
- Start game fanfare
- Pause/unpause sound

## 🎯 Controls

| Key | Action |
|-----|--------|
| `↑` `W` | Move Up |
| `↓` `S` | Move Down |
| `←` `A` | Move Left |
| `→` `D` | Move Right |
| `Space` | Pause/Resume |
| `Enter` | Start Game |

## 🚀 Getting Started

### Prerequisites
- Node.js (v16 or higher)
- npm

### Installation

1. Clone the repository:
```bash
git clone https://github.com/yourusername/neon-snake.git
cd neon-snake
```

2. Install dependencies:
```bash
npm install
```

3. Build the TypeScript:
```bash
npm run build
```

4. Start the development server:
```bash
npm run serve
```

5. Open your browser to `http://localhost:8080`

### Development

Run TypeScript compiler in watch mode alongside the dev server:
```bash
npm run dev
```

## 📁 Project Structure

```
neon-snake/
├── src/
│   ├── game.ts        # Main game logic and rendering
│   ├── sound.ts       # Web Audio API sound manager
│   └── particles.ts   # Particle system for visual effects
├── dist/              # Compiled JavaScript (generated)
├── index.html         # Game HTML structure
├── styles.css         # Neon-themed CSS styles
├── package.json
└── tsconfig.json
```

## 🛠️ Technologies

- **TypeScript** - Type-safe JavaScript
- **HTML5 Canvas** - Game rendering
- **Web Audio API** - Procedural sound generation
- **CSS3** - Animations and neon effects
- **Google Fonts** - Orbitron font for retro-futuristic look

## 📜 License

MIT License - feel free to use this project for learning or as a starting point for your own games!

## 🎮 Play Now

Just open `index.html` in a modern browser or run the development server!

---

Made with 💚 and lots of neon glow
