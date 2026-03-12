import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import { LLMMessage } from '../services/llm/types'
import { FeedbackItem } from '../types'
import { AgentSet, AgentData, DEFAULT_AGENT_SET_ID, getAgentSet, AgentKey, getDefaultEnabledKeys, resolveEnabledAgents, PLAYER_AGENT } from '../data/agents'
import type { FigmaScreen } from '../services/figmaService'

export type TaskStatus = 'scheduled' | 'on_hold' | 'in_progress' | 'done'

export interface Task {
  id: string
  title: string
  description: string
  assignedAgentIds: number[]
  status: TaskStatus
  parentTaskId?: string
  requiresClientApproval: boolean
  output?: string
  createdAt: number
  updatedAt: number
}

export interface ActionLogEntry {
  id: string
  timestamp: number
  agentIndex: number
  action: string
  taskId?: string
}

export interface DebugLogEntry {
  id: string
  timestamp: number
  agentIndex: number
  agentName: string
  phase: 'request' | 'response'
  systemPrompt: string
  dynamicContext: string
  messages: LLMMessage[]
  rawContent: string
  status: 'pending' | 'completed' | 'error'
  taskId?: string
}

export type ProjectPhase = 'idle' | 'briefing' | 'working' | 'awaiting_approval' | 'done'

interface AgencyState {
  // ── Project ──────────────────────────────────────────────────
  clientBrief: string
  phase: ProjectPhase
  finalOutput: string | null

  // ── Tasks ────────────────────────────────────────────────────
  tasks: Task[]

  // ── Feedback Lab ──────────────────────────────────────────
  feedbackItems: FeedbackItem[]
  personaScreens: Record<number, string>

  // ── Figma ──────────────────────────────────────────────────
  figmaFileKey: string | null
  figmaNodeId: string | null
  figmaUrl: string | null
  figmaScreens: FigmaScreen[]
  figmaLoading: boolean

  // ── Log ──────────────────────────────────────────────────────
  actionLog: ActionLogEntry[]
  debugLog: DebugLogEntry[]

  // ── Conversation histories (Agnostic standard) ───────────────
  agentHistories: Record<number, LLMMessage[]>
  agentSummaries: Record<number, string>
  boardroomHistories: Record<string, LLMMessage[]>

  // ── Agent Set ────────────────────────────────────────────────
  selectedAgentSetId: string;
  enabledAgentKeys: AgentKey[];

  // ── UI ───────────────────────────────────────────────────────
  isKanbanOpen: boolean
  isLogOpen: boolean
  isFinalOutputOpen: boolean;
  pendingApprovalTaskId: string | null;
  logFilterAgentIndex: number | null;
  isResizing: boolean;
  isPaused: boolean;
  pauseOnCall: boolean;

  // ── Actions — Project ─────────────────────────────────────────
  setClientBrief: (brief: string) => void;
  setPhase: (phase: ProjectPhase) => void;
  setFinalOutput: (output: string) => void;

  // ── Actions — Tasks ───────────────────────────────────────────
  addTask: (task: Omit<Task, 'id' | 'createdAt' | 'updatedAt'>) => Task;
  removeTask: (taskId: string) => void;
  updateTaskStatus: (taskId: string, status: TaskStatus) => void;
  setTaskOutput: (taskId: string, output: string) => void;

  // ── Actions — Feedback Lab ────────────────────────────────
  addFeedbackItem: (item: Omit<FeedbackItem, 'id' | 'timestamp'>) => FeedbackItem;
  setPersonaScreen: (agentIndex: number, screenId: string) => void;

  // ── Actions — Figma ────────────────────────────────────
  setFigmaConfig: (fileKey: string, nodeId: string | null, url: string) => void;
  setFigmaScreens: (screens: FigmaScreen[]) => void;
  setFigmaLoading: (loading: boolean) => void;

  // ── Actions — Log ─────────────────────────────────────────────
  addLogEntry: (entry: Omit<ActionLogEntry, 'id' | 'timestamp'>) => void;
  addDebugLogEntry: (entry: Omit<DebugLogEntry, 'id' | 'timestamp'>) => void;

  // ── Actions — History ───────────────────────────────────────
  appendAgentHistory: (agentIndex: number, role: 'user' | 'assistant', parts: any[]) => void;
  setAgentSummary: (agentIndex: number, summary: string) => void;
  appendBoardroomHistory: (taskId: string, role: 'user' | 'assistant', parts: any[]) => void;
  clearAllHistories: () => void;

