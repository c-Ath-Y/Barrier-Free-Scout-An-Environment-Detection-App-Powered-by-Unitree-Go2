
import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { X, Bluetooth, Wifi, Activity, Cpu, Volume2, Eye, Server, RefreshCw, Check, AlertCircle } from 'lucide-react';

interface Props {
  onClose: () => void;
}

type TabId = 'connection' | 'diagnostics' | 'ai' | 'general';

const SettingsModal: React.FC<Props> = ({ onClose }) => {
  const [activeTab, setActiveTab] = useState<TabId>('connection');
  
  // MOCK STATE FOR DEMO
  const [isScanningBle, setIsScanningBle] = useState(false);
  const [bleDevices, setBleDevices] = useState<{name: string, id: string}[]>([]);
  const [selectedModel, setSelectedModel] = useState('yolov8');
  const [confidence, setConfidence] = useState(75);

  const handleScanBle = () => {
    setIsScanningBle(true);
    setBleDevices([]);
    setTimeout(() => {
        setBleDevices([
            { name: 'Unitree-Go2-3A2F', id: 'BLE_01' },
            { name: 'Unitree-Go2-Remote', id: 'BLE_02' }
        ]);
        setIsScanningBle(false);
    }, 2000);
  };

  const renderContent = () => {
    switch(activeTab) {
        case 'connection':
            return (
                <div className="space-y-6">
                    <div className="bg-slate-800/50 p-4 rounded-lg border border-slate-700">
                        <h3 className="text-hud-cyan font-bold flex items-center gap-2 mb-4">
                            <Bluetooth className="w-5 h-5" /> 蓝牙直连 (BLE)
                        </h3>
                        <div className="flex gap-2 mb-4">
                            <button 
                                onClick={handleScanBle}
                                disabled={isScanningBle}
                                className="px-4 py-2 bg-blue-600 hover:bg-blue-500 rounded text-sm font-bold flex items-center gap-2 transition-colors disabled:opacity-50"
                            >
                                {isScanningBle ? <RefreshCw className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
                                {isScanningBle ? '扫描中...' : '扫描附近设备'}
                            </button>
                        </div>
                        <div className="space-y-2">
                            {bleDevices.length === 0 && !isScanningBle && (
                                <div className="text-slate-500 text-sm italic py-4 text-center border border-dashed border-slate-700 rounded">
                                    未发现设备，请确保机器狗处于配对模式
                                </div>
                            )}
                            {bleDevices.map(dev => (
                                <div key={dev.id} className="flex items-center justify-between p-3 bg-slate-900 rounded border border-slate-700 hover:border-hud-cyan transition-colors cursor-pointer group">
                                    <div className="flex flex-col">
                                        <span className="font-bold text-white group-hover:text-hud-cyan">{dev.name}</span>
                                        <span className="text-xs text-slate-500">{dev.id} • RSSI -42dBm</span>
                                    </div>
                                    <button className="px-3 py-1 text-xs border border-hud-cyan text-hud-cyan rounded hover:bg-hud-cyan hover:text-black font-bold">连接</button>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="bg-slate-800/50 p-4 rounded-lg border border-slate-700">
                         <h3 className="text-hud-cyan font-bold flex items-center gap-2 mb-4">
                            <Wifi className="w-5 h-5" /> 网络配置 (WebSocket)
                        </h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-xs text-slate-400 mb-1">机器人 IP 地址</label>
                                <input type="text" defaultValue="192.168.12.1" className="w-full bg-slate-900 border border-slate-600 rounded p-2 text-sm text-white focus:border-hud-cyan outline-none" />
                            </div>
                            <div>
                                <label className="block text-xs text-slate-400 mb-1">端口 (Rosbridge)</label>
                                <input type="text" defaultValue="9090" className="w-full bg-slate-900 border border-slate-600 rounded p-2 text-sm text-white focus:border-hud-cyan outline-none" />
                            </div>
                        </div>
                    </div>
                </div>
            );
        case 'diagnostics':
            return (
                <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                        {[
                            { label: 'RealSense D435i', status: '正常', temp: '42°C', fps: '30Hz', icon: <Eye className="w-4 h-4" /> },
                            { label: 'Livox Mid-360', status: '正常', temp: '38°C', fps: '10Hz', icon: <Activity className="w-4 h-4" /> },
                            { label: 'Jetson Orin NX', status: '高负载', temp: '65°C', fps: '-', icon: <Cpu className="w-4 h-4" /> },
                            { label: 'Unitree Motor Driver', status: '正常', temp: '45°C', fps: '500Hz', icon: <Server className="w-4 h-4" /> },
                        ].map((item, idx) => (
                            <div key={idx} className="bg-slate-800 p-3 rounded border border-slate-700 relative overflow-hidden">
                                <div className="flex justify-between items-start mb-2">
                                    <span className="text-slate-400 text-xs flex items-center gap-1">{item.icon} {item.label}</span>
                                    <span className={`text-xs px-1.5 py-0.5 rounded ${item.status === '正常' ? 'bg-green-900 text-green-400' : 'bg-yellow-900 text-yellow-400'}`}>
                                        {item.status}
                                    </span>
                                </div>
                                <div className="flex justify-between items-end">
                                     <span className="text-xl font-mono font-bold text-white">{item.temp}</span>
                                     <span className="text-xs text-slate-500 font-mono">{item.fps}</span>
                                </div>
                            </div>
                        ))}
                    </div>
                    
                    <div className="bg-black p-4 rounded border border-slate-800 font-mono text-xs text-slate-400 h-48 overflow-y-auto">
                        <p className="text-green-500">[10:24:01] System self-check initiated.</p>
                        <p className="text-green-500">[10:24:02] IMU calibration verified (offset &lt; 0.01).</p>
                        <p className="text-yellow-500">[10:24:05] Warning: High CPU usage on Node 'pointcloud_to_laserscan'.</p>
                        <p className="text-green-500">[10:24:06] Battery voltage stable at 24.5V.</p>
                        <p>[10:24:08] Waiting for navigation goal...</p>
                    </div>
                </div>
            );
        case 'ai':
             return (
                <div className="space-y-6">
                    <div>
                        <h3 className="text-white font-bold mb-3">视觉识别模型选择</h3>
                        <div className="space-y-2">
                            {[
                                { id: 'yolov8', name: 'YOLOv11-Edge (推荐)', desc: '速度与精度的最佳平衡，针对 Jetson Orin 优化。' },
                                { id: 'rtdetr', name: 'RT-DETR-L', desc: '基于 Transformer，精度更高但帧率略低。' },
                                { id: 'fast', name: 'Nano-Det-Plus', desc: '极速模式，适用于高速运动场景。' }
                            ].map((model) => (
                                <div 
                                    key={model.id}
                                    onClick={() => setSelectedModel(model.id)}
                                    className={`p-3 rounded border cursor-pointer flex items-center justify-between transition-all ${selectedModel === model.id ? 'bg-hud-cyan/10 border-hud-cyan' : 'bg-slate-800 border-slate-700 hover:border-slate-500'}`}
                                >
                                    <div>
                                        <div className={`font-bold ${selectedModel === model.id ? 'text-hud-cyan' : 'text-white'}`}>{model.name}</div>
                                        <div className="text-xs text-slate-400">{model.desc}</div>
                                    </div>
                                    {selectedModel === model.id && <Check className="w-5 h-5 text-hud-cyan" />}
                                </div>
                            ))}
                        </div>
                    </div>

                    <div>
                         <div className="flex justify-between mb-2">
                             <h3 className="text-white font-bold">置信度阈值 (Confidence Threshold)</h3>
                             <span className="text-hud-cyan font-mono">{confidence}%</span>
                         </div>
                         <input 
                            type="range" 
                            min="10" 
                            max="95" 
                            value={confidence} 
                            onChange={(e) => setConfidence(parseInt(e.target.value))}
                            className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-hud-cyan"
                         />
                         <div className="flex justify-between text-xs text-slate-500 mt-1">
                             <span>高召回率 (更多误报)</span>
                             <span>高精确率 (可能漏检)</span>
                         </div>
                    </div>
                </div>
             );
        default:
            return (
                <div className="space-y-6">
                    <div className="flex items-center justify-between p-3 bg-slate-800 rounded">
                        <div className="flex items-center gap-3">
                             <Volume2 className="w-5 h-5 text-white" />
                             <div>
                                 <div className="text-white font-bold">语音播报 (TTS)</div>
                                 <div className="text-xs text-slate-400">播报检测结果与导航指令</div>
                             </div>
                        </div>
                        <div className="w-12 h-6 bg-hud-cyan rounded-full relative cursor-pointer">
                            <div className="absolute right-1 top-1 w-4 h-4 bg-black rounded-full"></div>
                        </div>
                    </div>
                </div>
            );
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="bg-slate-900 border border-slate-700 w-full max-w-4xl h-[600px] rounded-xl shadow-2xl flex overflow-hidden"
      >
        {/* Sidebar */}
        <div className="w-64 bg-black/50 border-r border-slate-800 flex flex-col">
            <div className="p-6 border-b border-slate-800">
                <h2 className="text-xl font-bold text-white tracking-wide">系统设置</h2>
                <div className="text-xs text-slate-500 mt-1">SYSTEM CONFIGURATION</div>
            </div>
            <nav className="flex-1 p-4 space-y-1">
                {[
                    { id: 'connection', label: '通信连接', icon: <Wifi className="w-4 h-4" /> },
                    { id: 'diagnostics', label: '设备诊断', icon: <Activity className="w-4 h-4" /> },
                    { id: 'ai', label: '感知模型', icon: <Eye className="w-4 h-4" /> },
                    { id: 'general', label: '通用设置', icon: <Server className="w-4 h-4" /> },
                ].map((item) => (
                    <button
                        key={item.id}
                        onClick={() => setActiveTab(item.id as TabId)}
                        className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors ${
                            activeTab === item.id 
                            ? 'bg-hud-cyan/10 text-hud-cyan border border-hud-cyan/20' 
                            : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                        }`}
                    >
                        {item.icon}
                        {item.label}
                    </button>
                ))}
            </nav>
            <div className="p-4 border-t border-slate-800 text-[10px] text-slate-600 font-mono text-center">
                FIRMWARE: v2.4.1-RC<br/>
                SN: GO2-EDU-20250042
            </div>
        </div>

        {/* Content Area */}
        <div className="flex-1 flex flex-col bg-slate-900">
            <div className="flex justify-end p-4">
                 <button onClick={onClose} className="p-2 hover:bg-slate-800 rounded-full text-slate-400 hover:text-white transition-colors">
                    <X className="w-6 h-6" />
                 </button>
            </div>
            <div className="flex-1 p-8 overflow-y-auto">
                <motion.div
                    key={activeTab}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.2 }}
                >
                    {renderContent()}
                </motion.div>
            </div>
             <div className="p-4 border-t border-slate-800 flex justify-end gap-3 bg-black/20">
                <button onClick={onClose} className="px-4 py-2 text-slate-300 hover:text-white text-sm">取消</button>
                <button onClick={onClose} className="px-6 py-2 bg-hud-cyan text-black font-bold rounded hover:bg-cyan-400 text-sm shadow-[0_0_15px_rgba(0,240,255,0.3)]">
                    保存更改
                </button>
             </div>
        </div>
      </motion.div>
    </div>
  );
};

export default SettingsModal;
