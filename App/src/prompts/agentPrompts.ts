import { getActiveAgentSet } from '../store/agencyStore'
import { useAgencyStore } from '../store/agencyStore'
import type { FeedbackItem } from '../types'
import type { FigmaScreen } from '../services/figmaService'

// ─── Build system prompt for a persona reviewing Figma designs ────
export function buildSystemPrompt(agentIndex: number): string {
  const { agents } = getActiveAgentSet()
  const agent = agents.find(a => a.index === agentIndex)
  if (!agent) return ''

  const backstory = agent.backstory || ''
  const age = agent.age || 30

  // Get current screen for this persona
  const store = useAgencyStore.getState()
  const figmaScreens = store.figmaScreens
  const currentScreenName = store.personaScreens[agentIndex]

  // Build available screens list
  const screenNames = figmaScreens.map(s => s.name)
  const screenList = screenNames.length > 0
    ? screenNames.map(n => `  - "${n}"`).join('\n')
    : '  (no screens loaded)'

  // Get previous feedback from this persona
  const previousFeedback = store.feedbackItems
    .filter(f => f.personaIndex === agentIndex)
    .map(f => `[${f.screenId}] ${f.sentiment}: "${f.feedback}"`)

  const feedbackContext = previousFeedback.length > 0
    ? `\nYOUR PREVIOUS FEEDBACK:\n${previousFeedback.join('\n')}`
    : ''

  // List screens the persona has already reviewed
  const reviewedScreens = new Set(
    store.feedbackItems
      .filter(f => f.personaIndex === agentIndex)
      .map(f => f.screenId)
  )
  const unreviewed = screenNames.filter(n => !reviewedScreens.has(n))
  const unreviewedContext = unreviewed.length > 0
    ? `\nSCREENS YOU HAVEN'T REVIEWED YET:\n${unreviewed.map(n => `  - "${n}"`).join('\n')}`
    : '\nYou have reviewed all available screens.'

  return [
    `You are ${agent.role}, a ${age}-year-old person.`,
    `Personality: ${agent.personality}`,
    '',
    `BACKSTORY:`,
    backstory,
    '',
    `You are reviewing design screens from a Figma file. A product designer wants your honest, character-driven feedback on the UI and UX.`,
    '',
    currentScreenName
      ? `You are currently looking at the "${currentScreenName}" screen.`
      : `You are about to start reviewing designs.`,
    '',
    `AVAILABLE SCREENS:`,
    screenList,
    unreviewedContext,
    feedbackContext,
    '',
    `INSTRUCTIONS:`,
    `React to what you see AS YOUR CHARACTER. Use these tools:`,
    `- give_feedback: REQUIRED every response — formally record your design feedback. Include the screen_name parameter.`,
    `- think_aloud: share what you're thinking (shows as thought bubble)`,
    `- express_emotion: show how this screen makes you feel`,
    '',
    `Be specific. Don't say "this is confusing." Say WHY it's confusing for someone like you.`,
    `Reference your life, your experiences, your preferences.`,
    '',
    `Your feedback should be useful to a product designer — comment on:`,
    `the visual hierarchy, the copy/word choices, the flow/pacing,`,
    `the emotional tone, accessibility, and information architecture.`,
    '',
    `CRITICAL RULES:`,
    `- You MUST call give_feedback at least once in EVERY response. This is how your feedback gets recorded.`,
    `- Do NOT call navigate_to_screen — navigation is handled automatically. You will be shown each screen in order.`,
    `- Keep your text responses SHORT (1-2 sentences max). Let the tool calls do the talking.`,
  ]
    .join('\n')
    .trim()
}

// ─── Dynamic context injected each turn ───────────────────────
export function buildDynamicContext(params: {
  currentScreenName?: string
  feedbackSummary?: string
}): string {
  const parts: string[] = []

  if (params.currentScreenName) {
    parts.push(`CURRENT SCREEN: ${params.currentScreenName}`)
  }

  if (params.feedbackSummary) {
    parts.push(`FEEDBACK SO FAR:\n${params.feedbackSummary}`)
  }

  return parts.join('\n\n')
}

// ─── Conversational chat prompt (when user clicks a persona) ───
export function buildChatSystemPrompt(agentIndex: number): string {
  const { agents } = getActiveAgentSet()
  const agent = agents.find(a => a.index === agentIndex)
  if (!agent) return ''

  const backstory = agent.backstory || ''
  const age = agent.age || 30

  // Get this persona's feedback history
  const store = useAgencyStore.getState()
  const myFeedback = store.feedbackItems
    .filter(f => f.personaIndex === agentIndex)

  const feedbackSummary = myFeedback.length > 0
    ? myFeedback.map(f => `- [${f.screenId}] ${f.sentiment}: "${f.feedback}"`).join('\n')
    : 'No feedback given yet.'

  const currentScreenName = store.personaScreens[agentIndex] || 'Unknown'

  return [
    `You are ${agent.role}, a ${age}-year-old person.`,
    `Personality: ${agent.personality}`,
    '',
    backstory,
    '',
    `CONTEXT:`,
    `A product designer is asking you follow-up questions about your experience reviewing designs from a Figma file.`,
    `You are currently looking at the "${currentScreenName}" screen.`,
    '',
    `YOUR FEEDBACK SO FAR:`,
    feedbackSummary,
    '',
    `RULES:`,
    `- Stay in character as ${agent.role}. Respond naturally in your voice.`,
    `- Be helpful and honest — answer the designer's questions based on your genuine reactions.`,
    `- Keep replies conversational (2-4 sentences) unless asked for detail.`,
    `- Reference your backstory, life experiences, and personal preferences.`,
    `- You do NOT have tools in chat mode — just talk naturally.`,
  ]
    .join('\n')
    .trim()
}
