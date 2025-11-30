import { SoundManager } from './sound.js';
import { ParticleSystem } from './particles.js';

// Types
interface Position {
    x: number;
    y: number;
}

interface Food extends Position {
    type: 'normal' | 'bonus';
    pulsePhase: number;
}

type Direction = 'up' | 'down' | 'left' | 'right';

// Game Configuration
const CONFIG = {
    CELL_SIZE: 20,
    GRID_WIDTH: 25,
    GRID_HEIGHT: 25,
    INITIAL_SPEED: 120, // ms per move
    MIN_SPEED: 50,
    SPEED_INCREASE: 2,
    BONUS_FOOD_CHANCE: 0.15,
    BONUS_FOOD_POINTS: 5,
    NORMAL_FOOD_POINTS: 1
};

class SnakeGame {
    private canvas: HTMLCanvasElement;
    private ctx: CanvasRenderingContext2D;
    private snake: Position[] = [];
    private food: Food | null = null;
    private direction: Direction = 'right';
    private nextDirection: Direction = 'right';
    private score: number = 0;
    private highScore: number = 0;
    private isRunning: boolean = false;
    private isPaused: boolean = false;
    private gameSpeed: number = CONFIG.INITIAL_SPEED;
    private lastMoveTime: number = 0;
    private animationFrameId: number = 0;
    
    private soundManager: SoundManager;
    private particles: ParticleSystem;
    
    // Animation properties
    private snakeAnimation: number = 0;
    private foodAnimation: number = 0;
    private screenShake: { x: number; y: number; intensity: number } = { x: 0, y: 0, intensity: 0 };
    private flashIntensity: number = 0;

    // DOM Elements
    private scoreElement: HTMLElement;
    private highScoreElement: HTMLElement;
    private finalScoreElement: HTMLElement;
    private startOverlay: HTMLElement;
    private gameOverOverlay: HTMLElement;
    private newHighScoreElement: HTMLElement;
    private pauseIndicator: HTMLElement;
    private soundToggle: HTMLElement;

    constructor() {
        // Initialize canvas
        this.canvas = document.getElementById('gameCanvas') as HTMLCanvasElement;
        this.ctx = this.canvas.getContext('2d')!;
        
        // Set canvas size
        this.canvas.width = CONFIG.CELL_SIZE * CONFIG.GRID_WIDTH;
        this.canvas.height = CONFIG.CELL_SIZE * CONFIG.GRID_HEIGHT;

        // Initialize managers
        this.soundManager = new SoundManager();
        this.particles = new ParticleSystem();

        // Get DOM elements
        this.scoreElement = document.getElementById('score')!;
        this.highScoreElement = document.getElementById('high-score')!;
        this.finalScoreElement = document.getElementById('finalScore')!;
        this.startOverlay = document.getElementById('startOverlay')!;
        this.gameOverOverlay = document.getElementById('gameOverOverlay')!;
        this.newHighScoreElement = document.getElementById('newHighScore')!;
        this.pauseIndicator = document.getElementById('pauseIndicator')!;
        this.soundToggle = document.getElementById('soundToggle')!;

        // Load high score
        this.loadHighScore();

        // Setup event listeners
        this.setupEventListeners();

        // Start animation loop
        this.animate(0);
    }

    private loadHighScore(): void {
        const saved = localStorage.getItem('snakeHighScore');
        if (saved) {
            this.highScore = parseInt(saved, 10);
            this.highScoreElement.textContent = this.highScore.toString();
        }
    }

    private saveHighScore(): void {
        localStorage.setItem('snakeHighScore', this.highScore.toString());
    }

    private setupEventListeners(): void {
        // Keyboard controls
        document.addEventListener('keydown', (e) => this.handleKeyDown(e));

        // Button controls
        document.getElementById('startButton')!.addEventListener('click', () => this.startGame());
        document.getElementById('restartButton')!.addEventListener('click', () => this.startGame());
        document.getElementById('pauseButton')!.addEventListener('click', () => this.togglePause());
        this.soundToggle.addEventListener('click', () => this.toggleSound());

        // Resume audio context on user interaction
        document.addEventListener('click', () => this.soundManager.resume(), { once: true });
    }

