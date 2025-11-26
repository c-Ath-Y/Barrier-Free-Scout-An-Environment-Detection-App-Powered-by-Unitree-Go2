
import React, { useState, useEffect } from 'react';
import { AnimatePresence } from 'framer-motion';
import VideoOverlay from './components/VideoOverlay';
import ControlPanel from './components/ControlPanel';
import SettingsModal from './components/SettingsModal';
import ToastContainer, { ToastMsg } from './components/ToastContainer';
import { rosService } from './services/rosService';
import { sendMessageToGemini } from './services/geminiService';
import { DetectionObject, RobotStatus, InspectionReport } from './types';
import { Battery, Wifi, Activity, MapPin, Settings, AlertOctagon, X, Scan } from 'lucide-react';
import { SCENES } from './constants';

const App: React.FC = () => {
  // App State
  const [telemetry, setTelemetry] = useState<RobotStatus>({
    battery: 100,
    speed: 0,
    mode: 'manual',
    connection: 'disconnected',
    position: { x: 0, y: 0, z: 0 }
  });
  const [detections, setDetections] = useState<DetectionObject[]>([]);
  // Initialize with the first scene image immediately to avoid black screen
  const [videoUrl, setVideoUrl] = useState<string>(SCENES[0].imageUrl);
  const [isScanning, setIsScanning] = useState(false);
  const [report, setReport] = useState<InspectionReport | null>(null);
  const [currentSceneIdx, setCurrentSceneIdx] = useState(0);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMsg[]>([]);
  
  // Camera/Gimbal State (Range -1 to 1)
  const [cameraView, setCameraView] = useState({ yaw: 0, pitch: 0 });

  // Initialize ROS Connection
  useEffect(() => {
    rosService.setCallbacks(
      (status) => setTelemetry(status),
      (dets) => setDetections(dets),
      (url) => setVideoUrl(url)
    );
    rosService.connect().then(() => {
        addToast('success', '已连接至 Unitree Go2 机器狗');
    });
    return () => rosService.disconnect();
  }, []);

  // Keyboard Control Effect
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
        if (isSettingsOpen || report) return; // Disable when modals open

        const STEP = 0.1;
        switch(e.key.toLowerCase()) {
            case 'w': rosService.sendVelocityCommand(0.5, 0); break;
            case 's': rosService.sendVelocityCommand(-0.5, 0); break;
            case 'a': rosService.sendVelocityCommand(0, 0.5); break;
            case 'd': rosService.sendVelocityCommand(0, -0.5); break;
            case 'arrowleft': 
                setCameraView(p => ({...p, yaw: Math.max(-1, p.yaw - STEP)}));
                break;
            case 'arrowright': 
                setCameraView(p => ({...p, yaw: Math.min(1, p.yaw + STEP)}));
                break;
            case 'arrowup': 
                setCameraView(p => ({...p, pitch: Math.min(1, p.pitch + STEP)}));
                break;
            case 'arrowdown': 
                setCameraView(p => ({...p, pitch: Math.max(-1, p.pitch - STEP)}));
                break;
        }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
        if (['w','a','s','d'].includes(e.key.toLowerCase())) {
            rosService.sendVelocityCommand(0, 0);
        }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
        window.removeEventListener('keydown', handleKeyDown);
        window.removeEventListener('keyup', handleKeyUp);
    };
  }, [isSettingsOpen, report]);

  const addToast = (type: 'info'|'success'|'warning', text: string) => {
      const id = Date.now();
      setToasts(prev => [...prev, { id, type, text }]);
      setTimeout(() => {
          setToasts(prev => prev.filter(t => t.id !== id));
      }, 3000);
  };

  // Handle Scene Switching (Demo Feature)
  const handleNextScene = () => {
    const nextIdx = (currentSceneIdx + 1) % SCENES.length;
    setCurrentSceneIdx(nextIdx);
    rosService.switchScene(nextIdx);
    setReport(null); // Clear old report
    addToast('info', `场景已切换: ${SCENES[nextIdx].name}`);
  };

  // One-click Detection Logic
  const handleScan = async () => {
    setIsScanning(true);
    addToast('info', '正在进行全域扫描...');
    // Simulate scanning delay
    setTimeout(async () => {
        setIsScanning(false);
        addToast('success', '扫描完成，发现新的无障碍设施');
    }, 2000);
  };

  // Report Generation Logic using Gemini
  const handleGenerateReport = async () => {
    if (isScanning) return;
    setIsScanning(true);
    addToast('info', 'AI 正在分析场景数据...');
    
    // Construct prompt context from current detections
    const scene = SCENES[currentSceneIdx];
    const detectionContext = scene.detections.map(d => 
        `${d.label}: ${d.message || ''}, 尺寸信息: ${JSON.stringify(d.dimensions)}`
    ).join('; ');

    const prompt = `
      当前场景：${scene.name}。
      检测到的对象数据：${detectionContext}。
      请生成一份无障碍设施合规性检测报告。
    `;

    try {
        const analysis = await sendMessageToGemini([], prompt);
        
        const newReport: InspectionReport = {
            id: `RPT-${Date.now()}`,
            timestamp: new Date().toLocaleString(),
            location: scene.name,
            target: scene.detections[0]?.label || '未知区域',
            measurements: detectionContext,
            compliance: scene.detections.every(d => d.status !== 'violation'),
            standardRef: 'GB55019-2021',
            aiAnalysis: analysis || '无法连接到AI服务器',
            imageUrl: scene.imageUrl
        };
        setReport(newReport);
        addToast('success', '合规性报告已生成');
        // Simulate TTS
        rosService.sendTTS(`检测完成。结论：${newReport.compliance ? '合规' : '存在违规项'}。`);
    } catch (e) {
        console.error(e);
        addToast('warning', 'AI 分析服务连接失败');
    } finally {
        setIsScanning(false);
    }
  };

  return (
    <div className="flex flex-col h-screen bg-black text-white overflow-hidden relative selection:bg-hud-cyan selection:text-black">
      
      {/* Toast Notifications */}
      <ToastContainer toasts={toasts} />

      {/* 1. Header (Status Bar) */}
      <header className="h-16 border-b border-slate-800 bg-hud-dark/95 flex items-center justify-between px-6 z-20 shadow-lg shadow-cyan-900/10">
         <div className="flex items-center gap-3">
             <div className="bg-hud-cyan/10 p-2 rounded-lg border border-hud-cyan/30">
                <Scan className="w-6 h-6 text-hud-cyan" />
             </div>
             <div className="flex flex-col justify-center">
                <h1 className="font-bold text-xl tracking-wide text-white leading-none">
                    无障碍环境<span className="text-hud-cyan">智能检测平台</span>
                </h1>
                <span className="text-[10px] text-slate-400 font-mono tracking-widest mt-1">
                    UNITREE GO2 INTELLIGENT BARRIER-FREE SYSTEM
                </span>
             </div>
         </div>

         {/* Location/Scene Switcher for Demo */}
         <div 
            onClick={handleNextScene}
            className="hidden md:flex items-center gap-2 px-4 py-1.5 bg-slate-800/50 rounded-full cursor-pointer hover:bg-slate-700 hover:border-hud-cyan/50 transition-all border border-slate-600 group"
         >
            <MapPin className="w-3 h-3 text-hud-warning group-hover:animate-bounce" />
            <span className="text-xs font-bold text-slate-200 group-hover:text-white">{SCENES[currentSceneIdx].name} (点击切换)</span>
         </div>

         <div className="flex items-center gap-6 text-xs font-mono">
             <div className="hidden md:flex flex-col items-end">
                 <span className="text-slate-500 text-[10px]">MODE</span>
                 <span className="text-hud-green font-bold">{telemetry.mode.toUpperCase()}</span>
             </div>
             <div className="h-6 w-[1px] bg-slate-800 hidden md:block"></div>
             
             <div className="flex items-center gap-2">
                 <Wifi className={`w-5 h-5 ${telemetry.connection === 'connected' ? 'text-hud-cyan' : 'text-red-500'}`} />
                 <span className="hidden sm:inline font-bold">LINK_OK</span>
             </div>
             <div className="flex items-center gap-2">
                 <div className="relative">
                    <Battery className={`w-5 h-5 ${telemetry.battery < 20 ? 'text-red-500' : 'text-hud-green'}`} />
                    <span className={`absolute top-0 right-0 h-2 w-2 rounded-full ${telemetry.battery < 20 ? 'bg-red-500' : 'bg-hud-green'} animate-pulse`}></span>
                 </div>
                 <span className="font-bold">{telemetry.battery.toFixed(0)}%</span>
             </div>
             <button onClick={() => setIsSettingsOpen(true)} className="outline-none focus:scale-110 transition-transform">
                <Settings className="w-6 h-6 text-slate-400 cursor-pointer hover:text-white hover:rotate-90 transition-transform" />
             </button>
         </div>
      </header>

      {/* 2. Main Content (Video + Controls) */}
      <main className="flex-1 flex flex-col md:flex-row gap-4 p-4 relative overflow-hidden">
         
         {/* Video Feed Area */}
         <div className="flex-1 relative rounded-xl overflow-hidden border border-slate-800 bg-black shadow-2xl">
            <VideoOverlay 
                imageUrl={videoUrl} 
                detections={detections}
                isScanning={isScanning}
                cameraView={cameraView}
            />
            {/* Overlay Info Top Left */}
            <div className="absolute top-4 left-4 flex flex-col gap-1 pointer-events-none z-10">
                <div className="text-hud-cyan font-mono text-xs bg-black/60 border-l-2 border-hud-cyan px-2 py-1 backdrop-blur-sm">CAM_01: REALSENSE_D435I</div>
                <div className="text-hud-cyan font-mono text-xs bg-black/60 border-l-2 border-hud-cyan px-2 py-1 backdrop-blur-sm">LIDAR: MID-360 ACTIVE</div>
                <div className="text-hud-cyan font-mono text-xs bg-black/60 border-l-2 border-hud-warning px-2 py-1 mt-1 backdrop-blur-sm">
                   GIMBAL: P{cameraView.pitch.toFixed(1)} / Y{cameraView.yaw.toFixed(1)}
                </div>
            </div>
         </div>
      </main>
      
      {/* 3. Bottom Control Panel */}
      <div className="h-64 md:h-72 p-4 bg-black border-t border-slate-800 z-20">
          <ControlPanel 
            onScan={handleScan}
            isScanning={isScanning}
            onGenerateReport={handleGenerateReport}
            onCameraChange={(yaw, pitch) => setCameraView({ yaw, pitch })}
          />
      </div>

      {/* 4. Report Modal Overlay */}
      {report && (
        <div className="absolute inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-hud-dark border border-slate-600 w-full max-w-2xl rounded-xl shadow-2xl flex flex-col max-h-[90vh]">
                <div className="flex items-center justify-between p-4 border-b border-slate-700 bg-slate-900 rounded-t-xl">
                    <h2 className="text-xl font-bold text-white flex items-center gap-2">
                        <Activity className="w-5 h-5 text-hud-cyan" />
                        无障碍设施合规性检测报告
                    </h2>
                    <button onClick={() => setReport(null)} className="p-2 hover:bg-slate-700 rounded-full">
                        <X className="w-5 h-5 text-slate-400" />
                    </button>
                </div>
                
                <div className="p-6 overflow-y-auto font-sans space-y-4">
                    <div className="grid grid-cols-2 gap-4 text-sm">
                        <div className="bg-slate-800 p-3 rounded border border-slate-700">
                            <span className="text-slate-400 block mb-1 text-xs uppercase tracking-wider">检测时间</span>
                            <span className="text-white font-mono">{report.timestamp}</span>
                        </div>
                        <div className="bg-slate-800 p-3 rounded border border-slate-700">
                            <span className="text-slate-400 block mb-1 text-xs uppercase tracking-wider">检测地点</span>
                            <span className="text-white font-bold">{report.location}</span>
                        </div>
                    </div>

                    <div className="border border-slate-700 rounded-lg p-5 bg-slate-800/30">
                        <h3 className="font-bold text-hud-cyan mb-3 flex items-center gap-2">
                            <Scan className="w-4 h-4" /> AI 智能分析结论
                        </h3>
                        <div className="text-sm leading-relaxed text-slate-200 whitespace-pre-wrap font-sans">
                            {report.aiAnalysis}
                        </div>
                    </div>
                    
                    <div className="flex items-center gap-2 text-xs text-slate-500 mt-4 border-t border-slate-800 pt-4">
                        <span className="bg-slate-800 px-2 py-1 rounded border border-slate-700">参考标准: {report.standardRef}</span>
                        <span className="flex-1"></span>
                        <span className="italic">Generated by Unitree Go2 Edge AI</span>
                    </div>
                </div>

                <div className="p-4 border-t border-slate-700 bg-slate-900 rounded-b-xl flex justify-end gap-3">
                    <button onClick={() => setReport(null)} className="px-4 py-2 text-sm text-slate-300 hover:text-white transition-colors">关闭</button>
                    <button className="px-6 py-2 bg-hud-cyan text-black font-bold rounded hover:bg-cyan-400 text-sm shadow-[0_0_15px_rgba(0,240,255,0.3)] transition-all">
                        导出 PDF 报告
                    </button>
                </div>
            </div>
        </div>
      )}

      {/* 5. Settings Modal */}
      <AnimatePresence>
        {isSettingsOpen && <SettingsModal onClose={() => setIsSettingsOpen(false)} />}
      </AnimatePresence>

    </div>
  );
};

export default App;
