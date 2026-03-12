import { useAgencyStore } from '../store/agencyStore';
import { AgentFunctionCall } from './agencyService';
import { getActiveAgentSet } from '../store/agencyStore';

export class ToolHandlerService {
  /**
   * Process a function call returned by a persona and update the store.
   * Returns true if the call was handled.
   */
  static async process(
    fn: AgentFunctionCall,
    callerIndex: number,
    scene: { setNpcWorking: (index: number, working: boolean) => void } | null
  ): Promise<boolean> {
    const store = useAgencyStore.getState();

    switch (fn.name) {
      case 'give_feedback': {
        const { feedback, sentiment, about, screen_name } = fn.args as {
          feedback: string;
          sentiment: 'positive' | 'confused' | 'frustrated' | 'delighted' | 'neutral';
          about: string;
          screen_name?: string;
        };

        // Use screen_name from LLM if provided, fall back to tracked screen
        const currentScreen = screen_name || store.personaScreens[callerIndex] || 'design';

        // Update the persona's current screen based on what the LLM identified
        if (screen_name) {
          store.setPersonaScreen(callerIndex, screen_name);
        }

        store.addFeedbackItem({
          personaIndex: callerIndex,
          screenId: currentScreen,
          feedback,
          sentiment,
          about,
        });

        store.addLogEntry({
          agentIndex: callerIndex,
          action: `gave ${sentiment} feedback about "${about}": "${feedback.slice(0, 80)}..."`,
        });

        scene?.setNpcWorking(callerIndex, true);
        setTimeout(() => scene?.setNpcWorking(callerIndex, false), 3000);

        return true;
      }

      case 'express_emotion': {
        const { emotion, trigger } = fn.args as {
          emotion: 'confused' | 'delighted' | 'frustrated' | 'happy' | 'skeptical';
          trigger: string;
        };

        store.addLogEntry({
          agentIndex: callerIndex,
          action: `feels ${emotion} — "${trigger}"`,
        });

        if (scene && 'kickNpcDriver' in scene) {
          (scene as any).kickNpcDriver(callerIndex);
        }

        return true;
      }

      case 'think_aloud': {
        const { thought } = fn.args as { thought: string };

        store.addLogEntry({
          agentIndex: callerIndex,
          action: `thinks: "${thought}"`,
        });

        return true;
      }

      // ── Figma screen navigation ─────────────────────────────
      case 'navigate_to_screen': {
        const { screen_name, reason } = fn.args as {
          screen_name: string;
          reason: string;
        };

        // Find the matching Figma screen (case-insensitive partial match)
        const figmaScreens = store.figmaScreens;
        const target = figmaScreens.find(
          (s) => s.name.toLowerCase() === screen_name.toLowerCase()
        ) || figmaScreens.find(
          (s) => s.name.toLowerCase().includes(screen_name.toLowerCase())
        );

        if (target) {
          store.setPersonaScreen(callerIndex, target.name);
          store.addLogEntry({
            agentIndex: callerIndex,
            action: `navigates to "${target.name}" — ${reason}`,
          });
        } else {
          store.addLogEntry({
            agentIndex: callerIndex,
            action: `tried to navigate to "${screen_name}" but screen not found`,
          });
        }

        scene?.setNpcWorking(callerIndex, true);
        setTimeout(() => scene?.setNpcWorking(callerIndex, false), 1500);

        return true;
      }

      default:
        console.warn(`[ToolHandler] Unknown function: ${fn.name}`);
        return false;
    }
  }
}
