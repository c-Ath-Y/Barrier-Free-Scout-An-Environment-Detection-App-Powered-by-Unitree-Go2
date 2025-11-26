import React, { useRef, useState, useEffect } from 'react';
import { Mic, Camera, FileText, Video, Eye, Move } from 'lucide-react';
import { rosService } from '../services/rosService';

interface Props {
  onScan: () => void;
  isScanning: boolean;
  onGenerateReport: () => void;
  onCameraChange: (yaw: number, pitch: number) => void;
}

// Reusable Joystick Component
const Joystick: React.FC<{
  label: string;
  color: string;
  icon: React.ReactNode;
  onMove: (x: number, y: number) => void;
  onStop: () => void;
}> = ({ label, color, icon, onMove, onStop }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);

  const handleStart = () => setIsDragging(true);
  
  const handleEnd = () => {
    setIsDragging(false);
    setPosition({ x: 0, y: 0 });
    onStop();
  };

  const handleMove = (clientX: number, clientY: number) => {
    if (!isDragging || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    
    const maxDist = rect.width / 2 - 20;
    let deltaX = clientX - centerX;
    let deltaY = clientY - centerY;
    const dist = Math.sqrt(deltaX * deltaX + deltaY * deltaY);
    
    if (dist > maxDist) {
      const angle = Math.atan2(deltaY, deltaX);
      deltaX = Math.cos(angle) * maxDist;
      deltaY = Math.sin(angle) * maxDist;
    }
    
    setPosition({ x: deltaX, y: deltaY });
    // Normalize outputs to -1 to 1
    onMove(deltaX / maxDist, deltaY / maxDist);
  };

  useEffect(() => {
    const onMouseMove = (e: MouseEvent) => handleMove(e.clientX, e.clientY);
    const onTouchMove = (e: TouchEvent) => handleMove(e.touches[0].clientX, e.touches[0].clientY);
    const onEnd = () => handleEnd();

    if (isDragging) {
      window.addEventListener('mousemove', onMouseMove);
      window.addEventListener('mouseup', onEnd);
      window.addEventListener('touchmove', onTouchMove);
      window.addEventListener('touchend', onEnd);
    }
    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onEnd);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onEnd);
    };
  }, [isDragging]);

  return (
    <div className="flex flex-col items-center justify-center relative bg-slate-900/40 rounded-xl border border-slate-700 p-2 overflow-hidden h-full">
         <div className="absolute inset-0 opacity-10" 
            style={{ backgroundImage: 'radial-gradient(circle, #fff 1px, transparent 1px)', backgroundSize: '16px 16px' }}>
        </div>
        <div className="flex items-center gap-2 mb-2 z-10">
             {icon}
             <span className="text-[10px] font-mono uppercase tracking-widest text-gray-400">{label}</span>
        </div>
        
        <div 
          ref={containerRef}
          onMouseDown={handleStart}
          onTouchStart={handleStart}
          className="w-32 h-32 md:w-36 md:h-36 rounded-full border-2 border-slate-600 bg-slate-900/80 relative flex items-center justify-center shadow-inner cursor-pointer z-10"
        >
          {/* Decorative Rings */}
          <div className="absolute inset-0 rounded-full border border-slate-700 opacity-50 scale-75 pointer-events-none"></div>
          
          {/* Active Knob */}
          <div 
            className={`w-12 h-12 rounded-full bg-gradient-to-b from-slate-600 to-slate-800 border border-slate-500 shadow-xl z-20 transition-transform will-change-transform ${!isDragging && 'duration-200 ease-out'}`}
            style={{ transform: `translate(${position.x}px, ${position.y}px)` }}
          >
             <div className="w-full h-full flex items-center justify-center">
                <div className={`w-2 h-2 rounded-full shadow-[0_0_8px] ${color}`}></div>
             </div>
          </div>
        </div>

        {/* Values Display */}
        <div className="mt-2 font-mono text-[10px] text-gray-500 z-10">
             X: {position.x.toFixed(0)} Y: {position.y.toFixed(0)}
        </div>
    </div>
  );
};

