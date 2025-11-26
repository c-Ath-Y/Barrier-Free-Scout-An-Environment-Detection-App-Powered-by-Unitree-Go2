
import { DetectionObject, ArchNode, Connection } from './types';

export const SYSTEM_PROMPT = `
你是一个无障碍环境检测专家AI助手，运行在宇树Go2机器狗的终端App上。
你的任务是根据传入的传感器数据（如坡度、宽度、高度）和图片描述，依据《建筑与市政工程无障碍通用规范》(GB55019-2021) 进行合规性判断。

请注意以下规范简要：
1. 轮椅坡道：坡度不应大于1:12 (约4.76度)，困难条件下不应大于1:8 (约7.1度)。净宽不应小于1.20m。
2. 无障碍通道/门：通行净宽不应小于900mm (90cm)。
3. 电梯：按钮高度应在0.9m-1.1m之间。

当用户请求“生成报告”时，你需要输出一份简短、专业的合规性分析。
格式要求：
- 结论：（合格/不合格）
- 数据分析：引用测量数据。
- 规范依据：引用相关条款。
- 建议：如果不合格，给出整改建议。

回答请保持简洁，适合在移动端屏幕显示。
`;

// Simulated Scenes for the Demo
export const SCENES = [
  {
    id: 'scene_ramp',
    name: '校园大礼堂坡道',
    imageUrl: 'https://images.unsplash.com/photo-1596525737676-13a8507c6f05?q=80&w=1920', // Concrete ramp area
    detections: [
      {
        id: 'd1',
        label: '轮椅坡道',
        confidence: 0.98,
        bbox: { x: 20, y: 40, w: 60, h: 40 },
        dimensions: { slope: 4.2, width: 135 },
        status: 'compliant',
        message: '坡度 4.2° (合格)'
      }
    ] as DetectionObject[]
  },
  {
    id: 'scene_door',
    name: '图书馆入口门廊',
    imageUrl: 'https://images.unsplash.com/photo-1481277542470-605612bd2d61?q=80&w=1920', // Modern building entrance
    detections: [
      {
        id: 'd2',
        label: '入口大门',
        confidence: 0.95,
        bbox: { x: 35, y: 30, w: 30, h: 50 },
        dimensions: { width: 85, height: 210 },
        status: 'violation',
        message: '净宽 85cm (不达标)'
      }
    ] as DetectionObject[]
  },
  {
    id: 'scene_obstacle',
    name: '教学楼走廊盲道',
    imageUrl: 'https://images.unsplash.com/photo-1621245781329-a794b9f29a00?q=80&w=1920', // Pavement with potential obstacles
    detections: [
      {
        id: 'd3',
        label: '盲道',
        confidence: 0.92,
        bbox: { x: 10, y: 60, w: 80, h: 20 },
        dimensions: { width: 40 },
        status: 'warning',
        message: '检测到障碍物遮挡'
      },
      {
        id: 'd4',
        label: '障碍物(共享单车)',
        confidence: 0.88,
        bbox: { x: 40, y: 55, w: 20, h: 25 },
        status: 'violation',
        message: '占用盲道'
      }
    ] as DetectionObject[]
  }
];

export const NODES: ArchNode[] = [
  { id: 'robot', type: 'hardware', label: 'Unitree Go2', x: 10, y: 50, description: '宇树 Go2 机器狗硬件平台，包含运动控制、IMU传感器和底层驱动。' },
  { id: 'lidar', type: 'hardware', label: 'LiDAR', x: 10, y: 20, description: '激光雷达传感器，负责3D点云数据采集与环境建模。' },
  { id: 'camera', type: 'hardware', label: 'Camera', x: 10, y: 80, description: '视觉传感器，提供RGB视频流和深度信息。' },
  
  { id: 'ros-core', type: 'ros-core', label: 'ROS2 Humble', x: 40, y: 50, description: '机器人操作系统核心，负责节点管理和消息通信。' },
  
  { id: 'node-control', type: 'ros-node', label: 'Control Node', x: 30, y: 35, description: '运动控制节点，处理速度指令并发送给底层硬件。' },
  { id: 'node-nav', type: 'ros-node', label: 'Nav2 Stack', x: 40, y: 20, description: '导航功能包，实现SLAM建图与路径规划。' },
  { id: 'node-vision', type: 'ros-node', label: 'AI Perception', x: 40, y: 80, description: '基于 Gemini/YOLO 的视觉分析节点，识别无障碍设施。' },
  
  { id: 'bridge', type: 'bridge', label: 'Rosbridge', x: 70, y: 50, description: 'WebSocket 通信桥梁，连接 ROS 系统与前端应用。' },
  
  { id: 'app', type: 'app', label: 'App', x: 90, y: 50, description: '前端人机交互界面，展示实时数据并控制机器人。' },
];

export const CONNECTIONS: Connection[] = [
  { from: 'robot', to: 'ros-core', label: 'DDS', animated: true },
  { from: 'lidar', to: 'node-nav', label: 'Point Cloud', animated: true },
  { from: 'camera', to: 'node-vision', label: 'Images', animated: true },
  { from: 'node-nav', to: 'ros-core', animated: true },
  { from: 'node-vision', to: 'ros-core', animated: true },
  { from: 'node-control', to: 'robot', label: 'Cmd', animated: true }, 
  { from: 'ros-core', to: 'bridge', label: 'Topics', animated: true },
  { from: 'bridge', to: 'app', label: 'WS', animated: true },
  { from: 'app', to: 'bridge', label: 'Cmd', animated: true },
];
