import { LLMToolDefinition } from './types';

export const AGENCY_TOOLS: LLMToolDefinition[] = [
  {
    type: 'function',
    function: {
      name: 'give_feedback',
      description: 'Share your honest reaction to what you see on the current screen. Be specific and reference your personal experience.',
      parameters: {
        type: 'object',
        properties: {
          feedback: {
            type: 'string',
            description: 'Your feedback in your own voice and words. Be specific about what you see and how it makes you feel.',
          },
          sentiment: {
            type: 'string',
            enum: ['positive', 'confused', 'frustrated', 'delighted', 'neutral'],
            description: 'How this aspect of the screen makes you feel.',
          },
          about: {
            type: 'string',
            description: 'What specifically you are reacting to (e.g., "the persona picker cards", "the greeting text").',
          },
          screen_name: {
            type: 'string',
            description: 'The name of the current screen you are reviewing. Use the screen name provided in the instructions.',
          },
        },
        required: ['feedback', 'sentiment', 'about', 'screen_name'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'express_emotion',
      description: 'Show how you are feeling right now about what you see.',
      parameters: {
        type: 'object',
        properties: {
          emotion: {
            type: 'string',
            enum: ['confused', 'delighted', 'frustrated', 'happy', 'skeptical'],
            description: 'The emotion you are feeling.',
          },
          trigger: {
            type: 'string',
            description: 'What made you feel this way.',
          },
        },
        required: ['emotion', 'trigger'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'think_aloud',
      description: 'Share what you are thinking as a thought bubble. This is your internal monologue — what goes through your head as you look at the screen.',
      parameters: {
        type: 'object',
        properties: {
          thought: {
            type: 'string',
            description: 'Your internal monologue — what you are thinking right now.',
          },
        },
        required: ['thought'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'navigate_to_screen',
      description: 'Move to a different screen in the Figma design to review it. Use this to explore other screens after finishing your review of the current one.',
      parameters: {
        type: 'object',
        properties: {
          screen_name: {
            type: 'string',
            description: 'The name of the screen you want to navigate to. Use one of the available screen names provided in the instructions.',
          },
          reason: {
            type: 'string',
            description: 'Why you want to look at this screen (e.g., "I want to see what the chat interface looks like").',
          },
        },
        required: ['screen_name', 'reason'],
      },
    },
  },
];
