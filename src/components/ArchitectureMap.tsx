import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { NODES, CONNECTIONS } from '../constants';
import { ArchNode } from '../types';
import { Activity, Server, Wifi, Cpu, Camera, Map as MapIcon, Smartphone, FileJson, ArrowRightLeft } from 'lucide-react';

interface Props {
  onNodeSelect: (node: ArchNode) => void;
  selectedNodeId: string | null;
}

const ArchitectureMap: React.FC<Props> = ({ onNodeSelect, selectedNodeId }) => {
  // We need to calculate SVG coordinates based on percentage positions
  // Assuming a 1000x600 viewBox for the SVG calculation to keep math simple
  const VIEWBOX_W = 1000;
  const VIEWBOX_H = 600;

  const getNodeIcon = (type: string) => {
    switch (type) {
      case 'hardware': return <Cpu className="w-6 h-6 text-white" />;
      case 'ros-core': return <Server className="w-6 h-6 text-white" />;
      case 'ros-node': return <Activity className="w-5 h-5 text-gray-200" />;
      case 'bridge': return <ArrowRightLeft className="w-6 h-6 text-white" />;
      case 'data': return <FileJson className="w-5 h-5 text-blue-200" />;
      case 'app': return <Smartphone className="w-6 h-6 text-white" />;
      default: return <Activity className="w-5 h-5" />;
    }
  };

  const getNodeColor = (type: string) => {
    switch (type) {
      case 'hardware': return 'bg-red-600 border-red-400';
      case 'ros-core': return 'bg-blue-600 border-blue-400';
      case 'ros-node': return 'bg-slate-700 border-slate-500';
      case 'bridge': return 'bg-orange-600 border-orange-400';
      case 'data': return 'bg-emerald-600 border-emerald-400';
      case 'app': return 'bg-indigo-600 border-indigo-400';
      default: return 'bg-gray-600';
    }
  };

  // Helper to get exact coordinates
  const getCoords = (nodeId: string) => {
    const node = NODES.find(n => n.id === nodeId);
    if (!node) return { x: 0, y: 0 };
    return { x: node.x * 10, y: node.y * 6 }; // Scale % to viewbox
  };

  // Generate SVG Path for connections
  const getPath = (start: {x: number, y: number}, end: {x: number, y: number}, isLoopback = false) => {
    if (isLoopback) {
        // Create a curved path that goes down and around
        return `M ${start.x} ${start.y} C ${start.x} ${start.y + 150}, ${end.x} ${end.y + 150}, ${end.x} ${end.y}`;
    }
    
    // Standard connection
    const midX = (start.x + end.x) / 2;
    // Simple S-curve
    return `M ${start.x} ${start.y} C ${midX} ${start.y}, ${midX} ${end.y}, ${end.x} ${end.y}`;
  };

  return (
    <div className="relative w-full h-full bg-slate-900 rounded-xl overflow-hidden shadow-2xl border border-slate-700">
      
      {/* Background Grid */}
      <div className="absolute inset-0 opacity-10" 
           style={{ backgroundImage: 'radial-gradient(#ffffff 1px, transparent 1px)', backgroundSize: '20px 20px' }}>
      </div>

      {/* SVG Layer for Lines */}
      <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox={`0 0 ${VIEWBOX_W} ${VIEWBOX_H}`} preserveAspectRatio="xMidYMid meet">
        <defs>
          <marker id="arrowhead" markerWidth="10" markerHeight="7" refX="28" refY="3.5" orient="auto">
            <polygon points="0 0, 10 3.5, 0 7" fill="#64748b" />
          </marker>
          <linearGradient id="flowGradient" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#3b82f6" stopOpacity="0" />
            <stop offset="50%" stopColor="#60a5fa" stopOpacity="1" />
            <stop offset="100%" stopColor="#3b82f6" stopOpacity="0" />
          </linearGradient>
        </defs>

        {CONNECTIONS.map((conn, idx) => {
          const start = getCoords(conn.from);
          const end = getCoords(conn.to);
          const isLoopback = conn.from === 'node-control' && conn.to === 'robot';
          const path = getPath(start, end, isLoopback);

          return (
            <g key={`${conn.from}-${conn.to}-${idx}`}>
              {/* The Static Line */}
              <path 
                d={path} 
                stroke="#334155" 
                strokeWidth="2" 
                fill="none" 
                markerEnd="url(#arrowhead)"
              />
              
              {/* The Label */}
              {conn.label && (
                <text x={(start.x + end.x)/2} y={(start.y + end.y)/2 - 10} fill="#94a3b8" fontSize="12" textAnchor="middle" className="bg-slate-900">
                  {conn.label}
                </text>
              )}

              {/* The Animated Particle */}
              {conn.animated && (
                <motion.circle
                  r="4"
                  fill={isLoopback ? "#ef4444" : "#3b82f6"}
                  initial={{ offsetDistance: "0%" }}
                  animate={{ offsetDistance: "100%" }}
                  transition={{
                    duration: 2 + Math.random(), // Randomize slightly for organic feel
                    repeat: Infinity,
                    ease: "linear",
                    repeatDelay: 0.5
                  }}
                  style={{ offsetPath: `path('${path}')` }}
                />
              )}
            </g>
          );
        })}
      </svg>

      {/* HTML Layer for Nodes (Clickable) */}
      <div className="absolute inset-0 w-full h-full">
        {NODES.map((node) => (
          <motion.div
            key={node.id}
            className={`absolute transform -translate-x-1/2 -translate-y-1/2 cursor-pointer
              w-24 h-24 md:w-32 md:h-20
              flex flex-col items-center justify-center
              rounded-lg border-2 shadow-lg transition-all duration-300
              ${getNodeColor(node.type)}
              ${selectedNodeId === node.id ? 'ring-4 ring-white scale-110 z-50' : 'opacity-90 hover:opacity-100 hover:scale-105'}
            `}
            style={{ left: `${node.x}%`, top: `${node.y}%` }}
            onClick={() => onNodeSelect(node)}
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            whileHover={{ y: -5 }}
          >
            <div className="mb-1">
              {getNodeIcon(node.type)}
            </div>
            <span className="text-xs md:text-sm font-bold text-center text-white px-1 leading-tight">
              {node.label}
            </span>
            {/* Status Indicator */}
            <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-green-400 animate-pulse"></span>
          </motion.div>
        ))}
      </div>
      
      {/* Legend / Overlay Info */}
      <div className="absolute bottom-4 left-4 text-xs text-slate-500 pointer-events-none">
        <div className="flex items-center gap-2 mb-1">
          <span className="w-3 h-3 rounded bg-blue-500"></span> Data Flow
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded bg-red-500"></span> Control Command
        </div>
      </div>

    </div>
  );
};

export default ArchitectureMap;
