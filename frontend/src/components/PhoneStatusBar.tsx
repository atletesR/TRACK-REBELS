import React from 'react';
import { Wifi, Battery } from 'lucide-react';

export const PhoneStatusBar: React.FC = () => {
  return (
    <div className="flex items-center justify-between px-6 pt-3 pb-1 text-[#171717] text-[12px] font-semibold select-none bg-[#f5f5f1]">
      <span className="font-mono font-bold tracking-tight">9:41</span>
      
      {/* Speaker notch / dynamic island */}
      <div className="w-20 h-4 bg-[#171717] rounded-full mx-auto hidden sm:block"></div>

      <div className="flex items-center gap-1.5">
        <span className="text-[10px] font-mono tracking-tighter">5G</span>
        <Wifi className="w-3.5 h-3.5" />
        <Battery className="w-4 h-4 fill-current" />
      </div>
    </div>
  );
};
