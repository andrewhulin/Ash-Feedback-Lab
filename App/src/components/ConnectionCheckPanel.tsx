import React from 'react';
import { Check, X, Figma } from 'lucide-react';
import { useAgencyStore } from '../store/agencyStore';

interface ConnectionCheckPanelProps {
  onAllPassed?: () => void;
}

const ConnectionCheckPanel: React.FC<ConnectionCheckPanelProps> = ({ onAllPassed }) => {
  const figmaUrl = useAgencyStore((s) => s.figmaUrl);
  const figmaScreens = useAgencyStore((s) => s.figmaScreens);

  const hasFigmaToken = !!localStorage.getItem('figma-token');
  const hasLlmKey = !!localStorage.getItem('byok-config');
  const hasFigmaScreens = figmaScreens.length > 0;

  const checks = [
    { label: 'LLM API Key', passed: hasLlmKey },
    { label: 'Figma Token', passed: hasFigmaToken },
    { label: 'Figma Screens', passed: hasFigmaScreens },
  ];

  const allPassed = checks.every(c => c.passed);

  return (
    <div className="flex flex-col gap-2 p-3 bg-zinc-50 rounded-xl border border-zinc-100">
      <div className="flex items-center gap-2 mb-1">
        <Figma size={12} className="text-violet-500" />
        <span className="text-[9px] font-black uppercase tracking-widest text-zinc-500">
          Connection Status
        </span>
      </div>
      {checks.map((check) => (
        <div key={check.label} className="flex items-center gap-2">
          {check.passed ? (
            <Check size={12} className="text-emerald-500" />
          ) : (
            <X size={12} className="text-zinc-300" />
          )}
          <span className={`text-[10px] font-bold ${check.passed ? 'text-zinc-700' : 'text-zinc-400'}`}>
            {check.label}
          </span>
        </div>
      ))}
    </div>
  );
};

export default ConnectionCheckPanel;
