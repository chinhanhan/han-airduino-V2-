import React, { useState, useEffect } from 'react';
import { Settings, Power, RotateCw, RotateCcw, Square, Wifi, Cpu, Key, Sliders } from 'lucide-react';
import mqtt from 'mqtt';
import { motion } from 'motion/react';

export default function App() {
  const [servoAngle, setServoAngle] = useState(90);
  const [motorState, setMotorState] = useState<'stop' | 'forward' | 'reverse' | 'left' | 'right'>('stop');
  const [isConnected, setIsConnected] = useState(false);
  const [topic, setTopic] = useState(() => {
    return localStorage.getItem('mqtt_topic') || 'my_robot_6688/cmd';
  });
  const [client, setClient] = useState<mqtt.MqttClient | null>(null);
  const [isConnecting, setIsConnecting] = useState(false);

  const connectMqtt = () => {
    if (client) {
      client.end();
    }
    
    localStorage.setItem('mqtt_topic', topic);
    setIsConnecting(true);
    
    const brokerUrl = 'wss://broker.emqx.io:8084/mqtt';
    const mqttClient = mqtt.connect(brokerUrl, {
      clientId: `web_client_${Math.random().toString(16).substring(2, 8)}`,
      keepalive: 60,
      clean: true,
      reconnectPeriod: 1000,
      connectTimeout: 30 * 1000,
    });

    mqttClient.on('connect', () => {
      setIsConnected(true);
      setIsConnecting(false);
      setClient(mqttClient);
    });

    mqttClient.on('error', (err) => {
      setIsConnected(false);
      setIsConnecting(false);
      mqttClient.end();
      alert("Connection failed, please check your network");
    });

    mqttClient.on('offline', () => {
      setIsConnected(false);
    });
  };

  const sendCommand = (command: string, value: number | string) => {
    if (!client || !isConnected) return;
    const message = `${command}:${value}`;
    client.publish(topic, message, { qos: 0 });
  };

  const handleServoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const angle = parseInt(e.target.value);
    setServoAngle(angle);
    sendCommand('servo', angle);
  };

  const handleMotorControl = (state: 'stop' | 'forward' | 'reverse' | 'left' | 'right') => {
    setMotorState(state);
    sendCommand('motor', state);
  };

  useEffect(() => {
    return () => {
      if (client) client.end();
    };
  }, [client]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-6 font-sans">
      <div className="max-w-md mx-auto space-y-6">
        
        <header className="flex items-center justify-between bg-slate-900 p-4 rounded-2xl border border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-600 text-white rounded-lg">
              <Cpu size={24} />
            </div>
            <div>
              <h1 className="font-bold text-lg">Global Remote Control</h1>
              <div className="flex items-center gap-2">
                <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`} />
                <span className="text-[10px] text-slate-400 uppercase tracking-widest font-bold">
                  {isConnected ? 'Online' : 'Offline'}
                </span>
              </div>
            </div>
          </div>
          <Wifi size={20} className={isConnected ? "text-blue-500" : "text-slate-700"} />
        </header>

        <section className="bg-slate-900 p-5 rounded-3xl border border-slate-800">
          <div className="flex items-center gap-2 mb-3">
            <Key size={18} className="text-blue-500" />
            <h2 className="font-bold text-sm uppercase tracking-wider">Secret Channel Setup</h2>
          </div>
          <div className="flex gap-2">
            <input 
              type="text" 
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-4 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
            />
            <button 
              onClick={connectMqtt}
              disabled={isConnecting}
              className="bg-blue-600 hover:bg-blue-500 px-4 py-2 rounded-xl text-sm font-bold transition-all disabled:opacity-50"
            >
              {isConnecting ? '...' : 'Connect'}
            </button>
          </div>
        </section>

        <section className={`bg-slate-900 p-6 rounded-3xl border border-slate-800 transition-opacity ${!isConnected ? 'opacity-50 pointer-events-none' : ''}`}>
          <div className="flex items-center justify-between mb-6">
            <h2 className="font-bold text-sm uppercase tracking-wider flex items-center gap-2">
              <Sliders size={18} className="text-purple-500" />
              Servo Control
            </h2>
            <span className="text-purple-400 font-mono font-bold">{servoAngle}°</span>
          </div>
          <input 
            type="range" min="0" max="180" value={servoAngle}
            onChange={handleServoChange}
            className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-purple-500"
          />
        </section>

        <section className={`bg-slate-900 p-6 rounded-3xl border border-slate-800 transition-opacity ${!isConnected ? 'opacity-50 pointer-events-none' : ''}`}>
          <div className="flex items-center justify-between mb-6">
            <h2 className="font-bold text-sm uppercase tracking-wider flex items-center gap-2">
              <Power size={18} className="text-green-500" />
              Motor Control
            </h2>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div />
            <ControlButton icon={<RotateCw />} active={motorState === 'forward'} onClick={() => handleMotorControl('forward')} label="Forward" />
            <div />
            
            <ControlButton icon={<ChevronLeft />} active={motorState === 'left'} onClick={() => handleMotorControl('left')} label="Left" />
            <ControlButton icon={<Square />} active={motorState === 'stop'} onClick={() => handleMotorControl('stop')} label="Stop" color="red" />
            <ControlButton icon={<ChevronRight />} active={motorState === 'right'} onClick={() => handleMotorControl('right')} label="Right" />

            <div />
            <ControlButton icon={<RotateCcw />} active={motorState === 'reverse'} onClick={() => handleMotorControl('reverse')} label="Reverse" />
            <div />
          </div>
        </section>
      </div>
    </div>
  );
}

function ChevronLeft(props: any) { return <RotateCw {...props} style={{transform: 'rotate(-90deg)'}} />; }
function ChevronRight(props: any) { return <RotateCw {...props} style={{transform: 'rotate(90deg)'}} />; }

function ControlButton({ icon, active, onClick, label, color = 'blue' }: any) {
  const activeClass = color === 'red' ? 'bg-red-600 text-white' : 'bg-blue-600 text-white';
  const inactiveClass = 'bg-slate-800 text-slate-400 hover:bg-slate-700';
  
  return (
    <motion.button
      whileTap={{ scale: 0.9 }}
      onClick={onClick}
      className={`flex flex-col items-center justify-center p-4 rounded-2xl transition-all ${active ? activeClass : inactiveClass}`}
    >
      {React.cloneElement(icon, { size: 24 })}
      <span className="text-[10px] font-bold mt-2 uppercase">{label}</span>
    </motion.button>
  );
}