    private handleKeyDown(e: KeyboardEvent): void {
        // Direction controls
        const directionMap: { [key: string]: Direction } = {
            'ArrowUp': 'up', 'KeyW': 'up',
            'ArrowDown': 'down', 'KeyS': 'down',
            'ArrowLeft': 'left', 'KeyA': 'left',
            'ArrowRight': 'right', 'KeyD': 'right'
        };

        const newDirection = directionMap[e.code];
        if (newDirection && this.isRunning && !this.isPaused) {
            // Prevent reversing direction
            const opposites: { [key in Direction]: Direction } = {
                'up': 'down', 'down': 'up', 'left': 'right', 'right': 'left'
            };
            if (opposites[newDirection] !== this.direction) {
                this.nextDirection = newDirection;
            }
            e.preventDefault();
        }

        // Pause control
        if (e.code === 'Space' && this.isRunning) {
            this.togglePause();
            e.preventDefault();
        }

        // Start game with Enter
        if (e.code === 'Enter' && !this.isRunning) {
            this.startGame();
            e.preventDefault();
        }
    }

    private startGame(): void {
        // Reset game state
        this.snake = [
            { x: 5, y: Math.floor(CONFIG.GRID_HEIGHT / 2) },
            { x: 4, y: Math.floor(CONFIG.GRID_HEIGHT / 2) },
            { x: 3, y: Math.floor(CONFIG.GRID_HEIGHT / 2) }
        ];
        this.direction = 'right';
        this.nextDirection = 'right';
        this.score = 0;
        this.gameSpeed = CONFIG.INITIAL_SPEED;
        this.isRunning = true;
        this.isPaused = false;
        this.lastMoveTime = performance.now();
        
        // Clear effects
        this.particles.clear();
        this.screenShake = { x: 0, y: 0, intensity: 0 };
        this.flashIntensity = 0;

        // Spawn initial food
        this.spawnFood();

        // Update UI
        this.scoreElement.textContent = '0';
        this.startOverlay.classList.add('hidden');
        this.gameOverOverlay.classList.add('hidden');
        this.pauseIndicator.classList.add('hidden');

        // Play start sound
        this.soundManager.playStart();
    }

    private togglePause(): void {
        if (!this.isRunning) return;
        
        this.isPaused = !this.isPaused;
        this.pauseIndicator.classList.toggle('hidden', !this.isPaused);
        
        if (!this.isPaused) {
            this.lastMoveTime = performance.now();
        }
        
        this.soundManager.playPause();
    }

    private toggleSound(): void {
        const muted = this.soundManager.toggleMute();
        this.soundToggle.textContent = muted ? '🔇' : '🔊';
        this.soundToggle.classList.toggle('muted', muted);
    }

    private spawnFood(): void {
        let position: Position;
        do {
            position = {
                x: Math.floor(Math.random() * CONFIG.GRID_WIDTH),
                y: Math.floor(Math.random() * CONFIG.GRID_HEIGHT)
            };
        } while (this.isPositionOnSnake(position));

        this.food = {
            ...position,
            type: Math.random() < CONFIG.BONUS_FOOD_CHANCE ? 'bonus' : 'normal',
            pulsePhase: 0
        };
    }

    private isPositionOnSnake(pos: Position): boolean {
        return this.snake.some(segment => segment.x === pos.x && segment.y === pos.y);
    }

