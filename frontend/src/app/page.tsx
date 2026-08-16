"use client";

import { useState, useEffect } from "react";
import { checkWallet, connectWallet, getCurrentServing, getPosition, joinQueue } from "../utils/soroban";
import { fetchEstimatedWait } from "../utils/backend";

export default function QueueChain() {
  const [connectionMode, setConnectionMode] = useState<"manual" | "automatic">("automatic");
  const [walletAddress, setWalletAddress] = useState<string | null>(null);
  
  const [yourToken, setYourToken] = useState<number | null>(null);
  const [currentToken, setCurrentToken] = useState<number>(1);
  const [estimatedWait, setEstimatedWait] = useState<number | null>(null);
  const [isJoined, setIsJoined] = useState(false);
  const [loading, setLoading] = useState(false);

  // Auto-connect if mode is automatic
  useEffect(() => {
    if (connectionMode === "automatic") {
      checkWallet().then(address => {
        if (address) setWalletAddress(address);
      });
    }
  }, [connectionMode]);

  // Initial load and polling
  useEffect(() => {
    const fetchData = async () => {
      const serving = await getCurrentServing();
      setCurrentToken(serving);
      
      if (walletAddress) {
        const position = await getPosition(walletAddress);
        if (position > 0) {
          setYourToken(position);
          setIsJoined(true);
          const wait = await fetchEstimatedWait(position, serving);
          setEstimatedWait(wait);
        } else {
          setYourToken(null);
          setIsJoined(false);
          setEstimatedWait(null);
        }
      }
    };
    
    fetchData();
    const interval = setInterval(fetchData, 5000);
    return () => clearInterval(interval);
  }, [walletAddress]);

  const handleConnect = async () => {
    const address = await connectWallet();
    if (address) {
      setWalletAddress(address);
    }
  };

  const handleJoin = async () => {
    if (!walletAddress) {
      if (connectionMode === "manual") {
        await handleConnect();
      } else {
        const addr = await connectWallet();
        if (addr) setWalletAddress(addr);
        else return;
      }
    }
    
    const targetAddress = walletAddress || await connectWallet();
    if (!targetAddress) return;
    
    if (walletAddress !== targetAddress) setWalletAddress(targetAddress);

    setLoading(true);
    const position = await joinQueue(targetAddress);
    if (position) {
      setYourToken(position);
      setIsJoined(true);
      const wait = await fetchEstimatedWait(position, currentToken);
      setEstimatedWait(wait);
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-neutral-900 via-black to-black text-white selection:bg-blue-500/30 flex items-center justify-center p-6 font-sans">
      <div className="w-full max-w-4xl space-y-12">
        
        {/* Header */}
        <header className="flex items-center justify-between py-4 border-b border-white/10">
          <div className="flex items-center space-x-3 group cursor-pointer">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center font-bold text-xl shadow-[0_0_20px_rgba(79,70,229,0.4)] group-hover:scale-105 transition-transform duration-300">
              Q
            </div>
            <h1 className="text-3xl font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white to-neutral-400">QueueChain</h1>
          </div>
          
          <div className="flex items-center space-x-6">
            {!walletAddress ? (
              <div className="relative">
                <select 
                  value={connectionMode} 
                  onChange={(e) => setConnectionMode(e.target.value as "manual" | "automatic")}
                  className="bg-white/5 border border-white/10 backdrop-blur-md text-sm rounded-full pl-4 pr-10 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500/50 appearance-none text-neutral-300 transition-all hover:bg-white/10 cursor-pointer"
                >
                  <option value="manual" className="bg-neutral-900">Manual</option>
                  <option value="automatic" className="bg-neutral-900">Automatic</option>
                </select>
                <svg className="w-4 h-4 absolute right-4 top-1/2 -translate-y-1/2 text-neutral-400 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
              </div>
            ) : (
              <div className="px-4 py-2 text-sm font-medium text-emerald-400 bg-emerald-400/10 border border-emerald-400/20 rounded-full">
                Connected
              </div>
            )}
            
            {connectionMode === "manual" && !walletAddress && (
              <button onClick={handleConnect} className="text-sm font-medium px-6 py-2 rounded-full bg-blue-600 hover:bg-blue-500 transition-all shadow-[0_0_15px_rgba(37,99,235,0.4)] hover:shadow-[0_0_25px_rgba(37,99,235,0.6)] transform hover:-translate-y-0.5">
                Connect Wallet
              </button>
            )}
            {walletAddress && (
              <div className="px-4 py-2 rounded-full bg-white/5 border border-white/10 flex items-center space-x-2">
                <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
                <span className="text-sm text-neutral-300 font-mono">
                  {walletAddress.slice(0, 4)}...{walletAddress.slice(-4)}
                </span>
              </div>
            )}
          </div>
        </header>

        {/* Content */}
        <main className="grid md:grid-cols-2 gap-12 items-start">
          <div className="space-y-8">
            <div className="space-y-4">
              <h2 className="text-4xl font-extrabold tracking-tight">Decentralized <br/><span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-indigo-500">Queue Management</span></h2>
              <p className="text-lg text-neutral-400 leading-relaxed">
                Experience transparent, tamper-proof state management on-chain. Soroban handles the integrity of your position, while the backend predicts your wait time in real-time.
              </p>
            </div>

            <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-3xl p-8 shadow-2xl relative overflow-hidden group">
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-500 to-indigo-500 opacity-50 group-hover:opacity-100 transition-opacity"></div>
              
              {!isJoined ? (
                <div className="flex flex-col items-center justify-center space-y-6 py-8 text-center">
                  <div className="w-20 h-20 rounded-full bg-blue-500/10 flex items-center justify-center border border-blue-500/20">
                    <svg className="w-10 h-10 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M12 4v16m8-8H4"></path></svg>
                  </div>
                  <div>
                    <h3 className="text-2xl font-bold mb-2">Ready to join?</h3>
                    <p className="text-neutral-400 text-sm">Secure your position on the Soroban network.</p>
                  </div>
                  <button 
                    onClick={handleJoin}
                    disabled={loading}
                    className={`w-full max-w-xs ${loading ? "bg-neutral-700 cursor-not-allowed" : "bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500"} text-white font-bold py-4 rounded-full transition-all transform active:scale-95 shadow-[0_0_30px_rgba(79,70,229,0.3)] hover:shadow-[0_0_40px_rgba(79,70,229,0.5)]`}
                  >
                    {loading ? (
                      <span className="flex items-center justify-center space-x-2">
                        <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                        <span>Joining...</span>
                      </span>
                    ) : (
                      (!walletAddress && connectionMode === "manual" ? "Connect & Join Queue" : "Join Queue")
                    )}
                  </button>
                </div>
              ) : (
                <div className="space-y-8 animate-in fade-in zoom-in duration-500">
                  <div className="flex flex-col items-center text-center">
                    <p className="text-sm font-medium text-blue-400 tracking-widest uppercase mb-4">Your Token</p>
                    <div className="w-32 h-32 rounded-full border-[6px] border-blue-500/30 flex items-center justify-center relative shadow-[0_0_40px_rgba(59,130,246,0.2)]">
                      <div className="absolute inset-0 rounded-full border-t-[6px] border-blue-400 animate-[spin_4s_linear_infinite]"></div>
                      <span className="text-5xl font-black bg-clip-text text-transparent bg-gradient-to-b from-white to-neutral-400">#{yourToken}</span>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-black/40 rounded-2xl p-4 border border-white/5 flex flex-col items-center justify-center">
                      <p className="text-xs text-neutral-500 font-medium uppercase mb-1">Now Serving</p>
                      <p className="text-2xl font-bold text-white">#{currentToken}</p>
                    </div>
                    <div className="bg-black/40 rounded-2xl p-4 border border-white/5 flex flex-col items-center justify-center">
                      <p className="text-xs text-neutral-500 font-medium uppercase mb-1">Est. Wait</p>
                      <p className="text-2xl font-bold text-emerald-400">{estimatedWait !== null ? `${estimatedWait}m` : "--"}</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
          
          <div className="space-y-6 hidden md:block">
            <div className="bg-[#1E1E1E] rounded-2xl p-6 border border-white/10 shadow-xl font-mono text-sm">
              <div className="flex space-x-2 mb-4">
                <div className="w-3 h-3 rounded-full bg-red-500/80"></div>
                <div className="w-3 h-3 rounded-full bg-yellow-500/80"></div>
                <div className="w-3 h-3 rounded-full bg-green-500/80"></div>
              </div>
              <pre className="text-neutral-400 leading-relaxed overflow-x-auto">
                <span className="text-purple-400">fn</span> <span className="text-blue-400">join_queue</span>(env: Env, user: Address) {'{'}
                <br/>
                {'  '}user.<span className="text-yellow-300">require_auth</span>();
                <br/>
                {'  '}<span className="text-purple-400">let mut</span> q = Queue::get(&env);
                <br/>
                {'  '}q.last_token += <span className="text-orange-400">1</span>;
                <br/>
                {'  '}env.storage().instance().set(&DataKey::Queue, &q);
                <br/>
                {'}'}
              </pre>
            </div>
            
            <div className="bg-white/5 backdrop-blur-md rounded-2xl p-6 border border-white/10 flex items-start space-x-4">
              <div className="w-10 h-10 rounded-full bg-indigo-500/20 flex flex-shrink-0 items-center justify-center border border-indigo-500/30">
                <svg className="w-5 h-5 text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path></svg>
              </div>
              <div>
                <h4 className="font-semibold text-white mb-1">Real-time Sync</h4>
                <p className="text-sm text-neutral-400">The state updates atomically on the blockchain. Your position is cryptographically guaranteed.</p>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