  // ── Actions — UI ──────────────────────────────────────────────
  setKanbanOpen: (open: boolean) => void;
  setLogOpen: (open: boolean, filterAgent?: number | null) => void;
  setFinalOutputOpen: (open: boolean) => void;
  setPendingApproval: (taskId: string | null) => void;
  setIsResizing: (isResizing: boolean) => void;
  togglePause: () => void;
  setPaused: (paused: boolean) => void;
  togglePauseOnCall: () => void;
  resetProject: () => void;
  setAgentSet: (id: string) => void;
  setEnabledAgentKeys: (keys: AgentKey[]) => void;
  toggleAgentKey: (key: AgentKey) => void;
}

const uid = () => `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`

export const useAgencyStore = create<AgencyState>()(
  persist(
    (set) => ({
      selectedAgentSetId: DEFAULT_AGENT_SET_ID,
      enabledAgentKeys: getDefaultEnabledKeys(),
      clientBrief: '',
      phase: 'idle',
      finalOutput: null,
      tasks: [],
      feedbackItems: [],
      personaScreens: {},
      figmaFileKey: null,
      figmaNodeId: null,
      figmaUrl: null,
      figmaScreens: [],
      figmaLoading: false,
      actionLog: [],
      debugLog: [],
      agentHistories: {},
      agentSummaries: {},
      boardroomHistories: {},
      isKanbanOpen: true,
      isLogOpen: true,
      isFinalOutputOpen: false,
      pendingApprovalTaskId: null,
      logFilterAgentIndex: null,
      isResizing: false,
      isPaused: false,
      pauseOnCall: false,

      resetProject: () => set({
        clientBrief: '',
        phase: 'idle',
        finalOutput: null,
        tasks: [],
        feedbackItems: [],
        personaScreens: {},
        figmaFileKey: null,
        figmaNodeId: null,
        figmaUrl: null,
        figmaScreens: [],
        figmaLoading: false,
        actionLog: [],
        debugLog: [],
        agentHistories: {},
        agentSummaries: {},
        boardroomHistories: {},
        pendingApprovalTaskId: null,
        isFinalOutputOpen: false,
        isPaused: false,
      }),

      setClientBrief: (brief) => set({ clientBrief: brief }),
      setPhase: (phase) => set({ phase }),
      setFinalOutput: (output) => set({ finalOutput: output }),

      addTask: (task) => {
        const newTask: Task = {
          ...task,
          id: `task_${uid()}`,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        }
        set((s) => ({ tasks: [...s.tasks, newTask] }))
        return newTask
      },

      removeTask: (taskId) =>
        set((s) => {
          const newTasks = s.tasks.filter((t) => t.id !== taskId);
          const hasRemainingTasks = newTasks.some(t => t.status !== 'done');
          const isWorking = s.phase === 'working' || s.phase === 'awaiting_approval';

          let nextPhase = s.phase;
          if (isWorking && !hasRemainingTasks) {
            nextPhase = 'done';
          }

          return {
            tasks: newTasks,
            phase: nextPhase,
            pendingApprovalTaskId: s.pendingApprovalTaskId === taskId ? null : s.pendingApprovalTaskId,
          };
        }),

      updateTaskStatus: (taskId, status) =>
        set((s) => {
          const task = s.tasks.find((t) => t.id === taskId);
          if (!task) return {};
          if (task.status === 'done' && (status === 'in_progress' || status === 'on_hold')) {
            return {};
          }
          return {
            tasks: s.tasks.map((t) =>
              t.id === taskId ? { ...t, status, updatedAt: Date.now() } : t
            ),
          };
        }),

      setTaskOutput: (taskId, output) =>
        set((s) => ({
          tasks: s.tasks.map((t) =>
            t.id === taskId ? { ...t, output, updatedAt: Date.now() } : t
          ),
        })),

      // ── Feedback Lab actions ──────────────────────────────
      addFeedbackItem: (item) => {
        const { feedbackItems } = useAgencyStore.getState()
        // Limit: one feedback card per character per screen
        const existing = feedbackItems.find(
          (f) => f.personaIndex === item.personaIndex && f.screenId === item.screenId,
        )
        if (existing) {
          // Replace the existing feedback for this character+screen combo
          set((s) => ({
            feedbackItems: s.feedbackItems.map((f) =>
              f.id === existing.id
                ? { ...f, feedback: item.feedback, sentiment: item.sentiment, about: item.about, timestamp: Date.now() }
                : f,
            ),
          }))
          return existing
        }
        const newItem: FeedbackItem = {
          ...item,
          id: `fb_${uid()}`,
          timestamp: Date.now(),
        }
        set((s) => ({ feedbackItems: [...s.feedbackItems, newItem] }))
        return newItem
      },

      setPersonaScreen: (agentIndex, screenId) =>
        set((s) => ({
          personaScreens: { ...s.personaScreens, [agentIndex]: screenId },
        })),

      // ── Figma actions ──────────────────────────────────────
      setFigmaConfig: (fileKey, nodeId, url) =>
        set({ figmaFileKey: fileKey, figmaNodeId: nodeId, figmaUrl: url }),

      setFigmaScreens: (screens) =>
        set({ figmaScreens: screens }),

      setFigmaLoading: (loading) =>
        set({ figmaLoading: loading }),

      addLogEntry: (entry) =>
        set((s) => ({
          actionLog: [
            ...s.actionLog,
            { ...entry, id: `log_${uid()}`, timestamp: Date.now() },
          ],
        })),

      addDebugLogEntry: (entry) =>
        set((s) => {
          const newEntry = { ...entry, id: `debug_${uid()}`, timestamp: Date.now() };
          const updated = [...s.debugLog, newEntry];
          return { debugLog: updated.length > 30 ? updated.slice(-30) : updated };
        }),

      appendAgentHistory: (agentIndex, role, parts) =>
        set((s) => ({
          agentHistories: {
            ...s.agentHistories,
            [agentIndex]: [
              ...(s.agentHistories[agentIndex] ?? []),
              {
                role,
                content: Array.isArray(parts) ? parts.map(p => typeof p === 'string' ? p : JSON.stringify(p)).join(' ') : String(parts),
              },
            ],
          },
        })),

      setAgentSummary: (agentIndex, summary) =>
        set((s) => ({
          agentSummaries: {
            ...s.agentSummaries,
            [agentIndex]: summary
          }
        })),

      appendBoardroomHistory: (taskId, role, parts) =>
        set((s) => ({
          boardroomHistories: {
            ...s.boardroomHistories,
            [taskId]: [
              ...(s.boardroomHistories[taskId] ?? []),
              {
                role,
                content: Array.isArray(parts) ? parts.map(p => typeof p === 'string' ? p : JSON.stringify(p)).join(' ') : String(parts),
              },
            ],
          },
        })),

      clearAllHistories: () => set({ agentHistories: {}, boardroomHistories: {} }),

      setKanbanOpen: (open) => set({ isKanbanOpen: open }),
      setLogOpen: (open, filterAgent = null) =>
        set({ isLogOpen: open, logFilterAgentIndex: filterAgent ?? null }),
      setFinalOutputOpen: (open) => set({ isFinalOutputOpen: open }),
      setPendingApproval: (taskId) => set({ pendingApprovalTaskId: taskId }),
      setIsResizing: (resizing) => set({ isResizing: resizing }),
      togglePause: () => set((s) => ({ isPaused: !s.isPaused })),
      setPaused: (isPaused) => set({ isPaused }),
      togglePauseOnCall: () => set((s) => {
        const nextPauseOnCall = !s.pauseOnCall;
        if (!nextPauseOnCall && s.isPaused) {
          return { pauseOnCall: nextPauseOnCall, isPaused: false };
        }
        return { pauseOnCall: nextPauseOnCall };
      }),

      setAgentSet: (id) => set({
        selectedAgentSetId: id,
        clientBrief: '',
        phase: 'idle',
        finalOutput: null,
        tasks: [],
        feedbackItems: [],
        personaScreens: {},
        actionLog: [],
        debugLog: [],
        agentHistories: {},
        agentSummaries: {},
        boardroomHistories: {},
        pendingApprovalTaskId: null,
        isFinalOutputOpen: false,
        isPaused: false,
      }),

      setEnabledAgentKeys: (keys) => set({ enabledAgentKeys: keys }),

      toggleAgentKey: (key) => set((s) => {
        const isEnabled = s.enabledAgentKeys.includes(key);
        if (isEnabled) {
          // Don't allow removing the last agent
          if (s.enabledAgentKeys.length <= 1) return {};
          return { enabledAgentKeys: s.enabledAgentKeys.filter(k => k !== key) };
        } else {
          return { enabledAgentKeys: [...s.enabledAgentKeys, key] };
        }
      }),
    }),
    {
      name: 'ash-sandbox-storage',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        pauseOnCall: state.pauseOnCall,
        selectedAgentSetId: state.selectedAgentSetId,
        enabledAgentKeys: state.enabledAgentKeys,
      }),
    }
  )
)

/** Returns a virtual AgentSet built from the currently enabled agents. Safe to call from service/non-React contexts. */
export function getActiveAgentSet(): AgentSet & { agents: AgentData[] } {
  const { enabledAgentKeys, selectedAgentSetId } = useAgencyStore.getState()
  const agents = resolveEnabledAgents(enabledAgentKeys)
  const baseSet = getAgentSet(selectedAgentSetId)
  return {
    ...baseSet,
    companyName: 'Custom Team',
    companyType: `${agents.length - 1} characters selected`,
    agents,
  }
}
