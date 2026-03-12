import { useEffect, useRef } from 'react'
import { useSceneManager } from '../three/SceneContext'
import { useAgencyStore } from '../store/agencyStore'
import {
  callAgent,
  type AgentFunctionCall,
} from '../services/agencyService'
import { ToolHandlerService } from '../services/toolHandlerService'
import { getActiveAgentSet } from '../store/agencyStore'

const randomBetween = (min: number, max: number) =>
  Math.random() * (max - min) + min

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))

// ─────────────────────────────────────────────────────────────
export function useAgencyOrchestrator() {
  const scene = useSceneManager()
  const sceneRef = useRef(scene)
  useEffect(() => { sceneRef.current = scene }, [scene])

  /** Personas currently being processed — prevents double-dispatch. */
  const runningAgents = useRef(new Set<number>())

  /**
   * Wrapper for tool handler.
   */
  const processFunctionCall = async (fn: AgentFunctionCall, callerIndex: number): Promise<boolean> => {
    return ToolHandlerService.process(fn, callerIndex, sceneRef.current)
  }

  // ── Single persona exploration loop — one call per screen, in order ─
  const runPersonaExploration = async (agentIndex: number) => {
    if (runningAgents.current.has(agentIndex)) return
    runningAgents.current.add(agentIndex)

    const figmaScreens = useAgencyStore.getState().figmaScreens

    useAgencyStore.getState().addLogEntry({
      agentIndex,
      action: `starts reviewing Figma designs (${figmaScreens.length} screens)`,
    })

    // Stagger starts for visual effect
    await sleep(randomBetween(1000, 3000))
    sceneRef.current?.setNpcWorking(agentIndex, true)

    try {
      for (let i = 0; i < figmaScreens.length; i++) {
        // Bail out if simulation was reset
        if (useAgencyStore.getState().phase !== 'working') break

        const screen = figmaScreens[i]

        // Tell the store which screen this character is currently on
        useAgencyStore.getState().setPersonaScreen(agentIndex, screen.name)

        const imageData = screen.imageBase64 || undefined
        const userMessage = imageData
          ? `Here is the "${screen.name}" screen (${i + 1} of ${figmaScreens.length}). Review it now and call give_feedback with screen_name: "${screen.name}". Navigation is handled automatically — do NOT call navigate_to_screen.`
          : `Review the "${screen.name}" screen (${i + 1} of ${figmaScreens.length}) — screenshot unavailable, give feedback based on the name and your character. Call give_feedback with screen_name: "${screen.name}".`

        const response = await callAgent({ agentIndex, userMessage, imageData })

        // Process tool calls — give_feedback, think_aloud, express_emotion
        // Ignore navigate_to_screen: the host controls screen order
        if (response.functionCalls) {
          for (const fn of response.functionCalls) {
            if (fn.name !== 'navigate_to_screen') {
              await processFunctionCall(fn, agentIndex)
            }
          }
        }

        // Pace between screens (skip pause after the last one)
        if (i < figmaScreens.length - 1) {
          await sleep(randomBetween(1500, 3000))
        }
      }

      // Wrap-up
      if (useAgencyStore.getState().phase === 'working') {
        useAgencyStore.getState().addLogEntry({
          agentIndex,
          action: `finished reviewing all designs`,
        })
        sceneRef.current?.setNpcWorking(agentIndex, false)
        sceneRef.current?.kickNpcDriver(agentIndex)
      }
    } catch (err) {
      if ((err as DOMException)?.name !== 'AbortError') {
        console.error(`[Lab] Persona ${agentIndex} exploration error:`, err)
      }
    } finally {
      runningAgents.current.delete(agentIndex)

      // Transition to done when every character has finished
      const activeAgents = getActiveAgentSet().agents.filter(a => !a.isPlayer)
      const allDone = !activeAgents.some(a => runningAgents.current.has(a.index))
      if (allDone && useAgencyStore.getState().phase === 'working') {
        useAgencyStore.getState().setPhase('done')
        useAgencyStore.getState().addLogEntry({
          agentIndex: 0,
          action: `All characters have finished reviewing designs. Check the feedback board!`,
        })
      }
    }
  }

  // ── Start all personas ────────────────────────────────────────
  const startSimulation = () => {
    const agents = getActiveAgentSet().agents
    const npcAgents = agents.filter(a => !a.isPlayer)

    for (const agent of npcAgents) {
      runPersonaExploration(agent.index)
    }
  }

  // ── Chat handler (when user clicks a persona and sends a message) ──
  const handleAgencyMessage = async (
    npcIndex: number,
    text: string,
  ): Promise<string | null> => {
    const store = useAgencyStore.getState()

    // If simulation hasn't started yet, start it when user talks to any NPC
    if (store.phase === 'idle') {
      store.setPhase('working')
      startSimulation()
      return `Starting the design review! Watch the characters react to the Figma screens.`
    }

    // Route through persona's LLM for a contextual, in-character response
    try {
      const response = await callAgent({
        agentIndex: npcIndex,
        userMessage: text,
        chatMode: true,
      })
      return response.text || null
    } catch (err) {
      if ((err as DOMException)?.name !== 'AbortError') {
        console.error('[Lab] Persona chat error:', err)
      }
      return null
    }
  }

  // ── Register handler + subscribe to phase changes ─────────────
  useEffect(() => {
    if (!scene) return

    scene.setAgencyHandler(handleAgencyMessage)

    // Watch for phase changes to start simulation
    const unsub = useAgencyStore.subscribe((s, prev) => {
      if (s.phase === 'working' && prev.phase !== 'working') {
        // Only start if we have Figma screens loaded
        if (s.figmaScreens.length > 0) {
          startSimulation()
        }
      }
    })

    return () => {
      scene.setAgencyHandler(null)
      unsub()
    }
  }, [scene]) // eslint-disable-line react-hooks/exhaustive-deps
}
