import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Mic, 
  Settings, 
  MessageSquare, 
  Battery, 
  Cpu, 
  HardDrive, 
  Wifi, 
  Bluetooth, 
  Zap, 
  Smartphone,
  Youtube,
  Globe,
  Facebook,
  Music,
  Bell,
  Clock,
  Menu,
  X as CloseIcon,
  LogOut,
  LogIn,
  History,
  User as UserIcon
} from 'lucide-react';
import { useJarvis } from './hooks/useJarvis';
import { cn } from './lib/utils';
import ReactMarkdown from 'react-markdown';
import { useAuth } from './context/AuthContext';
import { loginWithGoogle, logout, db } from './lib/firebase';
import { collection, query, orderBy, limit, onSnapshot } from 'firebase/firestore';

// --- Types ---
interface SystemStats {
  battery: number;
  ram: number;
  storage: number;
  wifi: boolean;
  bluetooth: boolean;
  flashlight: boolean;
}

interface CommandLog {
  id: string;
  transcript: string;
  response: string;
  timestamp: any;
}

export default function App() {
  const { state, transcript, response, toggleListening, isSupported } = useJarvis();
  const { user, loading } = useAuth();
  const [showHistory, setShowHistory] = useState(false);
  const [commandLogs, setCommandLogs] = useState<CommandLog[]>([]);
  const [stats, setStats] = useState<SystemStats>({
    battery: 85,
    ram: 42,
    storage: 64,
    wifi: true,
    bluetooth: false,
    flashlight: false
  });

  // Fetch History from Firestore
  useEffect(() => {
    if (!user) {
      setCommandLogs([]);
      return;
    }

    const q = query(
      collection(db, `users/${user.uid}/commands`),
      orderBy('timestamp', 'desc'),
      limit(10)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const logs = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as CommandLog[];
      setCommandLogs(logs);
    });

    return unsubscribe;
  }, [user]);

  // Simulated live stats
  useEffect(() => {
    const interval = setInterval(() => {
      setStats(prev => ({
        ...prev,
        ram: Math.max(30, Math.min(80, prev.ram + (Math.random() * 4 - 2)))
      }));
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  if (loading) {
    return (
      <div className="h-screen w-full bg-jarvis-bg flex items-center justify-center">
        <motion.div 
          animate={{ scale: [1, 1.2, 1], rotate: 360 }}
          transition={{ duration: 2, repeat: Infinity }}
          className="w-12 h-12 border-2 border-jarvis-cyan border-t-transparent rounded-full"
        />
      </div>
    );
  }

  return (
    <div className="relative h-screen w-full flex flex-col items-center justify-between p-6 md:p-10 select-none bg-jarvis-bg overflow-hidden font-sans">
      {/* Background Ambience */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-jarvis-cyan/5 rounded-full blur-[120px]" />
      </div>

      {/* Header */}
      <header className="w-full flex justify-between items-start z-10">
        <div className="flex flex-col">
          <h1 className="text-4xl font-black tracking-tighter text-jarvis-cyan leading-none uppercase italic">
            JARVIS
            <span className="text-[10px] font-mono font-normal tracking-[0.3em] text-cyan-700 block mt-1">VOICE_MANAGER v4.0.2</span>
          </h1>
          <div className="flex gap-4 mt-2 text-[10px] font-mono text-cyan-500 uppercase">
            <span>EN_US / UR_PK</span>
            <span className="opacity-50">|</span>
            <span className="animate-pulse flex items-center gap-1">
              <div className="w-1.5 h-1.5 rounded-full bg-jarvis-cyan" /> 
              SYSTEM_SECURE
            </span>
          </div>
        </div>
        
        <div className="flex gap-4 items-center">
          <div className="hidden md:flex gap-6 mr-4">
            <SystemVal label="CPU_LOAD" value="14%" />
            <SystemVal label="RAM_AVAIL" value={`${Math.round(stats.ram)}%`} />
            <SystemVal label="STORAGE" value="82%" />
          </div>
          <div className="flex gap-2">
            {user ? (
              <div className="flex items-center gap-2">
                <button 
                  onClick={() => setShowHistory(!showHistory)}
                  className={cn(
                    "p-2 glass-card transition-all rounded-lg",
                    showHistory ? "bg-jarvis-cyan/20 border-jarvis-cyan text-jarvis-cyan" : "hover:bg-white/10"
                  )}
                >
                  {showHistory ? <CloseIcon className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
                </button>
                <button onClick={logout} className="p-2 glass-card rounded-lg hover:bg-red-500/10 text-slate-500 hover:text-red-400">
                  <LogOut className="w-5 h-5" />
                </button>
              </div>
            ) : (
              <button 
                onClick={loginWithGoogle}
                className="px-4 py-2 text-jarvis-cyan hover:bg-jarvis-cyan/10 transition-all font-mono text-[10px] uppercase tracking-widest border border-jarvis-cyan/30 rounded-lg backdrop-blur-xl bg-white/5"
              >
                INITIALIZE_LINK
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Display Area */}
      <main className="flex-1 w-full flex flex-col items-center justify-center relative z-10 overflow-visible">
        
        {/* History Overlay */}
        <AnimatePresence>
          {showHistory && (
            <motion.div
              initial={{ x: '100%', opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: '100%', opacity: 0 }}
              className="absolute inset-y-0 right-0 w-80 glass-card z-50 p-6 flex flex-col gap-4 shadow-2xl border-l-2 border-jarvis-cyan"
            >
              <div className="flex justify-between items-center border-b border-white/10 pb-4">
                <h3 className="text-sm uppercase font-mono tracking-widest flex items-center gap-2 text-jarvis-cyan font-bold">
                  <History className="w-4 h-4" /> ARCHIVE_LOGS
                </h3>
                <button onClick={() => setShowHistory(false)}><CloseIcon className="w-4 h-4 text-slate-500 hover:text-white" /></button>
              </div>
              <div className="flex-1 overflow-y-auto space-y-4 pr-2 scrollbar-thin">
                {commandLogs.length === 0 ? (
                  <p className="text-[10px] font-mono text-slate-600 text-center mt-10 tracking-widest">NO_DATA_CLOUD_SERVER</p>
                ) : (
                  commandLogs.map(log => (
                    <div key={log.id} className="p-3 bg-white/5 rounded-lg border border-white/5 hover:border-jarvis-cyan/30 transition-colors">
                      <p className="text-[10px] text-jarvis-cyan font-mono mb-1 truncate">REQ: {log.transcript}</p>
                      <p className="text-[10px] text-slate-400 line-clamp-3 leading-relaxed">RES: {log.response}</p>
                    </div>
                  ))
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Side Panels - Artistic Flair */}
        <div className="absolute left-0 top-1/2 -translate-y-1/2 hidden lg:flex flex-col gap-8">
          <div className="hud-panel w-48">
            <div className="text-[10px] text-jarvis-cyan font-mono mb-1 tracking-widest uppercase opacity-70 font-bold">WEATHER_SYS</div>
            <div className="text-2xl font-light text-white flex items-baseline gap-2">24°C <span className="text-xs text-cyan-700 font-mono tracking-tighter uppercase">CLEAR</span></div>
          </div>
          <div className="hud-panel w-48">
            <div className="text-[10px] text-jarvis-cyan font-mono mb-1 tracking-widest uppercase opacity-70 font-bold">ALARM_SEQ</div>
            <div className="text-2xl font-light text-white flex items-baseline gap-2">06:30 <span className="text-xs text-cyan-700 font-mono tracking-tighter uppercase">AM</span></div>
          </div>
        </div>

        <div className="absolute right-0 top-1/2 -translate-y-1/2 hidden lg:flex flex-col gap-4 text-right">
          <SideToggle icon={<Bluetooth />} label="BLUETOOTH" active={stats.bluetooth} />
          <SideToggle icon={<Wifi />} label="NETWORK" active={stats.wifi} />
          <SideToggle icon={<Zap />} label="FLASHLIGHT" active={stats.flashlight} />
        </div>

        {/* Central HUD Core */}
        <div className="relative group cursor-pointer" onClick={toggleListening}>
          {/* Outer Orbitals */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[450px] h-[450px] border border-jarvis-cyan/10 rounded-full flex items-center justify-center pointer-events-none">
            <div className="w-[380px] h-[380px] border border-jarvis-cyan/20 rounded-full border-dashed animate-jarvis-spin" />
          </div>

          <div className="relative flex items-center justify-center">
             {/* Dynamic Glow */}
            <motion.div 
              animate={state === 'listening' ? { scale: [1, 1.2, 1], opacity: [0.1, 0.3, 0.1] } : { scale: 1, opacity: 0.1 }}
              transition={{ repeat: Infinity, duration: 2 }}
              className={cn(
                "absolute w-72 h-72 rounded-full blur-3xl",
                state === 'thinking' ? "bg-jarvis-amber" : "bg-jarvis-cyan"
              )}
            />

            {/* Microphone Core */}
            <div className={cn(
              "relative w-48 h-48 rounded-full border-2 bg-black/40 backdrop-blur-xl flex flex-col items-center justify-center transition-all duration-500",
              state === 'listening' ? "border-jarvis-cyan shadow-[0_0_50px_rgba(34,211,238,0.3)] scale-105" : 
              state === 'thinking' ? "border-jarvis-amber shadow-[0_0_50px_rgba(251,191,36,0.3)]" :
              state === 'speaking' ? "border-white shadow-[0_0_50px_rgba(255,255,255,0.3)]" :
              "border-jarvis-cyan/40 hover:border-jarvis-cyan shadow-[0_0_20px_rgba(34,211,238,0.1)]"
            )}>
              <Mic className={cn(
                "w-16 h-16 transition-all duration-300",
                state === 'listening' ? "text-jarvis-cyan" : 
                state === 'thinking' ? "text-jarvis-amber animate-pulse" : "text-jarvis-cyan/60"
              )} />
              <span className={cn(
                "mt-4 text-[10px] font-mono tracking-[0.3em] uppercase transition-colors font-bold",
                state === 'listening' ? "text-jarvis-cyan" : "text-jarvis-cyan/40"
              )}>
                {state.toUpperCase()}
              </span>
              
              {/* Waveform Visualization */}
              <div className="absolute -bottom-12 flex items-end gap-1 h-12">
                {[1, 2, 3, 4, 5, 6, 7].map((i) => (
                  <motion.div
                    key={i}
                    animate={state === 'speaking' || state === 'listening' ? {
                      height: [4, i % 2 === 0 ? 24 : 40, 4],
                    } : { height: 4 }}
                    transition={{
                      duration: 0.5,
                      repeat: Infinity,
                      delay: i * 0.05,
                    }}
                    className={cn(
                      "w-1 rounded-full",
                      state === 'thinking' ? "bg-jarvis-amber" : "bg-jarvis-cyan"
                    )}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Floating UI Notification (Transcript/Response) */}
        <div className="absolute bottom-16 w-full max-w-sm px-6">
          <AnimatePresence mode="wait">
            {(state === 'listening' || transcript || response) && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="bg-cyan-900/20 border border-jarvis-cyan/30 p-4 backdrop-blur-xl rounded-xl flex items-center gap-4 glow-cyan"
              >
                <div className={cn(
                  "w-2 h-2 rounded-full shrink-0 shadow-[0_0_8px_currentColor]",
                  state === 'listening' ? "bg-jarvis-cyan animate-pulse" :
                  state === 'thinking' ? "bg-jarvis-amber" : "bg-jarvis-cyan"
                )} />
                <div className="flex-1 text-[11px] font-mono tracking-tight text-cyan-50 italic overflow-y-auto max-h-[100px] scrollbar-hide">
                  {state === 'listening' ? `"${transcript || "READY_FOR_COMMANDS..."}"` : (
                    <div className="prose-transparent">
                      <ReactMarkdown>
                        {response || "DECRYPTING_RESPONSE..."}
                      </ReactMarkdown>
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

      </main>

      {/* Bottom Controls: Quick Access */}
      <footer className="w-full max-w-lg grid grid-cols-5 gap-4 z-10 px-2 pb-2">
        <FooterItem icon={<Youtube />} label="MEDIA" color="red" />
        <FooterItem icon={<MessageSquare />} label="SOCIAL" color="green" />
        <div 
          onClick={toggleListening}
          className="flex flex-col items-center gap-2 p-3 rounded-xl bg-jarvis-cyan text-black shadow-[0_0_20px_rgba(34,211,238,0.5)] cursor-pointer hover:scale-105 active:scale-95 transition-all"
        >
          <div className="text-sm font-black font-display">AI</div>
          <span className="text-[9px] font-mono font-bold tracking-tighter uppercase leading-none">CHAT</span>
        </div>
        <FooterItem icon={<HardDrive />} label="FILES" color="blue" />
        <FooterItem icon={<Settings />} label="CONFIG" color="gray" />
      </footer>

      {/* Not Supported Mask */}
      {!isSupported && (
        <div className="absolute inset-0 z-[100] bg-black/98 flex items-center justify-center p-10 text-center backdrop-blur-3xl">
          <div className="glass-card p-10 border-red-500/50 max-w-sm">
             <div className="w-16 h-16 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-6 border border-red-500/30">
                <Smartphone className="text-red-500 w-8 h-8" />
             </div>
            <h2 className="text-xl font-display text-white mb-2 uppercase tracking-wide font-black">Interface_Error</h2>
            <p className="text-slate-500 text-[10px] font-mono leading-relaxed tracking-tight">
              NEURAL VOICE RECOGNITION INTERFACE REJECTED BY HOST KERNEL. PLEASE INITIALIZE SECURE BROWSER ENVIRONMENT FOR BIOMETRIC SYNC.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

// --- Subcomponents ---

function SystemVal({ label, value }: { label: string, value: string }) {
  return (
    <div className="text-right">
      <div className="text-[10px] font-mono text-cyan-600 tracking-tighter font-bold">{label}</div>
      <div className="text-xl font-mono text-white leading-none mt-1">{value}</div>
    </div>
  );
}

function SideToggle({ icon, label, active }: { icon: React.ReactNode, label: string, active: boolean }) {
  return (
    <div className="flex items-center justify-end gap-3 group px-4">
      <span className="text-[9px] text-jarvis-cyan font-mono opacity-0 group-hover:opacity-100 transition-opacity tracking-widest uppercase font-bold">{label}</span>
      <div className={cn(
        "w-10 h-10 border transition-all duration-300 rounded flex items-center justify-center bg-white/5",
        active ? "border-jarvis-cyan bg-jarvis-cyan/10 text-jarvis-cyan glow-cyan" : "border-white/10 text-slate-600"
      )}>
        {React.cloneElement(icon as React.ReactElement, { className: 'w-4 h-4' })}
      </div>
    </div>
  );
}

function FooterItem({ icon, label, color }: { icon: React.ReactNode, label: string, color: string }) {
  return (
    <div className="flex flex-col items-center gap-2 p-3 rounded-xl bg-white/5 border border-white/10 hover:border-jarvis-cyan hover:bg-white/10 cursor-pointer transition-all group active:scale-95 shadow-sm">
      <div className={cn(
        "text-lg transition-colors scale-110",
        "group-hover:text-white",
        color === 'red' ? 'text-red-500/80' : 
        color === 'green' ? 'text-green-500/80' :
        color === 'blue' ? 'text-blue-500/80' : 'text-slate-500'
      )}>
        {React.cloneElement(icon as React.ReactElement, { className: 'w-5 h-5' })}
      </div>
      <span className="text-[8px] font-mono text-cyan-800 tracking-tighter uppercase font-black">{label}</span>
    </div>
  );
}

function StatCard({ icon, label, value, color }: { icon: React.ReactNode, label: string, value: string, color: 'cyan' | 'amber' }) {
  return (
    <div className="hud-panel flex flex-col gap-1 ring-1 ring-white/5">
      <div className="flex items-center gap-2 opacity-50">
        <span className={cn(color === 'cyan' ? 'text-jarvis-cyan' : 'text-jarvis-amber')}>{icon}</span>
        <span className="text-[10px] uppercase font-mono tracking-widest font-bold">{label}</span>
      </div>
      <div className="text-xl font-mono text-white">{value}</div>
      <div className="w-full h-1 bg-slate-800 rounded-full mt-2 overflow-hidden">
        <motion.div 
          initial={{ width: 0 }}
          animate={{ width: value }}
          className={cn("h-full rounded-full", color === 'cyan' ? 'bg-jarvis-cyan shadow-[0_0_8px_#22d3ee]' : 'bg-jarvis-amber shadow-[0_0_8px_#fbbf24]')} 
        />
      </div>
    </div>
  );
}

function QuickAction({ icon, label, active }: { icon: React.ReactNode, label: string, active: boolean }) {
  return (
    <div className="flex flex-col items-center gap-1 group">
      <button className={cn(
        "w-12 h-12 rounded-full flex items-center justify-center transition-all duration-300 glass-card",
        active ? "bg-jarvis-cyan/20 border-jarvis-cyan text-jarvis-cyan shadow-[0_0_10px_rgba(34,211,238,0.3)]" : "text-slate-500 border-white/5"
      )}>
        {React.cloneElement(icon as React.ReactElement, { className: 'w-5 h-5' })}
      </button>
      <span className="text-[8px] uppercase font-mono tracking-tighter opacity-40 group-hover:opacity-100 transition-opacity font-bold">{label}</span>
    </div>
  );
}

function AppIcon({ icon, label }: { icon: React.ReactNode, label: string }) {
  return (
    <div className="flex flex-col items-center gap-1 min-w-[70px] group">
      <div className="w-14 h-14 rounded-2xl glass-card flex items-center justify-center hover:scale-110 active:scale-95 transition-all duration-200 cursor-pointer border-white/5 group-hover:border-jarvis-cyan/40 shadow-lg">
        {React.cloneElement(icon as React.ReactElement, { className: 'w-7 h-7' })}
      </div>
      <span className="text-[9px] text-slate-600 font-mono font-bold group-hover:text-jarvis-cyan/60">{label}</span>
    </div>
  );
}

