
import React, { useRef, useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { DetectionObject } from '../types';
import { Target, AlertTriangle, CheckCircle, Layers, Video, Grid, Signal, Activity } from 'lucide-react';
import MiniMap from './MiniMap';

interface Props {
  imageUrl: string; 
  detections: DetectionObject[];
  isScanning: boolean;
  cameraView: { yaw: number, pitch: number }; // -1 to 1 normalized
}

type ViewMode = 'lidar' | 'rgb';

const VideoOverlay: React.FC<Props> = ({ imageUrl, detections, isScanning, cameraView }) => {
  const [viewMode, setViewMode] = useState<ViewMode>('lidar');
  const [imgError, setImgError] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const requestRef = useRef<number>(0);
  const timeRef = useRef<number>(0);

  // Reset error state when url changes
  useEffect(() => {
    setImgError(false);
  }, [imageUrl]);

  // 3D Engine Constants
  const FOV = 250;
  const VIEW_DISTANCE = 800;
  const SPEED = 2;

  // Main Render Loop (Only active when in LiDAR mode)
  useEffect(() => {
    if (viewMode !== 'lidar') {
        if (requestRef.current) cancelAnimationFrame(requestRef.current);
        return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const render = () => {
      if (!canvas) return;
      
      // Update dimensions
      canvas.width = canvas.parentElement?.clientWidth || 800;
      canvas.height = canvas.parentElement?.clientHeight || 600;
      
      // Calculate Vanishing Point based on Camera View
      // Yaw shifts center X, Pitch shifts center Y
      const cx = (canvas.width / 2) - (cameraView.yaw * 300); // 300 is sensitivity factor
      const cy = (canvas.height / 2) + (cameraView.pitch * 200);

      timeRef.current += 1;
      
      // 1. Clear Background (Digital Twin Style)
      const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
      gradient.addColorStop(0, '#050505');
      gradient.addColorStop(1, '#0a1a1a');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // 2. Draw Perspective Grid (Floor)
      ctx.strokeStyle = '#003300';
      ctx.lineWidth = 1;
      ctx.beginPath();
      
      // Moving Horizontal Lines (Floor Depth)
      const gridOffset = (timeRef.current * SPEED) % 50;
      for (let z = 0; z < VIEW_DISTANCE; z += 50) {
        const depth = z - gridOffset;
        if (depth < 10) continue;
        const scale = FOV / (FOV + depth);
        const y = cy + 100 * scale; // Floor height relative to horizon
        
        ctx.moveTo(0, y);
        ctx.lineTo(canvas.width, y);
      }
      
      // Radial Lines (Floor Perspective)
      for (let x = -1000; x <= 1000; x += 100) {
        // Perspective Projection
        const x1 = cx + x * (FOV / (FOV + VIEW_DISTANCE));
        const y1 = cy + 100 * (FOV / (FOV + VIEW_DISTANCE));
        const x2 = cx + x * (FOV / FOV);
        const y2 = cy + 500; // Extend below screen
        
        ctx.moveTo(cx, cy); // Vanishing point
        ctx.lineTo(x1, y1); // Horizon
        ctx.lineTo(x2, y2);
      }
      ctx.stroke();

      // 3. Draw 3D Scene Objects based on Detections
      const sceneType = detections.length > 0 ? detections[0].label : 'none';
      
      ctx.strokeStyle = '#0aff00';
      ctx.lineWidth = 2;
      ctx.shadowBlur = 10;
      ctx.shadowColor = '#0aff00';

      if (sceneType.includes('坡道')) {
        drawWireframeRamp(ctx, cx, cy, timeRef.current);
      } else if (sceneType.includes('门')) {
        drawWireframeDoor(ctx, cx, cy);
      } else if (sceneType.includes('盲道') || sceneType.includes('障碍')) {
        drawWireframeObstacle(ctx, cx, cy);
      }

      ctx.shadowBlur = 0;

      requestRef.current = requestAnimationFrame(render);
    };

    requestRef.current = requestAnimationFrame(render);
    return () => cancelAnimationFrame(requestRef.current);
  }, [detections, cameraView, viewMode]);

  // --- Helper Drawing Functions ---
  const drawWireframeRamp = (ctx: CanvasRenderingContext2D, cx: number, cy: number, time: number) => {
    ctx.beginPath();
    const width = 200;
    const height = 150;
    const bl = { x: cx - width/2, y: cy + 100 };
    const br = { x: cx + width/2, y: cy + 100 };
    const tl = { x: cx - width/4, y: cy - 50 };
    const tr = { x: cx + width/4, y: cy - 50 };
    ctx.moveTo(bl.x, bl.y);
    ctx.lineTo(br.x, br.y);
    ctx.lineTo(tr.x, tr.y - height);
    ctx.lineTo(tl.x, tl.y - height);
    ctx.closePath();
    for(let i=1; i<5; i++) {
        const t = i/5;
        const lx = bl.x + (tl.x - bl.x) * t;
        const ly = bl.y + (tl.y - height - bl.y) * t;
        const rx = br.x + (tr.x - br.x) * t;
        const ry = br.y + (tr.y - height - br.y) * t;
        ctx.moveTo(lx, ly);
        ctx.lineTo(rx, ry);
    }
    ctx.stroke();
    ctx.fillStyle = 'rgba(0, 255, 0, 0.1)';
    ctx.fill();
  };

  const drawWireframeDoor = (ctx: CanvasRenderingContext2D, cx: number, cy: number) => {
    const width = 120;
    const height = 250;
    const drawRect = (x: number, y: number, w: number, h: number) => {
        ctx.rect(x - w/2, y - h, w, h);
    };
    ctx.beginPath();
    drawRect(cx, cy + 100, width, height);
    drawRect(cx, cy + 90, width * 0.8, height * 0.8);
    ctx.moveTo(cx - width/2, cy + 100);
    ctx.lineTo(cx - width*0.4, cy + 90);
    ctx.moveTo(cx + width/2, cy + 100);
    ctx.lineTo(cx + width*0.4, cy + 90);
    ctx.moveTo(cx - width/2, cy + 100 - height);
    ctx.lineTo(cx - width*0.4, cy + 90 - height*0.8);
    ctx.moveTo(cx + width/2, cy + 100 - height);
    ctx.lineTo(cx + width*0.4, cy + 90 - height*0.8);
    ctx.stroke();
  };

  const drawWireframeObstacle = (ctx: CanvasRenderingContext2D, cx: number, cy: number) => {
    const size = 80;
    const yBase = cy + 100;
    ctx.beginPath();
    ctx.rect(cx - size/2, yBase - size, size, size);
    ctx.moveTo(cx - size/2, yBase - size);
    ctx.lineTo(cx - size/4, yBase - size - size/2);
    ctx.lineTo(cx + size*0.75, yBase - size - size/2);
    ctx.lineTo(cx + size/2, yBase - size);
    ctx.moveTo(cx + size/2, yBase - size);
    ctx.lineTo(cx + size*0.75, yBase - size - size/2);
    ctx.lineTo(cx + size*0.75, yBase - size/2);
    ctx.lineTo(cx + size/2, yBase);
    ctx.stroke();
    ctx.strokeStyle = '#ffff00';
    ctx.beginPath();
    ctx.moveTo(cx - size/2 + 10, yBase);
    ctx.lineTo(cx - size/2 + 30, yBase - size);
    ctx.stroke();
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'compliant': return 'border-hud-green text-hud-green shadow-[0_0_10px_#0aff00]';
      case 'violation': return 'border-hud-red text-hud-red shadow-[0_0_10px_#ff2a2a]';
      case 'warning': return 'border-hud-warning text-hud-warning shadow-[0_0_10px_#ffcc00]';
      default: return 'border-hud-cyan text-hud-cyan';
    }
  };

  return (
    <div className="relative w-full h-full bg-black overflow-hidden rounded-xl border border-gray-800 shadow-2xl group">
      
      {/* 0. View Mode Toggle (Top Center) */}
      <div className="absolute top-4 left-1/2 transform -translate-x-1/2 z-40 flex bg-slate-900/90 rounded-lg p-1 border border-slate-700 backdrop-blur-md shadow-lg">
          <button 
             onClick={() => setViewMode('rgb')}
             className={`flex items-center gap-2 px-4 py-1.5 rounded text-xs font-bold transition-all ${viewMode === 'rgb' ? 'bg-hud-cyan text-black shadow-[0_0_10px_rgba(0,240,255,0.4)]' : 'text-slate-400 hover:text-white'}`}
          >
              <Video className="w-3 h-3" /> RGB影像
          </button>
          <div className="w-[1px] bg-slate-700 mx-1"></div>
          <button 
             onClick={() => setViewMode('lidar')}
             className={`flex items-center gap-2 px-4 py-1.5 rounded text-xs font-bold transition-all ${viewMode === 'lidar' ? 'bg-hud-cyan text-black shadow-[0_0_10px_rgba(0,240,255,0.4)]' : 'text-slate-400 hover:text-white'}`}
          >
              <Grid className="w-3 h-3" /> LiDAR点云
          </button>
      </div>

      {/* 1. Visual Layer (Simulate Gimbal Movement by shifting container) */}
      <motion.div 
         className="absolute inset-0 w-full h-full"
         animate={{ 
             // We shift the image/canvas slightly opposite to camera movement to simulate "looking"
             // Scale ensures we don't see black edges when shifting
             x: -cameraView.yaw * 300, 
             y: cameraView.pitch * 200,
             scale: 1.2
         }}
         transition={{ type: "spring", stiffness: 120, damping: 20 }}
      >
          {viewMode === 'lidar' ? (
             <canvas ref={canvasRef} className="w-full h-full" />
          ) : (
             <div className="w-full h-full relative bg-gray-900">
                 {/* Scanlines Effect */}
                 <div className="absolute inset-0 z-10 pointer-events-none opacity-20" style={{ backgroundImage: 'linear-gradient(rgba(18, 16, 16, 0) 50%, rgba(0, 0, 0, 0.25) 50%), linear-gradient(90deg, rgba(255, 0, 0, 0.06), rgba(0, 255, 0, 0.02), rgba(0, 0, 255, 0.06))', backgroundSize: '100% 2px, 3px 100%' }}></div>
                 
                 {!imgError ? (
                     <img 
                        src={imageUrl} 
                        alt="Robot Feed" 
                        onError={() => setImgError(true)}
                        className="w-full h-full object-cover opacity-90 transition-opacity duration-300"
                     />
                 ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center bg-black">
                        <Signal className="w-16 h-16 text-red-600 animate-pulse mb-4" />
                        <div className="text-red-500 font-mono text-xl tracking-widest font-bold">SIGNAL LOST</div>
                        <div className="text-red-800 font-mono text-xs mt-2">RECONNECTING VIDEO STREAM...</div>
                    </div>
                 )}
                 {/* Darken overlay for HUD readability */}
                 <div className="absolute inset-0 bg-black/10 z-0"></div>
             </div>
          )}

          {/* 2. AR Annotations Layer (Attached to the world view) */}
          <AnimatePresence>
            {detections.map((det) => (
              <motion.div
                key={det.id}
                initial={{ opacity: 0, scale: 0.9, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.4, ease: "easeOut" }}
                className={`absolute border bg-black/40 backdrop-blur-sm z-20 ${getStatusColor(det.status)}`}
                style={{
                  left: `${det.bbox.x}%`,
                  top: `${det.bbox.y}%`,
                  width: `${det.bbox.w}%`,
                  height: `${det.bbox.h}%`,
                }}
              >
                {/* 3D Box Corners Effect */}
                <div className="absolute -top-1 -left-1 w-3 h-3 border-t-2 border-l-2 border-current"></div>
                <div className="absolute -top-1 -right-1 w-3 h-3 border-t-2 border-r-2 border-current"></div>
                <div className="absolute -bottom-1 -left-1 w-3 h-3 border-b-2 border-l-2 border-current"></div>
                <div className="absolute -bottom-1 -right-1 w-3 h-3 border-b-2 border-r-2 border-current"></div>

                {/* Label Tag */}
                <div className={`absolute -top-10 left-0 flex flex-col items-start`}>
                   <div className="flex items-center gap-2 px-3 py-1 bg-slate-900/90 border border-current text-xs font-bold uppercase tracking-wider text-white shadow-lg">
                      {det.status === 'compliant' && <CheckCircle className="w-3 h-3 text-hud-green" />}
                      {det.status === 'violation' && <AlertTriangle className="w-3 h-3 text-hud-red" />}
                      <span>{det.label}</span>
                      <span className="text-gray-400 font-mono">{(det.confidence * 100).toFixed(0)}%</span>
                   </div>
                   <div className="h-4 w-[1px] bg-current ml-4"></div>
                </div>

                {/* Measurement Data Overlay (Floating in center of box) */}
                {det.dimensions && (
                  <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 text-center pointer-events-none z-30">
                     <div className="bg-black/80 border border-slate-600 px-2 py-1 rounded text-[10px] text-hud-cyan font-mono shadow-xl backdrop-blur-md">
                       {det.dimensions.width && <div className="flex justify-between gap-2"><span>WIDTH</span> <span>{det.dimensions.width}cm</span></div>}
                       {det.dimensions.height && <div className="flex justify-between gap-2"><span>HEIGHT</span> <span>{det.dimensions.height}cm</span></div>}
                       {det.dimensions.slope && <div className="flex justify-between gap-2"><span>SLOPE</span> <span>{det.dimensions.slope}°</span></div>}
                     </div>
                  </div>
                )}
                
                {/* Status Message */}
                {det.message && (
                   <div className={`absolute -bottom-8 left-0 right-0 text-center text-[10px] font-mono py-1 px-2 uppercase tracking-wide
                     ${det.status === 'violation' ? 'bg-red-900/80 text-white border border-red-500' : 'bg-slate-900/80 text-green-400 border border-green-500'}`}>
                     {det.message}
                   </div>
                )}
              </motion.div>
            ))}
          </AnimatePresence>
      </motion.div>
      
      {/* 3. Grid Overlay (Static HUD) */}
      <div className="absolute inset-0 pointer-events-none z-0" 
           style={{ backgroundImage: 'linear-gradient(rgba(0, 240, 255, 0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(0, 240, 255, 0.03) 1px, transparent 1px)', backgroundSize: '40px 40px' }}>
      </div>

      {/* 4. Scanning Effect */}
      {isScanning && (
        <div className="absolute inset-0 pointer-events-none z-10">
           <div className="w-full h-2 bg-hud-cyan/30 shadow-[0_0_20px_#00f0ff] animate-scan backdrop-blur-sm"></div>
        </div>
      )}

      {/* 5. HUD Overlay Elements (Fixed on screen) */}
      <div className="absolute top-4 right-4 flex flex-col gap-2 items-end pointer-events-none z-20">
          <div className="flex items-center gap-2 text-hud-cyan text-xs font-mono bg-black/40 px-2 py-1 rounded border border-hud-cyan/30">
              <Layers className="w-4 h-4" />
              <span>LIDAR_PC2: {viewMode === 'lidar' ? 'ACTIVE' : 'BACKGROUND'}</span>
          </div>
          <div className="flex items-center gap-2 text-hud-cyan text-xs font-mono bg-black/40 px-2 py-1 rounded border border-hud-cyan/30">
              <Video className="w-4 h-4" />
              <span>RGB_STREAM: {viewMode === 'rgb' ? 'ACTIVE' : 'STANDBY'}</span>
          </div>
          <div className="flex items-center gap-2 text-hud-cyan text-xs font-mono bg-black/40 px-2 py-1 rounded border border-hud-cyan/30">
              <Activity className="w-4 h-4 animate-pulse" />
              <span>SLAM_POSE: TRACKING</span>
          </div>
      </div>

      {/* 6. Mini-Map (Bottom Right) */}
      <div className="absolute bottom-4 right-4 z-30 pointer-events-auto">
        <MiniMap yaw={cameraView.yaw * Math.PI} />
      </div>

      {/* Central Crosshair */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-40 z-10">
        <Target className="w-16 h-16 text-hud-cyan" strokeWidth={0.5} />
        <div className="w-1 h-1 bg-hud-cyan rounded-full absolute"></div>
      </div>
      
    </div>
  );
};

export default VideoOverlay;
