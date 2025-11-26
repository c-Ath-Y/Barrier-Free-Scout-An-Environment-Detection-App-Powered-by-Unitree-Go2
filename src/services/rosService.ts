import { DetectionObject, RobotStatus } from '../types';
import { SCENES } from '../constants';

// This mock service simulates the rosbridge_suite websocket behavior
// In a real app, this would use 'roslibjs'

type TelemetryCallback = (status: RobotStatus) => void;
type DetectionCallback = (detections: DetectionObject[]) => void;
type VideoFrameCallback = (url: string) => void;

class MockRosService {
  private isConnected = false;
  private statusInterval: any;
  private detectionInterval: any;
  private currentSceneIndex = 0;
  
  // Callbacks
  private onTelemetry: TelemetryCallback | null = null;
  private onDetections: DetectionCallback | null = null;
  private onVideoFrame: VideoFrameCallback | null = null;

  connect() {
    return new Promise<void>((resolve) => {
      console.log('Connecting to ws://192.168.12.1:9090 (Simulated)...');
      setTimeout(() => {
        this.isConnected = true;
        this.startDataStreams();
        resolve();
      }, 1000);
    });
  }

  disconnect() {
    this.isConnected = false;
    clearInterval(this.statusInterval);
    clearInterval(this.detectionInterval);
  }

  setCallbacks(
    onTelemetry: TelemetryCallback,
    onDetections: DetectionCallback,
    onVideoFrame: VideoFrameCallback
  ) {
    this.onTelemetry = onTelemetry;
    this.onDetections = onDetections;
    this.onVideoFrame = onVideoFrame;
  }

  // Switch scene to simulate robot moving to a new location
  switchScene(index: number) {
    if (index >= 0 && index < SCENES.length) {
      this.currentSceneIndex = index;
      // Immediately emit new frame
      if (this.onVideoFrame) {
        this.onVideoFrame(SCENES[this.currentSceneIndex].imageUrl);
      }
      // Immediately emit new detections
      if (this.onDetections) {
        this.onDetections(SCENES[this.currentSceneIndex].detections);
      }
    }
  }

  getCurrentScene() {
    return SCENES[this.currentSceneIndex];
  }

  private startDataStreams() {
    // 1. Simulate Telemetry (Battery, Speed, IMU) - 10Hz
    this.statusInterval = setInterval(() => {
      if (this.onTelemetry) {
        this.onTelemetry({
          battery: Math.max(0, 100 - (Date.now() % 100000) / 1000), // Slowly draining
          speed: Math.random() * 0.5, // Random low speed
          mode: 'manual',
          connection: 'connected',
          position: { x: 0, y: 0, z: 0 }
        });
      }
    }, 100);

    // 2. Simulate Video & AI Inference - 1Hz (Simulating network latency for video)
    // In real app, video is usually a stream URL, detections are websocket messages
    if (this.onVideoFrame) {
        this.onVideoFrame(SCENES[this.currentSceneIndex].imageUrl);
    }
    
    // 3. Detection updates (jittering bounding boxes slightly to look real)
    this.detectionInterval = setInterval(() => {
      if (this.onDetections) {
        const baseDetections = SCENES[this.currentSceneIndex].detections;
        // Add slight noise to simulation realism
        const noisyDetections = baseDetections.map(d => ({
          ...d,
          confidence: Math.min(0.99, d.confidence + (Math.random() - 0.5) * 0.02),
          bbox: {
            x: d.bbox.x + (Math.random() - 0.5) * 0.5,
            y: d.bbox.y + (Math.random() - 0.5) * 0.5,
            w: d.bbox.w,
            h: d.bbox.h
          }
        }));
        this.onDetections(noisyDetections);
      }
    }, 200);
  }

  // Simulate sending a velocity command
  sendVelocityCommand(linear: number, angular: number) {
    // console.log(`[ROS] cmd_vel: linear=${linear.toFixed(2)}, angular=${angular.toFixed(2)}`);
  }

  // Simulate gimbal control
  sendGimbalCommand(pitch: number, yaw: number) {
     // console.log(`[ROS] /gimbal/cmd: pitch=${pitch.toFixed(2)}, yaw=${yaw.toFixed(2)}`);
  }
  
  // Simulate text-to-speech command sent to robot
  sendTTS(text: string) {
      console.log(`[ROS] /speech/say: "${text}"`);
  }
}

export const rosService = new MockRosService();