    private update(currentTime: number): void {
        if (!this.isRunning || this.isPaused) return;

        const deltaTime = currentTime - this.lastMoveTime;
        
        if (deltaTime >= this.gameSpeed) {
            this.lastMoveTime = currentTime;
            this.moveSnake();
        }

        // Update animations
        this.snakeAnimation += 0.1;
        if (this.food) {
            this.food.pulsePhase += 0.15;
        }

        // Update screen shake
        if (this.screenShake.intensity > 0) {
            this.screenShake.x = (Math.random() - 0.5) * this.screenShake.intensity;
            this.screenShake.y = (Math.random() - 0.5) * this.screenShake.intensity;
            this.screenShake.intensity *= 0.9;
        }

        // Update flash
        if (this.flashIntensity > 0) {
            this.flashIntensity *= 0.85;
        }
    }

    private moveSnake(): void {
        this.direction = this.nextDirection;

        // Calculate new head position
        const head = { ...this.snake[0] };
        switch (this.direction) {
            case 'up': head.y--; break;
            case 'down': head.y++; break;
            case 'left': head.x--; break;
            case 'right': head.x++; break;
        }

        // Check wall collision
        if (head.x < 0 || head.x >= CONFIG.GRID_WIDTH || 
            head.y < 0 || head.y >= CONFIG.GRID_HEIGHT) {
            this.gameOver();
            return;
        }

        // Check self collision
        if (this.isPositionOnSnake(head)) {
            this.gameOver();
            return;
        }

        // Add new head
        this.snake.unshift(head);

        // Emit trail particles from the head
        const headCenterX = head.x * CONFIG.CELL_SIZE + CONFIG.CELL_SIZE / 2;
        const headCenterY = head.y * CONFIG.CELL_SIZE + CONFIG.CELL_SIZE / 2;
        this.particles.emitTrail(headCenterX, headCenterY);

        // Check food collision
        if (this.food && head.x === this.food.x && head.y === this.food.y) {
            this.eatFood();
        } else {
            // Remove tail if not eating
            this.snake.pop();
        }

        // Play move sound occasionally
        if (Math.random() < 0.3) {
            this.soundManager.playMove();
        }
    }

    private eatFood(): void {
        if (!this.food) return;

        const foodCenterX = this.food.x * CONFIG.CELL_SIZE + CONFIG.CELL_SIZE / 2;
        const foodCenterY = this.food.y * CONFIG.CELL_SIZE + CONFIG.CELL_SIZE / 2;

        // Add points
        const points = this.food.type === 'bonus' ? CONFIG.BONUS_FOOD_POINTS : CONFIG.NORMAL_FOOD_POINTS;
        this.score += points;
        this.scoreElement.textContent = this.score.toString();
        this.scoreElement.classList.add('score-pop');
        setTimeout(() => this.scoreElement.classList.remove('score-pop'), 300);

        // Effects
        if (this.food.type === 'bonus') {
            this.particles.emitPowerUp(foodCenterX, foodCenterY);
            this.soundManager.playPowerUp();
            this.flashIntensity = 0.3;
        } else {
            this.particles.emitEat(foodCenterX, foodCenterY);
            this.soundManager.playEat();
        }

        // Increase speed
        this.gameSpeed = Math.max(CONFIG.MIN_SPEED, this.gameSpeed - CONFIG.SPEED_INCREASE);

        // Spawn new food
        this.spawnFood();
    }

    private gameOver(): void {
        this.isRunning = false;
        
        // Death effects
        const headCenterX = this.snake[0].x * CONFIG.CELL_SIZE + CONFIG.CELL_SIZE / 2;
        const headCenterY = this.snake[0].y * CONFIG.CELL_SIZE + CONFIG.CELL_SIZE / 2;
        this.particles.emitDeath(headCenterX, headCenterY);
        this.screenShake.intensity = 20;
        this.flashIntensity = 0.5;
        
        this.soundManager.playGameOver();

        // Update high score
        const isNewHighScore = this.score > this.highScore;
        if (isNewHighScore) {
            this.highScore = this.score;
            this.highScoreElement.textContent = this.highScore.toString();
            this.saveHighScore();
        }

        // Show game over screen after a delay
        setTimeout(() => {
            this.finalScoreElement.textContent = this.score.toString();
            this.newHighScoreElement.classList.toggle('hidden', !isNewHighScore);
            this.gameOverOverlay.classList.remove('hidden');
        }, 500);
    }

