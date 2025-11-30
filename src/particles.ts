// Particle System for visual effects
export interface Particle {
    x: number;
    y: number;
    vx: number;
    vy: number;
    life: number;
    maxLife: number;
    size: number;
    color: string;
    type: 'circle' | 'square' | 'star';
    rotation: number;
    rotationSpeed: number;
}

export class ParticleSystem {
    private particles: Particle[] = [];
    private readonly colors = {
        eat: ['#00ff88', '#00ffff', '#88ff00', '#ffffff'],
        death: ['#ff0066', '#ff6600', '#ff00ff', '#ffff00'],
        trail: ['#00ff88', '#00cc66', '#009944'],
        powerUp: ['#ffff00', '#ff8800', '#ff0088', '#00ffff']
    };

    public update(deltaTime: number): void {
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            p.x += p.vx * deltaTime;
            p.y += p.vy * deltaTime;
            p.vy += 200 * deltaTime; // Gravity
            p.life -= deltaTime;
            p.rotation += p.rotationSpeed * deltaTime;

            if (p.life <= 0) {
                this.particles.splice(i, 1);
            }
        }
    }

    public render(ctx: CanvasRenderingContext2D): void {
        for (const p of this.particles) {
            const alpha = Math.max(0, p.life / p.maxLife);
            ctx.save();
            ctx.translate(p.x, p.y);
            ctx.rotate(p.rotation);
            ctx.globalAlpha = alpha;

            // Add glow effect
            ctx.shadowBlur = 10;
            ctx.shadowColor = p.color;

            ctx.fillStyle = p.color;

            switch (p.type) {
                case 'circle':
                    ctx.beginPath();
                    ctx.arc(0, 0, p.size * alpha, 0, Math.PI * 2);
                    ctx.fill();
                    break;
                case 'square':
                    const size = p.size * alpha;
                    ctx.fillRect(-size / 2, -size / 2, size, size);
                    break;
                case 'star':
                    this.drawStar(ctx, 0, 0, 5, p.size * alpha, p.size * alpha * 0.5);
                    break;
            }

            ctx.restore();
        }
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

    // Emit particles when eating food
    public emitEat(x: number, y: number): void {
        const count = 20;
        for (let i = 0; i < count; i++) {
            const angle = (Math.PI * 2 * i) / count + Math.random() * 0.3;
            const speed = 100 + Math.random() * 150;
            this.particles.push({
                x,
                y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed - 50,
                life: 0.5 + Math.random() * 0.5,
                maxLife: 1,
                size: 4 + Math.random() * 6,
                color: this.colors.eat[Math.floor(Math.random() * this.colors.eat.length)],
                type: Math.random() > 0.5 ? 'circle' : 'star',
                rotation: Math.random() * Math.PI * 2,
                rotationSpeed: (Math.random() - 0.5) * 10
            });
        }
    }

    // Emit particles on death
    public emitDeath(x: number, y: number): void {
        const count = 50;
        for (let i = 0; i < count; i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = 50 + Math.random() * 200;
            this.particles.push({
                x,
                y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed - 100,
                life: 0.8 + Math.random() * 0.7,
                maxLife: 1.5,
                size: 5 + Math.random() * 10,
                color: this.colors.death[Math.floor(Math.random() * this.colors.death.length)],
                type: ['circle', 'square', 'star'][Math.floor(Math.random() * 3)] as Particle['type'],
                rotation: Math.random() * Math.PI * 2,
                rotationSpeed: (Math.random() - 0.5) * 15
            });
        }
    }

    // Trail particle effect
    public emitTrail(x: number, y: number): void {
        if (Math.random() > 0.3) return; // Reduce trail density
        this.particles.push({
            x: x + (Math.random() - 0.5) * 5,
            y: y + (Math.random() - 0.5) * 5,
            vx: (Math.random() - 0.5) * 20,
            vy: (Math.random() - 0.5) * 20,
            life: 0.3 + Math.random() * 0.2,
            maxLife: 0.5,
            size: 2 + Math.random() * 3,
            color: this.colors.trail[Math.floor(Math.random() * this.colors.trail.length)],
            type: 'circle',
            rotation: 0,
            rotationSpeed: 0
        });
    }

    // Power up collection effect
    public emitPowerUp(x: number, y: number): void {
        const count = 30;
        for (let i = 0; i < count; i++) {
            const angle = (Math.PI * 2 * i) / count;
            const speed = 150 + Math.random() * 100;
            this.particles.push({
                x,
                y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                life: 0.6 + Math.random() * 0.4,
                maxLife: 1,
                size: 6 + Math.random() * 8,
                color: this.colors.powerUp[Math.floor(Math.random() * this.colors.powerUp.length)],
                type: 'star',
                rotation: Math.random() * Math.PI * 2,
                rotationSpeed: (Math.random() - 0.5) * 12
            });
        }
    }

    public clear(): void {
        this.particles = [];
    }
}