const ControlPanel: React.FC<Props> = ({ onScan, isScanning, onGenerateReport, onCameraChange }) => {
  
  const handleMoveRobot = (x: number, y: number) => {
      // x is left/right (angular), y is up/down (linear)
      // Standard Joystick: Up is negative Y in screen coords, but positive Linear Velocity
      rosService.sendVelocityCommand(-y, -x); 
  };

  const handleMoveCamera = (x: number, y: number) => {
      // x is Yaw (Left/Right), y is Pitch (Up/Down)
      // Pass normalized values (-1 to 1) to App state for visual update
      // Up on joystick (negative y) means Pitch Up (positive pitch usually, or look up)
      // Let's map joystick Up (-y) to Looking Up (Positive Pitch shift)
      onCameraChange(x, -y);
      rosService.sendGimbalCommand(-y, x);
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 h-full">
      
      {/* 1. Functional Buttons */}
      <div className="md:col-span-1 bg-hud-dark/80 border border-slate-700 rounded-xl p-4 flex flex-col justify-center gap-3">
        <h3 className="text-gray-400 text-xs font-mono uppercase tracking-widest mb-1">TASK OPS</h3>
        
        <button 
          onClick={onScan}
          disabled={isScanning}
          className={`group relative flex items-center justify-center gap-3 p-3 rounded-lg border transition-all 
            ${isScanning ? 'bg-hud-cyan/10 border-hud-cyan text-hud-cyan' : 'bg-slate-800 border-slate-600 hover:bg-slate-700 hover:border-white text-white'}
          `}
        >
          {isScanning ? (
             <span className="animate-spin rounded-full h-4 w-4 border-2 border-current border-t-transparent"></span>
          ) : (
             <Camera className="w-4 h-4 group-hover:scale-110 transition-transform" />
          )}
          <span className="font-bold text-sm">智能检测</span>
        </button>

        <button 
          onClick={onGenerateReport}
          className="flex items-center justify-center gap-3 p-3 rounded-lg bg-slate-800 border border-slate-600 hover:bg-slate-700 hover:border-white text-white transition-all"
        >
          <FileText className="w-4 h-4" />
          <span className="font-bold text-sm">生成报告</span>
        </button>

        <div className="flex gap-2 mt-auto">
            <button className="flex-1 p-2 rounded bg-slate-800 border border-slate-600 hover:bg-slate-700 text-gray-300 flex justify-center">
                <Mic className="w-4 h-4" />
            </button>
            <button className="flex-1 p-2 rounded bg-slate-800 border border-slate-600 hover:bg-slate-700 text-gray-300 flex justify-center">
                <Video className="w-4 h-4" />
            </button>
        </div>
      </div>

      {/* 2. Movement Joystick */}
      <div className="md:col-span-1">
         <Joystick 
            label="CHASSIS DRIVE" 
            color="bg-hud-cyan shadow-hud-cyan"
            icon={<Move className="w-3 h-3 text-hud-cyan" />}
            onMove={handleMoveRobot}
            onStop={() => rosService.sendVelocityCommand(0,0)}
         />
      </div>

      {/* 3. View/Gimbal Joystick */}
      <div className="md:col-span-1">
         <Joystick 
            label="CAMERA GIMBAL" 
            color="bg-hud-warning shadow-hud-warning"
            icon={<Eye className="w-3 h-3 text-hud-warning" />}
            onMove={handleMoveCamera}
            onStop={() => { /* Gimbal holds position usually, or reset visual if needed */ }}
         />
      </div>

      {/* 4. Logs */}
      <div className="md:col-span-1 bg-hud-dark/80 border border-slate-700 rounded-xl p-4 flex flex-col min-h-0">
        <h3 className="text-gray-400 text-xs font-mono uppercase tracking-widest mb-2">SYSTEM LOGS</h3>
        <div className="flex-1 bg-black/40 rounded border border-slate-800 p-2 font-mono text-[10px] text-green-400 overflow-y-auto leading-relaxed scrollbar-thin scrollbar-thumb-slate-700">
            <p>[SYSTEM] ROS2 Bridge Connected.</p>
            <p>[LIDAR] PointCloud2 stream active.</p>
            <p>[CAMERA] RealSense D435i calibrated.</p>
            {isScanning && <p className="text-yellow-400">[AI] Analyzing scene compliance...</p>}
            <div className="h-4"></div>
        </div>
      </div>
    </div>
  );
};

export default ControlPanel;