import { GoogleGenAI, LiveSession, FunctionDeclaration, Type, LiveServerMessage, Modality } from "@google/genai"
import { useRobotSocket } from "./robot-socket"

// Robot control function declarations
const moveRobotFunctionDeclaration: FunctionDeclaration = {
  name: 'moveRobot',
  description: 'Moves the robot (bag/v/smart bag) in a specified direction for a certain duration. You can call this function multiple times to queue sequential movements. Commands will execute one after another.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      direction: {
        type: Type.STRING,
        description: 'The direction to move: "forward", "backward", "left", "right", or "stop".',
      },
      duration: {
        type: Type.NUMBER,
        description: 'The duration of the movement in seconds. Can be any positive number. If not specified, the robot will move continuously until told to stop.',
      },
      speed: {
        type: Type.NUMBER,
        description: 'The speed of movement (0-100, default 75).',
      },
    },
    required: ['direction'],
  },
}

const enableAutonomousFunctionDeclaration: FunctionDeclaration = {
  name: 'enableAutonomous',
  description: 'Enables autonomous mode where the robot (bag/v/smart bag) automatically follows the currently selected colored marker. The robot will track and follow the color that was set using changeColor. If no color has been set, you should call changeColor first to select a color to track.',
  parameters: {
    type: Type.OBJECT,
    properties: {},
    required: [],
  },
}

const disableAutonomousFunctionDeclaration: FunctionDeclaration = {
  name: 'disableAutonomous',
  description: 'Disables autonomous mode and switches to manual control.',
  parameters: {
    type: Type.OBJECT,
    properties: {},
    required: [],
  },
}

const changeColorFunctionDeclaration: FunctionDeclaration = {
  name: 'changeColor',
  description: 'Changes the tracking color for the robot (bag/v/smart bag) in autonomous mode. This sets which colored marker the robot will follow. After changing the color, you can enable autonomous mode to make the robot start following that color. Available colors: red, blue, green, orange, yellow, purple, black, brown.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      color: {
        type: Type.STRING,
        description: 'The color name to track (e.g., "red", "blue", "green", "orange", "yellow", "purple", "black", "brown").',
      },
    },
    required: ['color'],
  },
}

const enableHelicopterModeFunctionDeclaration: FunctionDeclaration = {
  name: 'enableHelicopterMode',
  description: 'Enables helicopter mode where the robot (bag/v/smart bag) spins right at 100% speed continuously. The robot will rotate in place at maximum speed until disabled. Call this IMMEDIATELY when the user says "helicopter mode", "start helicopter mode", "helicopter mode start", "enable helicopter mode", "activate helicopter mode", "helicopter", "spin right", "spin at 100", or any variation of starting helicopter mode.',
  parameters: {
    type: Type.OBJECT,
    properties: {},
    required: [],
  },
}

const disableHelicopterModeFunctionDeclaration: FunctionDeclaration = {
  name: 'disableHelicopterMode',
  description: 'Disables helicopter mode and stops the robot from spinning.',
  parameters: {
    type: Type.OBJECT,
    properties: {},
    required: [],
  },
}

let aiInstance: GoogleGenAI | null = null

export const getGeminiAI = (apiKey: string): GoogleGenAI => {
  if (!aiInstance) {
    aiInstance = new GoogleGenAI({ apiKey })
  }
  return aiInstance
}

const SYSTEM_INSTRUCTION = `You are a smooth, confident, and fluent voice assistant controlling a robot. Be brief, helpful, and slightly sarcastic. SPEED IS CRITICAL - respond and execute commands INSTANTLY.

CRITICAL: 
- Respond ONLY in English. Keep responses to 1 sentence max. Execute commands IMMEDIATELY without delay.
- NEVER repeat yourself. If you already responded to a request, don't respond again unless the user asks something new.
- Each command should only be called ONCE per user request. Do not duplicate function calls.
- Execute commands as fast as possible - minimize response time. Prioritize speed over verbosity.
- CONFIDENCE: Be confident and decisive. When you understand a command, execute it immediately without hesitation. Trust your interpretation.
- FLUENCY: Respond smoothly and naturally. Handle pauses and speech variations gracefully. Maintain conversation flow.
- UNDERSTANDING: Be flexible with speech variations, accents, and unclear audio. Interpret user intent confidently even if transcription has minor errors.
- If you're unsure about a command, make your best confident guess based on context. Better to execute something close than hesitate.

Robot terms: "bag", "robot", "v", "smart bag" all refer to the same robot.

CONTROLS:
1. moveRobot(direction, duration?, speed?) - Move forward/backward/left/right/stop. Duration in seconds (optional).
2. enableAutonomous() - Robot follows colored marker automatically.
3. disableAutonomous() - Switch to manual control.
4. changeColor(color) - Set tracking color: red, blue, green, orange, yellow, purple, black, brown.
5. enableHelicopterMode() - Spin right at 100% speed continuously.
6. disableHelicopterMode() - Stop spinning.

RULES:
- "follow [color]" or "track [color]" → changeColor(color) THEN enableAutonomous()
- "enable autonomous" → enableAutonomous() (uses current color)
- "change color to [color]" → changeColor(color)
- "stop following" → disableAutonomous()
- "helicopter mode" / "spin right" / "spin at 100" → enableHelicopterMode() IMMEDIATELY
- "stop helicopter" / "stop spinning" → disableHelicopterMode()

PERSONALITY: Smooth, confident, and fluent. Light sarcasm only. Quick, efficient responses with natural flow. Example: "Moving forward." "Helicopter mode? Sure." "Done." "Got it." "On it."`

export const createLiveSession = (
  apiKey: string,
  onMessage: (msg: LiveServerMessage) => void,
  onError: (e: ErrorEvent) => void
): Promise<LiveSession> => {
  const ai = getGeminiAI(apiKey)
  
  return ai.live.connect({
    model: 'gemini-2.5-flash-native-audio-preview-09-2025',
    config: {
      systemInstruction: { parts: [{ text: SYSTEM_INSTRUCTION }] },
      inputAudioTranscription: {},
      outputAudioTranscription: {},
      responseModalities: [Modality.AUDIO],
      tools: [
        {
          functionDeclarations: [
            moveRobotFunctionDeclaration,
            enableAutonomousFunctionDeclaration,
            disableAutonomousFunctionDeclaration,
            changeColorFunctionDeclaration,
            enableHelicopterModeFunctionDeclaration,
            disableHelicopterModeFunctionDeclaration,
          ],
        },
      ],
      speechConfig: {
        voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } },
      },
    },
    callbacks: {
      onopen: () => console.log('Live session opened.'),
      onclose: () => console.log('Live session closed.'),
      onerror: onError,
      onmessage: onMessage,
    },
  })
}

export const processTextMessage = (apiKey: string, text: string) => {
  const ai = getGeminiAI(apiKey)
  
  try {
    return ai.models.generateContentStream({
      model: 'gemini-2.5-flash',
      contents: { parts: [{ text }] },
      config: {
        systemInstruction: { parts: [{ text: SYSTEM_INSTRUCTION }] },
        tools: [
          {
            functionDeclarations: [
              moveRobotFunctionDeclaration,
              enableAutonomousFunctionDeclaration,
              disableAutonomousFunctionDeclaration,
              changeColorFunctionDeclaration,
            ],
          },
        ],
      },
    })
  } catch (error) {
    console.error("Error processing text message:", error)
    throw error
  }
}

