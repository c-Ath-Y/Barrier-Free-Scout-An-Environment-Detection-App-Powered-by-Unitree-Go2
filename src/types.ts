export interface DetectionObject {
  id: string;
  label: string; // e.g., '坡道', '门', '盲道'
  confidence: number;
  bbox: { x: number; y: number; w: number; h: number }; // Percentage 0-100
  dimensions?: {
    width?: number; // cm
    height?: number; // cm
    slope?: number; // degrees
    depth?: number; // cm
  };
  status: 'compliant' | 'violation' | 'warning' | 'scanning';
  message?: string;
}

export interface RobotStatus {
  battery: number;
  speed: number; // m/s
  mode: 'manual' | 'auto' | 'inspection';
  connection: 'connected' | 'disconnected' | 'latency';
  position: { x: number; y: number; z: number };
}

export interface InspectionReport {
  id: string;
  timestamp: string;
  location: string;
  target: string;
  measurements: string;
  compliance: boolean;
  standardRef: string; // e.g., "GB55019-2021 3.2.1"
  aiAnalysis: string;
  imageUrl?: string;
}

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}

export interface ArchNode {
  id: string;
  type: 'hardware' | 'ros-core' | 'ros-node' | 'bridge' | 'data' | 'app';
  label: string;
  x: number;
  y: number;
  description: string;
}

export interface Connection {
  from: string;
  to: string;
  label?: string;
  animated?: boolean;
}