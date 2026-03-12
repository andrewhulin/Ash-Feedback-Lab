import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X } from 'lucide-react';
import type { FeedbackItem } from '../types';
import { getActiveAgentSet, useAgencyStore } from '../store/agencyStore';
import { useSceneManager } from '../three/SceneContext';
import { useStore } from '../store/useStore';

interface FeedbackDetailModalProps {
  item: FeedbackItem;
  onClose: () => void;
}

function formatScreenLabel(screenId: string): string {
  return screenId
    .replace(/[-_]/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

const FeedbackDetailModal: React.FC<FeedbackDetailModalProps> = ({ item, onClose }) => {
  const activeSet = getActiveAgentSet();
  const agent = activeSet.agents.find((a) => a.index === item.personaIndex) || null;
  const scene = useSceneManager();
  const { setInspectorTab } = useStore();

  const sentimentClasses =
    item.sentiment === 'positive' || item.sentiment === 'delighted'
      ? 'text-emerald-600 bg-emerald-50 border-emerald-200'
      : item.sentiment === 'confused' || item.sentiment === 'frustrated'
      ? 'text-orange-600 bg-orange-50 border-orange-200'
      : 'text-zinc-600 bg-zinc-50 border-zinc-200';

  const handleAskFollowUp = () => {
    // Open chat with the persona tied to this feedback
    if (agent) {
      scene?.startChat(agent.index);

      // Bring this feedback card into the chat history as context
      useAgencyStore.setState((s) => {
        const current = s.agentHistories[agent.index] || [];
        return {
          agentHistories: {
            ...s.agentHistories,
            [agent.index]: [
              ...current,
              {
                role: 'assistant',
                content:
                  `Let's talk about this feedback card:\n\n` +
                  `Screen: ${formatScreenLabel(item.screenId)}\n` +
                  `Sentiment: ${item.sentiment}\n` +
                  `Summary: ${item.about}\n\n` +
                  item.feedback,
              },
            ],
          },
        };
      });

      setInspectorTab('chat');
    }

    onClose();
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[120] flex items-center justify-center p-6 pointer-events-auto overflow-hidden">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-white/70 backdrop-blur-xl"
        />

        {/* Panel */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 20 }}
          className="relative w-full max-w-xl bg-white rounded-[32px] shadow-[0_32px_64px_-12px_rgba(0,0,0,0.12)] border border-zinc-100 overflow-hidden"
        >
          <button
            onClick={onClose}
            className="absolute top-5 right-5 p-2 text-zinc-300 hover:text-zinc-600 hover:bg-zinc-100 rounded-full transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>

          <div className="px-7 pt-7 pb-6">
            <div className="flex items-center justify-between gap-4 mb-4">
              <div className="flex flex-col gap-1">
                <span className="text-[10px] font-black uppercase tracking-[0.18em] text-zinc-400">
                  {formatScreenLabel(item.screenId)}
                </span>
                <h2 className="text-lg font-black text-zinc-900 leading-snug">
                  {item.about}
                </h2>
              </div>

              <span
                className={`inline-flex items-center justify-center text-[10px] font-bold rounded-full px-2.5 py-1 border ${sentimentClasses}`}
              >
                {item.sentiment}
              </span>
            </div>

            {agent && (
              <div className="mb-4 flex items-center gap-2">
                <div
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: agent.color }}
                />
                <span className="text-[10px] font-black uppercase tracking-[0.16em] text-zinc-400">
                  {agent.role} · {agent.department}
                </span>
              </div>
            )}

            <div className="bg-zinc-50/70 border border-zinc-100 rounded-2xl p-4">
              <p className="text-sm text-zinc-700 leading-relaxed whitespace-pre-wrap">
                {item.feedback}
              </p>
            </div>
            <div className="mt-6 flex justify-end">
              <button
                onClick={handleAskFollowUp}
                className="px-6 py-2.5 bg-zinc-900 text-white rounded-full text-[11px] font-black uppercase tracking-[0.18em] hover:bg-black transition-all active:scale-95 cursor-pointer"
              >
                Ask Follow-up In Chat
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

export default FeedbackDetailModal;