    private animate(currentTime: number): void {
        this.update(currentTime);
        this.particles.update(1 / 60); // Fixed delta for particles
        this.render();
        this.animationFrameId = requestAnimationFrame((t) => this.animate(t));
    }

    private render(): void {
        const ctx = this.ctx;
        
        // Apply screen shake
        ctx.save();
        ctx.translate(this.screenShake.x, this.screenShake.y);

        // Clear canvas with fade effect
        ctx.fillStyle = 'rgba(5, 5, 8, 0.3)';
        ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Full clear for crisp rendering
        ctx.fillStyle = '#050508';
        ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        // Draw grid
        this.drawGrid();

        // Draw food
        if (this.food) {
            this.drawFood(this.food);
        }

        // Draw snake
        this.drawSnake();

        // Draw particles
        this.particles.render(ctx);

        // Draw flash effect
        if (this.flashIntensity > 0.01) {
            ctx.fillStyle = `rgba(255, 255, 255, ${this.flashIntensity})`;
            ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        }

        ctx.restore();
    }

    private drawGrid(): void {
        const ctx = this.ctx;
        ctx.strokeStyle = 'rgba(0, 255, 136, 0.05)';
        ctx.lineWidth = 1;

        for (let x = 0; x <= CONFIG.GRID_WIDTH; x++) {
            ctx.beginPath();
            ctx.moveTo(x * CONFIG.CELL_SIZE, 0);
            ctx.lineTo(x * CONFIG.CELL_SIZE, this.canvas.height);
            ctx.stroke();
        }

        for (let y = 0; y <= CONFIG.GRID_HEIGHT; y++) {
            ctx.beginPath();
            ctx.moveTo(0, y * CONFIG.CELL_SIZE);
            ctx.lineTo(this.canvas.width, y * CONFIG.CELL_SIZE);
            ctx.stroke();
        }
    }

    private drawSnake(): void {
        const ctx = this.ctx;
        
        this.snake.forEach((segment, index) => {
            const x = segment.x * CONFIG.CELL_SIZE;
            const y = segment.y * CONFIG.CELL_SIZE;
            const size = CONFIG.CELL_SIZE - 2;
            
            // Calculate color gradient from head to tail
            const progress = index / this.snake.length;
            const hue = 150 - progress * 30; // Green to teal
            const lightness = 60 - progress * 20;
            const saturation = 100 - progress * 30;
            
            // Body glow
            ctx.shadowBlur = 15 - index * 0.3;
            ctx.shadowColor = `hsl(${hue}, ${saturation}%, ${lightness}%)`;
            
            // Draw segment
            ctx.fillStyle = `hsl(${hue}, ${saturation}%, ${lightness}%)`;
            
            if (index === 0) {
                // Head - rounded square with eyes
                const headSize = size + 2;
                ctx.beginPath();
                ctx.roundRect(x, y, headSize, headSize, 6);
                ctx.fill();
                
                // Eyes
                ctx.shadowBlur = 0;
                ctx.fillStyle = '#000';
                const eyeSize = 4;
                const eyeOffset = 5;
                
                let eye1X, eye1Y, eye2X, eye2Y;
                switch (this.direction) {
                    case 'up':
                        eye1X = x + eyeOffset; eye1Y = y + eyeOffset;
                        eye2X = x + headSize - eyeOffset - eyeSize; eye2Y = y + eyeOffset;
                        break;
                    case 'down':
                        eye1X = x + eyeOffset; eye1Y = y + headSize - eyeOffset - eyeSize;
                        eye2X = x + headSize - eyeOffset - eyeSize; eye2Y = y + headSize - eyeOffset - eyeSize;
                        break;
                    case 'left':
                        eye1X = x + eyeOffset; eye1Y = y + eyeOffset;
                        eye2X = x + eyeOffset; eye2Y = y + headSize - eyeOffset - eyeSize;
                        break;
                    case 'right':
                    default:
                        eye1X = x + headSize - eyeOffset - eyeSize; eye1Y = y + eyeOffset;
                        eye2X = x + headSize - eyeOffset - eyeSize; eye2Y = y + headSize - eyeOffset - eyeSize;
                        break;
                }
                
                ctx.beginPath();
                ctx.arc(eye1X + eyeSize / 2, eye1Y + eyeSize / 2, eyeSize / 2, 0, Math.PI * 2);
                ctx.arc(eye2X + eyeSize / 2, eye2Y + eyeSize / 2, eyeSize / 2, 0, Math.PI * 2);
                ctx.fill();
                
                // Eye shine
                ctx.fillStyle = '#fff';
                ctx.beginPath();
                ctx.arc(eye1X + eyeSize / 2 + 1, eye1Y + eyeSize / 2 - 1, 1, 0, Math.PI * 2);
                ctx.arc(eye2X + eyeSize / 2 + 1, eye2Y + eyeSize / 2 - 1, 1, 0, Math.PI * 2);
                ctx.fill();
            } else {
                // Body segments
                const cornerRadius = 4 - progress * 2;
                ctx.beginPath();
                ctx.roundRect(x + 1, y + 1, size, size, Math.max(2, cornerRadius));
                ctx.fill();
            }
        });
        
        ctx.shadowBlur = 0;
    }

