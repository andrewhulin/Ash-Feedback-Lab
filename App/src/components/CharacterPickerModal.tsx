import React, { useState } from 'react';
import { X, ChevronDown, ChevronUp, Plus, Quote, Sparkles } from 'lucide-react';
import { useAgencyStore } from '../store/agencyStore';
import { getAllNpcAgents, type GlobalAgent } from '../data/agents';

interface CharacterPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const CharacterPickerModal: React.FC<CharacterPickerModalProps> = ({ isOpen, onClose }) => {
  const { enabledAgentKeys, toggleAgentKey, phase } = useAgencyStore();
  const allNpcs = getAllNpcAgents();
  const isTestRunning = phase === 'working';

  if (!isOpen) return null;

  const enabledCount = enabledAgentKeys.length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-zinc-50 rounded-3xl shadow-2xl max-w-2xl w-full mx-4 max-h-[88vh] overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="px-7 pt-7 pb-5 shrink-0">
          <div className="flex items-start justify-between mb-1">
            <div>
              <h2 className="text-2xl font-black text-zinc-900 leading-tight">Choose Characters</h2>
              <p className="text-sm text-zinc-500 mt-1.5 leading-relaxed">
                {enabledCount} selected · Each character reviews your designs from a unique perspective
                {isTestRunning && <span className="text-amber-500 ml-1 font-semibold">(locked during test)</span>}
              </p>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-zinc-200/60 rounded-xl transition-colors mt-0.5"
            >
              <X size={18} className="text-zinc-400" />
            </button>
          </div>
        </div>

        {/* Character Cards */}
        <div className="flex-1 overflow-y-auto px-7 pb-4">
          <div className="flex flex-col gap-3">
            {allNpcs.map((agent) => (
              <CharacterCard
                key={agent.key}
                agent={agent}
                isEnabled={enabledAgentKeys.includes(agent.key)}
                isDisabled={isTestRunning}
                onToggle={() => toggleAgentKey(agent.key)}
              />
            ))}

            {/* Create Your Own */}
            <button
              className="group flex items-center gap-4 p-5 rounded-2xl border-2 border-dashed border-zinc-200 hover:border-zinc-300 bg-white/50 hover:bg-white transition-all cursor-pointer"
              onClick={() => {
                // placeholder — will open a create character flow
                alert('Custom character creation coming soon!');
              }}
            >
              <div className="w-12 h-12 rounded-2xl bg-zinc-100 group-hover:bg-zinc-200 flex items-center justify-center transition-colors shrink-0">
                <Plus size={20} className="text-zinc-400 group-hover:text-zinc-600 transition-colors" />
              </div>
              <div className="text-left">
                <p className="text-sm font-bold text-zinc-700 group-hover:text-zinc-900 transition-colors">
                  Create Your Own Character
                </p>
                <p className="text-xs text-zinc-400 mt-0.5 leading-relaxed">
                  Define a custom reviewer with your own backstory, expertise, and perspective
                </p>
              </div>
            </button>
          </div>
        </div>

        {/* Footer */}
        <div className="px-7 py-5 border-t border-zinc-200/60 shrink-0 bg-white/80 backdrop-blur-sm">
          <button
            onClick={onClose}
            className="w-full py-3.5 bg-zinc-900 hover:bg-black text-white rounded-2xl text-xs font-black uppercase tracking-widest transition-all active:scale-[0.98]"
          >
            Done — {enabledCount} character{enabledCount !== 1 ? 's' : ''} selected
          </button>
        </div>
      </div>
    </div>
  );
};

