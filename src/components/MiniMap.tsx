
import React, { useEffect, useRef } from 'react';
import { Compass } from 'lucide-react';

interface Props {
  yaw: number; // Robot orientation in radians or normalized -1 to 1
}

const MiniMap: React.FC<Props> = ({ yaw }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const obstacles: {x: number, y: number}[] = [];

    // Generate static simulated obstacles (map features)
    // Seeding with some fixed pattern to look like a room/corridor
    obstacles.push({x: 30, y: 30}, {x: 40, y: 30}, {x: 50, y: 30});
    obstacles.push({x: -30, y: 40}, {x: -30, y: 50}, {x: -30, y: 60});
    obstacles.push({x: 10, y: -50}, {x: 20, y: -50});

    const render = () => {
        if (!canvas || !ctx) return;
        
        const w = canvas.width;
        const h = canvas.height;
        const cx = w / 2;
        const cy = h / 2;

        // 1. Map Background (Dark Slate)
        ctx.fillStyle = '#0f172a'; // Slate-900 background
        ctx.fillRect(0, 0, w, h);

        // 2. Rotating Grid System
        // We simulate "Course Up" view: Robot is fixed Up, World rotates
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(-yaw); // Rotate world opposite to robot yaw

        // Draw Grid
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.15)'; // faint sky blue
        ctx.lineWidth = 1;
        const gridSize = 20;
        const range = 6; // Draw enough grid to cover rotation
        
        ctx.beginPath();
        for(let i = -range; i <= range; i++) {
            // Vertical lines
            ctx.moveTo(i * gridSize, -100);
            ctx.lineTo(i * gridSize, 100);
            // Horizontal lines
            ctx.moveTo(-100, i * gridSize);
            ctx.lineTo(100, i * gridSize);
        }
        ctx.stroke();

        // 3. Map Features (Obstacles)
        ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
        obstacles.forEach(obs => {
             // Draw rectangles for map features
             ctx.fillRect(obs.x - 2, obs.y - 2, 5, 5);
        });
        
        ctx.restore(); // End world rotation

        // 4. Compass Ring (Rotating)
        // We draw the compass letters rotating around the edge
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(-yaw); // Rotate compass with world
        
        ctx.font = 'bold 10px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#00f0ff'; // Cyan
        
        const radius = w/2 - 10;
        // North
        ctx.fillStyle = '#ef4444'; // Red for North
        ctx.fillText('N', 0, -radius);
        // Others
        ctx.fillStyle = '#00f0ff';
        ctx.fillText('S', 0, radius);
        ctx.fillText('E', radius, 0);
        ctx.fillText('W', -radius, 0);
        
        // Draw little tick marks
        ctx.strokeStyle = '#00f0ff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        [0, 90, 180, 270].forEach(deg => {
            const rad = deg * Math.PI / 180;
            const x = Math.sin(rad) * radius; // x corresponds to sin in canvas if 0 is top? No.
            // Canvas 0 angle is 3 o'clock (Right). 
            // So N (-90deg or -PI/2) is x=0, y=-r.
            // Let's just use rotation
            ctx.save();
            ctx.rotate(rad - Math.PI/2); // Align with top
            ctx.moveTo(0, -radius + 6);
            ctx.lineTo(0, -radius - 2);
            ctx.stroke();
            ctx.restore();
        });
        ctx.restore();

        // 5. Robot Icon (Fixed Center Up)
        ctx.save();
        ctx.translate(cx, cy);
        ctx.fillStyle = '#0aff00'; // Green
        ctx.shadowBlur = 10;
        ctx.shadowColor = '#0aff00';
        ctx.beginPath();
        // Arrow shape
        ctx.moveTo(0, -8);
        ctx.lineTo(6, 8);
        ctx.lineTo(0, 5);
        ctx.lineTo(-6, 8);
        ctx.closePath();
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.restore();
        
        // Border Ring
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy, w/2 - 1, 0, Math.PI*2);
        ctx.stroke();

        requestAnimationFrame(render);
    };

    const handle = requestAnimationFrame(render);
    return () => cancelAnimationFrame(handle);
  }, [yaw]);

  return (
    <div className="relative w-32 h-32 md:w-40 md:h-40 rounded-full border border-slate-600 bg-slate-900 shadow-2xl overflow-hidden backdrop-blur-md">
       <canvas ref={canvasRef} width={160} height={160} className="w-full h-full" />
       {/* Glass reflection effect */}
       <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-transparent via-white/5 to-transparent pointer-events-none"></div>
    </div>
  );
};

export default MiniMap;
