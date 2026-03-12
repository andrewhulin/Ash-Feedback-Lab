import React from 'react';
import { Figma } from 'lucide-react';
import { useAgencyStore } from '../store/agencyStore';

const SimulatorStatus: React.FC = () => {
  const figmaUrl = useAgencyStore((s) => s.figmaUrl);
  const figmaScreens = useAgencyStore((s) => s.figmaScreens);
  const figmaLoading = useAgencyStore((s) => s.figmaLoading);

  const isConnected = !!figmaUrl && figmaScreens.length > 0;

  if (figmaLoading) {
    return (
      <div className="flex items-center gap-1.5 px-2 py-1 rounded-md text-[9px] font-bold uppercase tracking-wider border bg-violet-50 text-violet-600 border-violet-200 w-20">
        <Figma size={10} />
        <span style={{ width: 'fit-content' }}>Loading...</span>
        <span className="w-1.5 h-1.5 rounded-full bg-violet-400 animate-pulse" />
      </div>
    );
  }

  return (
    <div
      className={`flex items-center gap-1.5 px-2 py-1 rounded-md text-[9px] font-bold uppercase tracking-wider border transition-colors w-20 ${
        isConnected
          ? 'bg-emerald-50 text-emerald-600 border-emerald-200'
          : 'bg-zinc-50 text-zinc-400 border-zinc-200'
      }`}
      title={
        isConnected
          ? `Figma: ${figmaScreens.length} screens loaded`
          : 'No Figma file connected'
      }
    >
      <Figma size={10} />
      {isConnected ? (
        <>
          <span style={{ width: 'fit-content' }}>{figmaScreens.length} screens</span>
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
        </>
      ) : (
        <span style={{ width: 'fit-content' }}>No Figma</span>
      )}
    </div>
  );
};

export default SimulatorStatus;