    private drawFood(food: Food): void {
        const ctx = this.ctx;
        const x = food.x * CONFIG.CELL_SIZE + CONFIG.CELL_SIZE / 2;
        const y = food.y * CONFIG.CELL_SIZE + CONFIG.CELL_SIZE / 2;
        const pulse = Math.sin(food.pulsePhase) * 0.2 + 1;
        const baseSize = CONFIG.CELL_SIZE / 2 - 2;
        const size = baseSize * pulse;

        if (food.type === 'bonus') {
            // Bonus food - star shape with rainbow effect
            const hue = (food.pulsePhase * 50) % 360;
            ctx.fillStyle = `hsl(${hue}, 100%, 60%)`;
            ctx.shadowBlur = 25;
            ctx.shadowColor = `hsl(${hue}, 100%, 50%)`;
            
            this.drawStar(ctx, x, y, 5, size, size * 0.5);
            
            // Inner glow
            ctx.fillStyle = '#fff';
            this.drawStar(ctx, x, y, 5, size * 0.5, size * 0.25);
        } else {
            // Normal food - glowing circle
            ctx.fillStyle = '#ff0066';
            ctx.shadowBlur = 20;
            ctx.shadowColor = '#ff0066';
            
            ctx.beginPath();
            ctx.arc(x, y, size, 0, Math.PI * 2);
            ctx.fill();
            
            // Inner highlight
            ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
            ctx.beginPath();
            ctx.arc(x - size * 0.2, y - size * 0.2, size * 0.4, 0, Math.PI * 2);
            ctx.fill();
        }
        
        ctx.shadowBlur = 0;
    }

    private drawStar(ctx: CanvasRenderingContext2D, cx: number, cy: number, spikes: number, outerRadius: number, innerRadius: number): void {
        let rot = Math.PI / 2 * 3;
        let x = cx;
        let y = cy;
        const step = Math.PI / spikes;

        ctx.beginPath();
        ctx.moveTo(cx, cy - outerRadius);

        for (let i = 0; i < spikes; i++) {
            x = cx + Math.cos(rot) * outerRadius;
            y = cy + Math.sin(rot) * outerRadius;
            ctx.lineTo(x, y);
            rot += step;

            x = cx + Math.cos(rot) * innerRadius;
            y = cy + Math.sin(rot) * innerRadius;
            ctx.lineTo(x, y);
            rot += step;
        }

        ctx.lineTo(cx, cy - outerRadius);
        ctx.closePath();
        ctx.fill();
    }
}

// Initialize game when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    new SnakeGame();
});