function CharacterCard({
  agent,
  isEnabled,
  isDisabled,
  onToggle,
}: {
  agent: GlobalAgent;
  isEnabled: boolean;
  isDisabled: boolean;
  onToggle: () => void;
}) {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <div
      className={`rounded-2xl border-2 overflow-hidden transition-all duration-200 ${
        isEnabled
          ? 'bg-white border-zinc-200 shadow-sm'
          : 'bg-white/60 border-zinc-100 opacity-70'
      } ${isDisabled ? 'cursor-not-allowed' : ''}`}
    >
      {/* Top Row — always visible */}
      <div
        className={`flex items-center gap-4 p-4 ${!isDisabled ? 'cursor-pointer hover:bg-zinc-50/50' : ''}`}
        onClick={isDisabled ? undefined : onToggle}
      >
        {/* Avatar */}
        <div
          className="w-12 h-12 rounded-2xl shrink-0 flex items-center justify-center text-white text-lg font-black shadow-sm"
          style={{ backgroundColor: agent.color }}
        >
          {agent.role.charAt(0)}
        </div>

        {/* Name + Role */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2.5">
            <span className="text-base font-black text-zinc-900">{agent.role}</span>
            {agent.age && (
              <span className="text-xs text-zinc-400 font-medium">{agent.age}yo</span>
            )}
          </div>
          <p className="text-xs text-zinc-500 mt-0.5">{agent.department}</p>
        </div>

        {/* Toggle */}
        <div className="shrink-0">
          <div
            className={`w-11 h-6 rounded-full transition-all flex items-center ${
              isEnabled ? 'bg-emerald-500 justify-end' : 'bg-zinc-200 justify-start'
            } ${isDisabled ? 'opacity-50' : ''}`}
          >
            <div className="w-5 h-5 bg-white rounded-full shadow-sm mx-0.5" />
          </div>
        </div>
      </div>

      {/* Expertise Tags + Expand */}
      <div className="px-4 pb-3">
        <div className="flex items-center gap-2 flex-wrap">
          {agent.expertise.slice(0, 3).map((tag) => (
            <span
              key={tag}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold"
              style={{
                backgroundColor: `${agent.color}12`,
                color: agent.color,
              }}
            >
              {tag}
            </span>
          ))}
          {agent.expertise.length > 3 && (
            <span className="text-[10px] text-zinc-400 font-medium">
              +{agent.expertise.length - 3}
            </span>
          )}

          <button
            onClick={(e) => {
              e.stopPropagation();
              setIsExpanded(!isExpanded);
            }}
            className="ml-auto flex items-center gap-1 text-[10px] font-bold text-zinc-400 hover:text-zinc-600 transition-colors uppercase tracking-wider"
          >
            {isExpanded ? 'Less' : 'More'}
            {isExpanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
          </button>
        </div>
      </div>

      {/* Expanded Content */}
      {isExpanded && (
        <div className="px-4 pb-4 border-t border-zinc-100">
          {/* Mission */}
          <div className="mt-3 mb-3">
            <div className="flex items-center gap-1.5 mb-1.5">
              <Sparkles size={11} className="text-zinc-400" />
              <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400">Mission</span>
            </div>
            <p className="text-xs text-zinc-600 leading-relaxed">{agent.mission}</p>
          </div>

          {/* Backstory */}
          {agent.backstory && (
            <div className="mb-3">
              <p className="text-[10px] font-black uppercase tracking-widest text-zinc-400 mb-1.5">Backstory</p>
              <p className="text-xs text-zinc-600 leading-relaxed">{agent.backstory}</p>
            </div>
          )}

          {/* Personality */}
          <div className="mb-3">
            <p className="text-[10px] font-black uppercase tracking-widest text-zinc-400 mb-1.5">Personality</p>
            <p className="text-xs text-zinc-600 leading-relaxed">{agent.personality}</p>
          </div>

          {/* Source Quotes */}
          {agent.sourceQuotes && agent.sourceQuotes.length > 0 && (
            <div>
              <div className="flex items-center gap-1.5 mb-2">
                <Quote size={11} className="text-zinc-400" />
                <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400">
                  Inspired by Real Interviews
                </span>
              </div>
              <div className="flex flex-col gap-2">
                {agent.sourceQuotes.map((sq, i) => (
                  <div
                    key={i}
                    className="rounded-xl bg-zinc-50 border border-zinc-100 px-3.5 py-2.5"
                  >
                    <p className="text-[11px] text-zinc-600 leading-relaxed italic">
                      "{sq.quote}"
                    </p>
                    <p className="text-[10px] text-zinc-400 mt-1.5 font-medium">
                      — {sq.source}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default CharacterPickerModal;
