"use client"

import { useState, useRef, useCallback, useEffect } from 'react'
import { LiveSession, LiveServerMessage } from '@google/genai'
import { createLiveSession, processTextMessage } from '@/lib/gemini-live-service'
import { createPcmBlob, decode, decodeAudioData } from '@/lib/ai-audio-utils'
import { useRobotSocket } from '@/lib/robot-socket'

export enum MessageSender {
  User = 'user',
  Assistant = 'assistant',
  System = 'system',
}

export interface Message {
  id: string
  sender: MessageSender
  text: string
  timestamp: string
}

export enum AssistantStatus {
  Ready = 'ready',
  Listening = 'listening',
  Processing = 'processing',
  Error = 'error',
}

export interface QueuedCommand {
  id: string
  functionName: string
  args: any
  status: 'pending' | 'executing' | 'completed' | 'cancelled' | 'error'
  displayText: string
}

export const useLiveAssistant = () => {
  const {
    sendManualControl,
    changeMode,
    sendAutoCommand,
    changeColor,
    availableColors,
    connected,
  } = useRobotSocket()

  const [messages, setMessages] = useState<Message[]>([
    {
      id: crypto.randomUUID(),
      sender: MessageSender.Assistant,
      text: "Hello! I'm your robot assistant. How can I help?",
      timestamp: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
    },
  ])
  const [status, setStatus] = useState<AssistantStatus>(AssistantStatus.Ready)
  const [useTextInput, setUseTextInput] = useState(false)

  const liveSessionRef = useRef<LiveSession | null>(null)
  const sessionPromiseRef = useRef<Promise<LiveSession> | null>(null)
  const inputAudioContextRef = useRef<AudioContext | null>(null)
  const outputAudioContextRef = useRef<AudioContext | null>(null)
  const scriptProcessorRef = useRef<ScriptProcessorNode | null>(null)
  const mediaStreamRef = useRef<MediaStream | null>(null)

  const nextStartTimeRef = useRef(0)
  const audioSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set())
  const commandQueueRef = useRef<Array<{ functionName: string; args: any; id: string }>>([])
  const queuedCommandsRef = useRef<Map<string, QueuedCommand>>(new Map())
  const [queuedCommands, setQueuedCommands] = useState<QueuedCommand[]>([])
  const isExecutingQueueRef = useRef(false)
  const keepAliveIntervalsRef = useRef<Set<NodeJS.Timeout>>(new Set())
  const helicopterAudioRef = useRef<HTMLAudioElement | null>(null)
  const pendingHelicopterModeRef = useRef(false)
  const pendingCommandsRef = useRef<Array<{ functionName: string; args: any; id: string }>>([])
  const isAISpeakingRef = useRef(false)
  const shouldListenRef = useRef(true)
  const lastProcessedTranscriptionRef = useRef<string>("")
  const commandsExecutedForTurnRef = useRef(false)
  const currentTurnIdRef = useRef<string | null>(null)

  const apiKey = process.env.NEXT_PUBLIC_GEMINI_API_KEY || ""

  const getTimestamp = useCallback(() => new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }), [])

  const addMessage = useCallback((sender: MessageSender, text: string) => {
    if (!text || text.trim().length === 0) return
    setMessages(prev => [
      ...prev,
      {
        id: crypto.randomUUID(),
        sender,
        text,
        timestamp: getTimestamp(),
      },
    ])
  }, [getTimestamp])

  const enableHelicopterModeNow = useCallback(() => {
    console.log('Starting helicopter mode now')
    
    // Disable autonomous mode if active
    changeMode('manual')
    sendAutoCommand('stop_following')
    
    // Clear any existing intervals
    keepAliveIntervalsRef.current.forEach(interval => clearInterval(interval))
    keepAliveIntervalsRef.current.clear()
    if ((globalThis as any).__robotKeepAliveInterval) {
      clearInterval((globalThis as any).__robotKeepAliveInterval)
      ;(globalThis as any).__robotKeepAliveInterval = null
    }
    
    // Start spinning right at 100% speed
    sendManualControl('right', 100)
    
    // Keep sending command every 300ms to prevent watchdog timeout
    const keepAliveInterval = setInterval(() => {
      sendManualControl('right', 100)
    }, 300)
    keepAliveIntervalsRef.current.add(keepAliveInterval)
    
    // Store interval so we can clear it when disabled
    ;(globalThis as any).__helicopterModeInterval = keepAliveInterval
    
    // Play helicopter audio on loop
    try {
      // Stop any existing audio
      if (helicopterAudioRef.current) {
        helicopterAudioRef.current.pause()
        helicopterAudioRef.current.currentTime = 0
      }
      
      // Create and play new audio
      const audio = new Audio('/videoplayback.m4a')
      audio.loop = true
      audio.volume = 0.8
      audio.play().catch(error => {
        console.error('Error playing helicopter audio:', error)
        addMessage(MessageSender.System, "⚠️ Could not play helicopter audio")
      })
      helicopterAudioRef.current = audio
    } catch (error) {
      console.error('Error setting up helicopter audio:', error)
    }
  }, [changeMode, sendAutoCommand, sendManualControl, addMessage])

  const executeRobotCommand = useCallback(async (functionName: string, args: any) => {
    if (!connected) {
      addMessage(MessageSender.System, "❌ Robot is not connected")
      return { result: "error: robot not connected" }
    }

    try {
      switch (functionName) {
        case 'moveRobot': {
          console.log('moveRobot called with args:', args)
          const direction = args.direction
          const duration = args.duration !== undefined ? Number(args.duration) : undefined
          const speed = args.speed !== undefined ? Number(args.speed) : 75
          
          if (direction === 'stop') {
            // Clear all keep-alive intervals
            keepAliveIntervalsRef.current.forEach(interval => clearInterval(interval))
            keepAliveIntervalsRef.current.clear()
            if ((globalThis as any).__robotKeepAliveInterval) {
              clearInterval((globalThis as any).__robotKeepAliveInterval)
              ;(globalThis as any).__robotKeepAliveInterval = null
            }
            if ((globalThis as any).__helicopterModeInterval) {
              clearInterval((globalThis as any).__helicopterModeInterval)
              ;(globalThis as any).__helicopterModeInterval = null
            }
            // Stop helicopter audio
            if (helicopterAudioRef.current) {
              helicopterAudioRef.current.pause()
              helicopterAudioRef.current.currentTime = 0
              helicopterAudioRef.current = null
            }
            // Cancel all pending commands
            queuedCommandsRef.current.forEach((cmd, id) => {
              if (cmd.status === 'pending') {
                cmd.status = 'cancelled'
                queuedCommandsRef.current.set(id, cmd)
              }
            })
            setQueuedCommands(Array.from(queuedCommandsRef.current.values()))
            // Clear command queue
            commandQueueRef.current = []
            sendManualControl('stop')
            return { result: "ok" }
          }
          
          const commandMap: Record<string, 'forward' | 'backward' | 'left' | 'right'> = {
            forward: 'forward',
            backward: 'backward',
            left: 'left',
            right: 'right',
          }
          
          const command = commandMap[direction?.toLowerCase()]
          if (command) {
            // If duration is provided, use it. Otherwise, move continuously until stopped
            if (duration !== undefined && duration > 0) {
              console.log(`Moving ${direction} for ${duration} seconds at speed ${speed}`)
              
              // Send command repeatedly to keep watchdog alive (watchdog timeout is 0.5s)
              const startTime = Date.now()
              const endTime = startTime + (duration * 1000)
              
              // Send initial command
              sendManualControl(command, speed)
              
              // Keep sending command every 300ms to prevent watchdog timeout
              const keepAliveInterval = setInterval(() => {
                if (Date.now() < endTime) {
                  sendManualControl(command, speed)
                } else {
                  clearInterval(keepAliveInterval)
                  keepAliveIntervalsRef.current.delete(keepAliveInterval)
                  sendManualControl('stop')
                }
              }, 300)
              keepAliveIntervalsRef.current.add(keepAliveInterval)
              
              // Wait for duration, then stop
              await new Promise(resolve => setTimeout(resolve, duration * 1000))
              clearInterval(keepAliveInterval)
              keepAliveIntervalsRef.current.delete(keepAliveInterval)
              sendManualControl('stop')
              
              return { result: `ok: moved ${direction} for ${duration}s` }
            } else {
              // No duration specified - move continuously (user must say stop)
              console.log(`Moving ${direction} continuously at speed ${speed} (until stop command)`)
              
              // Send command repeatedly to keep watchdog alive
              const keepAliveInterval = setInterval(() => {
                sendManualControl(command, speed)
              }, 300)
              keepAliveIntervalsRef.current.add(keepAliveInterval)
              
              // Store interval so we can clear it when stop is called
              ;(globalThis as any).__robotKeepAliveInterval = keepAliveInterval
              
              return { result: `ok: moving ${direction} continuously. Say "stop" to stop.` }
            }
          }
          return { result: "error: invalid direction" }
        }

        case 'enableAutonomous': {
          // Disable helicopter mode if active
          if ((globalThis as any).__helicopterModeInterval) {
            clearInterval((globalThis as any).__helicopterModeInterval)
            keepAliveIntervalsRef.current.delete((globalThis as any).__helicopterModeInterval)
            ;(globalThis as any).__helicopterModeInterval = null
            sendManualControl('stop')
          }
          // Stop helicopter audio
          if (helicopterAudioRef.current) {
            helicopterAudioRef.current.pause()
            helicopterAudioRef.current.currentTime = 0
            helicopterAudioRef.current = null
          }
          
          changeMode('auto')
          sendAutoCommand('start_following')
          return { result: "ok: autonomous mode enabled" }
        }

        case 'disableAutonomous': {
          changeMode('manual')
          sendAutoCommand('stop_following')
          return { result: "ok: autonomous mode disabled" }
        }

        case 'changeColor': {
          const { color } = args
          const colorKey = availableColors.find(
            c => c.key === color.toLowerCase() || c.name.toLowerCase() === color.toLowerCase()
          )?.key
          
          if (colorKey) {
            changeColor(colorKey)
            return { result: `ok: changed color to ${color}` }
          }
          return { result: `error: invalid color. Available: ${availableColors.map(c => c.name).join(', ')}` }
        }

        case 'enableHelicopterMode': {
          console.log('Enabling helicopter mode - waiting for AI to finish speaking')
          
          // Check if AI is currently speaking
          if (audioSourcesRef.current.size > 0) {
            // Wait for AI to finish speaking
            pendingHelicopterModeRef.current = true
            return { result: "ok: helicopter mode queued - will start after AI finishes speaking" }
          }
          
          // AI is not speaking, start helicopter mode immediately
          enableHelicopterModeNow()
          return { result: "ok: helicopter mode enabled" }
        }

        case 'disableHelicopterMode': {
          console.log('Disabling helicopter mode')
          
          // Clear helicopter mode interval
          if ((globalThis as any).__helicopterModeInterval) {
            clearInterval((globalThis as any).__helicopterModeInterval)
            keepAliveIntervalsRef.current.delete((globalThis as any).__helicopterModeInterval)
            ;(globalThis as any).__helicopterModeInterval = null
          }
          
          // Stop the robot
          sendManualControl('stop')
          
          // Stop helicopter audio
          if (helicopterAudioRef.current) {
            helicopterAudioRef.current.pause()
            helicopterAudioRef.current.currentTime = 0
            helicopterAudioRef.current = null
          }
          
          return { result: "ok: helicopter mode disabled" }
        }

        default:
          return { result: `error: unknown function ${functionName}` }
      }
    } catch (error) {
      console.error('Error executing robot command:', error)
      return { result: `error: ${error instanceof Error ? error.message : 'unknown error'}` }
    }
  }, [connected, sendManualControl, changeMode, sendAutoCommand, changeColor, availableColors, addMessage])

  const executeCommandQueue = useCallback(async () => {
    if (isExecutingQueueRef.current || commandQueueRef.current.length === 0) {
      return
    }

    isExecutingQueueRef.current = true
    const queueLength = commandQueueRef.current.length
    const activeCommands = commandQueueRef.current.filter(
      cmd => queuedCommandsRef.current.get(cmd.id)?.status !== 'cancelled'
    ).length
    
    // Skip status message for speed - commands execute immediately

    while (commandQueueRef.current.length > 0) {
      // Check if queue was cancelled
      if (!isExecutingQueueRef.current) {
        break
      }
      
      const command = commandQueueRef.current.shift()
      if (command) {
        const queuedCmd = queuedCommandsRef.current.get(command.id)
        
        // Skip cancelled commands
        if (queuedCmd && queuedCmd.status === 'cancelled') {
          continue
        }
        
        // Update status to executing
        if (queuedCmd) {
          queuedCmd.status = 'executing'
          queuedCommandsRef.current.set(command.id, queuedCmd)
          setQueuedCommands(Array.from(queuedCommandsRef.current.values()))
        }
        
        try {
          await executeRobotCommand(command.functionName, command.args)
          
          // Check if command was cancelled during execution
          const updatedCmd = queuedCommandsRef.current.get(command.id)
          if (updatedCmd && updatedCmd.status === 'cancelled') {
            continue // Skip if cancelled
          }
          
          // Update status to completed
          if (queuedCmd) {
            queuedCmd.status = 'completed'
            queuedCommandsRef.current.set(command.id, queuedCmd)
            setQueuedCommands(Array.from(queuedCommandsRef.current.values()))
            
            // Remove completed command after a short delay
            setTimeout(() => {
              queuedCommandsRef.current.delete(command.id)
              setQueuedCommands(Array.from(queuedCommandsRef.current.values()))
            }, 500) // Reduced from 2000ms to 500ms
          }
        } catch (error) {
          console.error('Command execution error:', error)
          // Update status to error
          if (queuedCmd) {
            queuedCmd.status = 'error'
            queuedCommandsRef.current.set(command.id, queuedCmd)
            setQueuedCommands(Array.from(queuedCommandsRef.current.values()))
            addMessage(MessageSender.System, `Error executing: ${queuedCmd.displayText}`)
          }
        }
        
        // Minimal delay between commands for faster execution
        await new Promise(resolve => setTimeout(resolve, 50)) // Reduced from 200ms to 50ms
      }
    }

    isExecutingQueueRef.current = false
    
    // Skip completion message for speed - commands execute silently and quickly
  }, [executeRobotCommand, addMessage])

  const formatCommandDisplay = useCallback((functionName: string, args: any): string => {
    if (functionName === 'moveRobot') {
      const { direction, duration, speed } = args
      if (direction === 'stop') {
        return 'Stop robot'
      }
      const durationText = duration ? ` for ${duration}s` : ' continuously'
      const speedText = speed && speed !== 75 ? ` @ ${speed}%` : ''
      return `Move ${direction}${durationText}${speedText}`
    } else if (functionName === 'enableAutonomous') {
      return 'Enable autonomous mode'
    } else if (functionName === 'disableAutonomous') {
      return 'Disable autonomous mode'
    } else if (functionName === 'changeColor') {
      return `Change color to ${args.color}`
    } else if (functionName === 'enableHelicopterMode') {
      return 'Enable helicopter mode (spin right @ 100%)'
    } else if (functionName === 'disableHelicopterMode') {
      return 'Disable helicopter mode'
    }
    return `${functionName}(${JSON.stringify(args)})`
  }, [])

  const queueCommand = useCallback((functionName: string, args: any) => {
    const id = crypto.randomUUID()
    const displayText = formatCommandDisplay(functionName, args)
    
    const queuedCommand: QueuedCommand = {
      id,
      functionName,
      args,
      status: 'pending',
      displayText,
    }
    
    commandQueueRef.current.push({ functionName, args, id })
    queuedCommandsRef.current.set(id, queuedCommand)
    setQueuedCommands(Array.from(queuedCommandsRef.current.values()))
    
    if (!isExecutingQueueRef.current) {
      executeCommandQueue()
    }
  }, [executeCommandQueue, formatCommandDisplay])

  const cancelQueuedCommand = useCallback((id: string) => {
    const command = queuedCommandsRef.current.get(id)
    if (command) {
      if (command.status === 'pending') {
        command.status = 'cancelled'
        queuedCommandsRef.current.set(id, command)
        setQueuedCommands(Array.from(queuedCommandsRef.current.values()))
        
        // Remove from execution queue
        commandQueueRef.current = commandQueueRef.current.filter(cmd => cmd.id !== id)
        addMessage(MessageSender.System, `Cancelled: ${command.displayText}`)
      } else if (command.status === 'executing') {
        // For executing commands, we can't fully cancel but we can stop the robot
        addMessage(MessageSender.System, `Stopping current command: ${command.displayText}`)
        sendManualControl('stop')
        // Mark as cancelled and remove from queue
        command.status = 'cancelled'
        queuedCommandsRef.current.set(id, command)
        setQueuedCommands(Array.from(queuedCommandsRef.current.values()))
        commandQueueRef.current = commandQueueRef.current.filter(cmd => cmd.id !== id)
      }
    }
  }, [addMessage, sendManualControl])

  const cancelAllQueuedCommands = useCallback(() => {
    const cancelledCount = Array.from(queuedCommandsRef.current.values()).filter(
      cmd => cmd.status === 'pending' || cmd.status === 'executing'
    ).length
    
    // Cancel all pending and executing commands
    queuedCommandsRef.current.forEach((cmd, id) => {
      if (cmd.status === 'pending' || cmd.status === 'executing') {
        cmd.status = 'cancelled'
        queuedCommandsRef.current.set(id, cmd)
      }
    })
    
    // Clear execution queue
    commandQueueRef.current = []
    isExecutingQueueRef.current = false
    setQueuedCommands(Array.from(queuedCommandsRef.current.values()))
    
    // Stop any ongoing movements and helicopter mode
    keepAliveIntervalsRef.current.forEach(interval => clearInterval(interval))
    keepAliveIntervalsRef.current.clear()
    if ((globalThis as any).__robotKeepAliveInterval) {
      clearInterval((globalThis as any).__robotKeepAliveInterval)
      ;(globalThis as any).__robotKeepAliveInterval = null
    }
    if ((globalThis as any).__helicopterModeInterval) {
      clearInterval((globalThis as any).__helicopterModeInterval)
      ;(globalThis as any).__helicopterModeInterval = null
    }
    // Stop helicopter audio
    if (helicopterAudioRef.current) {
      helicopterAudioRef.current.pause()
      helicopterAudioRef.current.currentTime = 0
      helicopterAudioRef.current = null
    }
    sendManualControl('stop')
    
    if (cancelledCount > 0) {
      addMessage(MessageSender.System, `Cancelled ${cancelledCount} command(s)`)
    }
  }, [sendManualControl, addMessage])

  const stopListening = useCallback(() => {
    // Clear audio buffer flush interval
    if ((globalThis as any).__audioBufferFlushInterval) {
      clearInterval((globalThis as any).__audioBufferFlushInterval)
      ;(globalThis as any).__audioBufferFlushInterval = null
    }
    
    // Stop microphone tracks
    mediaStreamRef.current?.getTracks().forEach((track) => {
      track.stop()
      track.enabled = false
    })
    
    // Disconnect audio processor
    try {
      scriptProcessorRef.current?.disconnect()
    } catch (e) {
      // Already disconnected
    }
    
    // Close audio contexts gracefully
    if (inputAudioContextRef.current && inputAudioContextRef.current.state !== 'closed') {
      inputAudioContextRef.current.close().catch(console.error)
    }
    if (outputAudioContextRef.current && outputAudioContextRef.current.state !== 'closed') {
      outputAudioContextRef.current.close().catch(console.error)
    }

    // Stop all audio playback
    audioSourcesRef.current.forEach(source => {
      try {
        source.stop()
      } catch (e) {
        // Source may already be stopped
      }
    })
    audioSourcesRef.current.clear()
    
    // Close session
    sessionPromiseRef.current?.then(session => {
      try {
        session.close()
      } catch (e) {
        console.error('Error closing session:', e)
      }
    }).catch(console.error)

    // Clear refs
    liveSessionRef.current = null
    sessionPromiseRef.current = null
    mediaStreamRef.current = null
    scriptProcessorRef.current = null
    inputAudioContextRef.current = null
    outputAudioContextRef.current = null
    nextStartTimeRef.current = 0
    
    setStatus(currentStatus => {
      if (currentStatus === AssistantStatus.Listening || currentStatus === AssistantStatus.Processing) {
        return AssistantStatus.Ready
      }
      return currentStatus
    })
    
    addMessage(MessageSender.System, "🎤 Microphone stopped")
  }, [addMessage])

  const handleLiveError = useCallback((error: ErrorEvent) => {
    console.error('Live session error:', error)
    
    let userMessage = `An API or network error occurred: ${error.message || 'Please check your connection and try again.'}`
    
    if (error.message?.includes('The service is currently unavailable')) {
      userMessage = 'The voice assistant service is temporarily unavailable. Please wait a moment and try again.'
    }

    addMessage(MessageSender.System, userMessage)
    setStatus(AssistantStatus.Error)
  }, [addMessage])

  const handleLiveMessage = useCallback(async (message: LiveServerMessage) => {
    if (message.serverContent) {
      // Handle input transcription (user speech) - improved handling
      if (message.serverContent.inputTranscription) {
        const text = message.serverContent.inputTranscription.text.trim()
        if (text && text.length > 0) {
          // Update status to show we're receiving input
          setStatus(currentStatus => {
            if (currentStatus === AssistantStatus.Ready) {
              return AssistantStatus.Listening
            }
            return currentStatus
          })
          
          setMessages(prev => {
            const lastMessage = prev[prev.length - 1]
            // If last message was from user and was recent (within 2 seconds), append to it
            if (lastMessage?.sender === MessageSender.User && lastMessage.text) {
              const updatedMessage = { ...lastMessage, text: lastMessage.text + ' ' + text, timestamp: getTimestamp() }
              return [...prev.slice(0, -1), updatedMessage]
            }
            // Create new user message
            return [...prev, { id: crypto.randomUUID(), sender: MessageSender.User, text, timestamp: getTimestamp() }]
          })
        }
      }
      
      // Handle output transcription (assistant speech)
      if (message.serverContent.outputTranscription) {
        const text = message.serverContent.outputTranscription.text.trim()
        if (text && text !== lastProcessedTranscriptionRef.current) {
          // Prevent duplicate transcriptions
          lastProcessedTranscriptionRef.current = text
          
          // AI is speaking - stop listening
          if (!isAISpeakingRef.current) {
            isAISpeakingRef.current = true
            shouldListenRef.current = false
            setStatus(AssistantStatus.Processing)
            
            // Temporarily disable microphone input
            mediaStreamRef.current?.getAudioTracks().forEach(track => {
              track.enabled = false
            })
          }
          
          setMessages(prev => {
            const lastMessage = prev[prev.length - 1]
            // Only append if the text is new and not already contained in the message
            if (lastMessage?.sender === MessageSender.Assistant && lastMessage.text && !lastMessage.text.includes(text)) {
              // Append to existing assistant message
              const updatedMessage = { ...lastMessage, text: lastMessage.text + ' ' + text, timestamp: getTimestamp() }
              return [...prev.slice(0, -1), updatedMessage]
            } else if (!lastMessage?.text?.includes(text)) {
              // Create new assistant message only if text is not already present
              return [...prev, { id: crypto.randomUUID(), sender: MessageSender.Assistant, text, timestamp: getTimestamp() }]
            }
            // Text already exists, don't add duplicate
            return prev
          })
        }
      }
      
      // Handle turn completion
      if (message.serverContent.turnComplete) {
        // Reset transcription tracking for new turn
        lastProcessedTranscriptionRef.current = ""
        
        // If no audio is playing, we can resume listening immediately
        if (audioSourcesRef.current.size === 0) {
          isAISpeakingRef.current = false
          shouldListenRef.current = true
          
          // Smoothly re-enable microphone input for fluent listening
          mediaStreamRef.current?.getAudioTracks().forEach(track => {
            track.enabled = true
          })
          
          // Smooth transition to listening state
          setStatus(AssistantStatus.Listening)
          
          // Execute pending commands if any (only once per turn) - execute immediately for speed
          if (pendingCommandsRef.current.length > 0 && !commandsExecutedForTurnRef.current) {
            commandsExecutedForTurnRef.current = true
            // Execute immediately without delay
            const commandsToExecute = [...pendingCommandsRef.current]
            pendingCommandsRef.current = []
            commandsToExecute.forEach(cmd => {
              queueCommand(cmd.functionName, cmd.args)
            })
            // Reset flag quickly to allow next turn
            setTimeout(() => {
              commandsExecutedForTurnRef.current = false
              currentTurnIdRef.current = null
            }, 300) // Reduced from 1000ms to 300ms
          }
          
          // Legacy helicopter mode handling - execute immediately
          if (pendingHelicopterModeRef.current && !commandsExecutedForTurnRef.current) {
            pendingHelicopterModeRef.current = false
            enableHelicopterModeNow() // Execute immediately, no delay
          }
        }
        // If audio is still playing, the audio 'ended' event will handle resuming listening
      }
      
      // Handle interruptions - cancel any pending commands
      if (message.serverContent.interrupted) {
        const pendingCount = Array.from(queuedCommandsRef.current.values()).filter(
          cmd => cmd.status === 'pending'
        ).length
        
        if (pendingCount > 0) {
          queuedCommandsRef.current.forEach((cmd, id) => {
            if (cmd.status === 'pending') {
              cmd.status = 'cancelled'
              queuedCommandsRef.current.set(id, cmd)
            }
          })
          commandQueueRef.current = []
          setQueuedCommands(Array.from(queuedCommandsRef.current.values()))
        }
        
        // Stop listening immediately on interruption
        shouldListenRef.current = false
        isAISpeakingRef.current = false
        
        // Disable microphone
        mediaStreamRef.current?.getAudioTracks().forEach(track => {
          track.enabled = false
        })
        
        // Set status to Ready (user must manually resume)
        setStatus(AssistantStatus.Ready)
      }
    }

    const base64Audio = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data
    if (base64Audio) {
      // AI is speaking - stop listening
      if (!isAISpeakingRef.current) {
        isAISpeakingRef.current = true
        shouldListenRef.current = false
        setStatus(AssistantStatus.Processing)
        
        // Temporarily disable microphone input
        mediaStreamRef.current?.getAudioTracks().forEach(track => {
          track.enabled = false
        })
      }
      
      if (!outputAudioContextRef.current || outputAudioContextRef.current.state === 'closed') {
        outputAudioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 })
      }
      const outputAudioContext = outputAudioContextRef.current
      
      nextStartTimeRef.current = Math.max(
        nextStartTimeRef.current,
        outputAudioContext.currentTime,
      )
      
      const audioBuffer = await decodeAudioData(decode(base64Audio), outputAudioContext, 24000, 1)
      
      const source = outputAudioContext.createBufferSource()
      source.buffer = audioBuffer
      source.connect(outputAudioContext.destination)

      source.addEventListener('ended', () => {
        audioSourcesRef.current.delete(source)
        
        // If all audio is done, resume listening
        if (audioSourcesRef.current.size === 0) {
          isAISpeakingRef.current = false
          shouldListenRef.current = true
          
          // Smoothly re-enable microphone input for fluent, continuous listening
          mediaStreamRef.current?.getAudioTracks().forEach(track => {
            track.enabled = true
          })
          
          // Smooth, immediate transition to listening for fluent conversation flow
          setStatus(AssistantStatus.Listening)
          
          // Execute pending commands if any (only if not already executed for this turn) - execute immediately
          if (pendingCommandsRef.current.length > 0 && !commandsExecutedForTurnRef.current) {
            commandsExecutedForTurnRef.current = true
            // Execute immediately without delay
            const commandsToExecute = [...pendingCommandsRef.current]
            pendingCommandsRef.current = []
            commandsToExecute.forEach(cmd => {
              queueCommand(cmd.functionName, cmd.args)
            })
            // Reset flag quickly to allow next turn
            setTimeout(() => {
              commandsExecutedForTurnRef.current = false
            }, 300) // Reduced from 1000ms to 300ms
          }
          
          // Legacy helicopter mode handling - execute immediately
          if (pendingHelicopterModeRef.current && !commandsExecutedForTurnRef.current) {
            pendingHelicopterModeRef.current = false
            enableHelicopterModeNow() // Execute immediately, no delay
          }
        }
      })
      
      source.start(nextStartTimeRef.current)
      nextStartTimeRef.current += audioBuffer.duration
      audioSourcesRef.current.add(source)
    }

    // Handle audio interruption (already handled above in serverContent.interrupted)
    // This is for backward compatibility
    if (message.serverContent?.interrupted) {
      // Stop all audio playback immediately
      audioSourcesRef.current.forEach(source => {
        try {
          source.stop()
        } catch (e) {
          // Source may already be stopped
        }
      })
      audioSourcesRef.current.clear()
      nextStartTimeRef.current = 0
      
      // Cancel pending commands and helicopter mode if interrupted
      pendingCommandsRef.current = []
      if (pendingHelicopterModeRef.current) {
        pendingHelicopterModeRef.current = false
      }
      
      // Reset turn tracking on interruption
      commandsExecutedForTurnRef.current = false
      currentTurnIdRef.current = null
      lastProcessedTranscriptionRef.current = ""
      
      // STOP listening after interruption - do NOT resume automatically
      isAISpeakingRef.current = false
      shouldListenRef.current = false  // Explicitly disable listening
      
      // Keep microphone disabled - user must manually start listening again
      mediaStreamRef.current?.getAudioTracks().forEach(track => {
        track.enabled = false
      })
      
      // Set status to Ready (not Listening) - user must manually start listening
      setStatus(AssistantStatus.Ready)
      
      addMessage(MessageSender.System, "⚠️ Interrupted. Listening stopped. Click the microphone to resume.")
    }

    if (message.toolCall) {
      // Stop listening when AI starts processing commands
      isAISpeakingRef.current = true
      shouldListenRef.current = false
      setStatus(AssistantStatus.Processing)
      
      // Temporarily disable microphone input
      mediaStreamRef.current?.getAudioTracks().forEach(track => {
        track.enabled = false
      })
      
      // Store function calls as pending - they'll execute after AI finishes responding
      const functionCalls = message.toolCall.functionCalls
      console.log(`Received ${functionCalls.length} command(s) - waiting for response to complete`)
      
      // Add to pending commands instead of executing immediately (check for duplicates)
      for (const fc of functionCalls) {
        // Check for duplicates before adding
        const isDuplicate = pendingCommandsRef.current.some(
          cmd => cmd.functionName === fc.name && JSON.stringify(cmd.args) === JSON.stringify(fc.args)
        )
        if (!isDuplicate) {
          pendingCommandsRef.current.push({ functionName: fc.name, args: fc.args, id: crypto.randomUUID() })
        }
      }
      
      // Send immediate acknowledgment (commands will execute after response completes)
      sessionPromiseRef.current?.then((session) => {
        for (const fc of functionCalls) {
          session.sendToolResponse({
            functionResponses: {
              id: fc.id,
              name: fc.name,
              response: { result: "ok: queued - will execute after response completes" },
            }
          })
        }
      }).catch(console.error)
    }
  }, [addMessage, getTimestamp, queueCommand, executeCommandQueue])

  const startListening = useCallback(async () => {
    if (!apiKey) {
      addMessage(MessageSender.System, "❌ Gemini API key not configured. Please set NEXT_PUBLIC_GEMINI_API_KEY in .env.local")
      return
    }

    if (status === AssistantStatus.Listening) return
    
    // Stop any ongoing audio output
    audioSourcesRef.current.forEach(source => {
      try {
        source.stop()
      } catch (e) {
        // Source may already be stopped
      }
    })
    audioSourcesRef.current.clear()
    
    // Enable listening when manually started
    shouldListenRef.current = true
    isAISpeakingRef.current = false
    
    setStatus(AssistantStatus.Listening)
    nextStartTimeRef.current = 0

    try {
      if (!sessionPromiseRef.current) {
        console.log("Session not pre-initialized. Initializing now.")
        sessionPromiseRef.current = createLiveSession(apiKey, handleLiveMessage, handleLiveError)
      }
      
      liveSessionRef.current = await sessionPromiseRef.current
      
      // Request microphone access with enhanced noise filtering
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          sampleRate: 16000,
          channelCount: 1,
          // Enhanced Google-specific audio processing
          googEchoCancellation: true,
          googNoiseSuppression: true,
          googAutoGainControl: true,
          googHighpassFilter: true,
          googTypingNoiseDetection: true,
          googNoiseReduction: true,
          googAudioMirroring: false,
          googDAEchoCancellation: true,
          googDucking: false
        } 
      })
      mediaStreamRef.current = stream

      // Create audio context with optimized settings
      const context = new (window.AudioContext || (window as any).webkitAudioContext)({ 
        sampleRate: 16000,
        latencyHint: 'interactive'
      })
      
      if (context.state === 'suspended') {
        await context.resume()
      }
      
      inputAudioContextRef.current = context
      const source = context.createMediaStreamSource(stream)
      
      // Create gain node for volume normalization with adaptive gain - boost for better understanding
      const gainNode = context.createGain()
      gainNode.gain.value = 1.5 // Increased gain to boost quieter speech for better understanding
      
      // Less aggressive highpass filter - preserve more voice frequencies
      const highpassFilter = context.createBiquadFilter()
      highpassFilter.type = 'highpass'
      highpassFilter.frequency.value = 60 // Lowered to preserve more voice frequencies (was 100Hz)
      highpassFilter.Q.value = 0.7 // Lower Q for gentler filtering
      
      // Less aggressive lowpass filter - preserve more voice frequencies
      const lowpassFilter = context.createBiquadFilter()
      lowpassFilter.type = 'lowpass'
      lowpassFilter.frequency.value = 10000 // Increased to preserve more voice harmonics (was 8000Hz)
      lowpassFilter.Q.value = 0.7 // Lower Q for gentler filtering
      
      // Add notch filter for common noise frequencies (50/60Hz electrical hum)
      const notchFilter = context.createBiquadFilter()
      notchFilter.type = 'notch'
      notchFilter.frequency.value = 60 // Filter 60Hz electrical noise
      notchFilter.Q.value = 10.0
      
      // Use ScriptProcessorNode with smaller buffer size for lower latency
      const processor = context.createScriptProcessor(1024, 1, 1) // Smaller buffer (1024) for faster processing and lower latency
      scriptProcessorRef.current = processor
      
      let lastSendTime = 0
      const minSendInterval = 3 // Reduced to 3ms for smoother, more continuous audio streaming
      let audioBuffer: Float32Array[] = []
      const bufferSize = 3 // Increased to 3 for smoother, more fluent audio capture
      let silenceCounter = 0
      const silenceThreshold = 0.0012 // Optimized threshold for smooth, continuous listening
      const minSamplesForVoice = 2 // Slight increase for smoother transitions
      const maxSilenceBeforeFlush = 5 // Allow brief pauses without cutting off speech
      
      // Adaptive noise floor tracking - smooth and continuous
      let noiseFloor = 0.0004 // Lower initial noise floor for smoother capture
      let noiseFloorAlpha = 0.88 // Balanced adaptation for smooth transitions
      let voiceActivityHistory: number[] = []
      const historySize = 3 // Balanced for smooth, confident detection
      
      // Enhanced voice activity detection with spectral analysis
      const detectVoiceActivity = (audioData: Float32Array): boolean => {
        // Calculate RMS (Root Mean Square) for better voice detection
        let sumSquares = 0
        let maxAmplitude = 0
        let zeroCrossings = 0
        let prevSign = audioData[0] >= 0
        
        for (let i = 0; i < audioData.length; i++) {
          const sample = audioData[i]
          const abs = Math.abs(sample)
          sumSquares += sample * sample
          if (abs > maxAmplitude) {
            maxAmplitude = abs
          }
          
          // Count zero crossings (voice has more zero crossings than noise)
          const currentSign = sample >= 0
          if (currentSign !== prevSign) {
            zeroCrossings++
          }
          prevSign = currentSign
        }
        
        const rms = Math.sqrt(sumSquares / audioData.length)
        const zeroCrossingRate = zeroCrossings / audioData.length
        
        // Update adaptive noise floor (only when no voice detected)
        if (rms < silenceThreshold * 1.5) {
          noiseFloor = noiseFloor * noiseFloorAlpha + rms * (1 - noiseFloorAlpha)
        }
        
        // Smooth, confident voice detection - continuous and fluent
        const dynamicThreshold = Math.max(silenceThreshold * 0.65, noiseFloor * 1.4) // Smooth threshold
        const hasVoice = rms > dynamicThreshold || maxAmplitude > dynamicThreshold * 1.4
        
        // Voice characteristics with smooth range for fluent detection
        const hasVoiceCharacteristics = zeroCrossingRate > 0.002 && zeroCrossingRate < 0.22
        
        // Update voice activity history for smooth transitions
        voiceActivityHistory.push(hasVoice ? 1 : 0)
        if (voiceActivityHistory.length > historySize) {
          voiceActivityHistory.shift()
        }
        
        // Smooth, confident detection - accept voice with slight history for fluency
        const recentVoiceCount = voiceActivityHistory.reduce((a, b) => a + b, 0)
        const consistentVoice = recentVoiceCount >= 1 // Smooth confidence threshold
        
        // Smooth, fluent detection: accept voice with confidence for continuous listening
        return hasVoice || (hasVoiceCharacteristics && recentVoiceCount >= 1) || rms > noiseFloor * 1.15
      }
      
      // Less aggressive noise reduction - preserve more speech
      const reduceNoise = (audioData: Float32Array): Float32Array => {
        const filtered = new Float32Array(audioData.length)
        const alpha = 0.05 // Reduced noise reduction to preserve more speech
        
        for (let i = 0; i < audioData.length; i++) {
          const sample = audioData[i]
          const abs = Math.abs(sample)
          
          // Less aggressive spectral subtraction - preserve more of the signal
          if (abs > noiseFloor * 0.8) {
            // Preserve signal above noise floor with less attenuation
            filtered[i] = sample * (1 - alpha * (noiseFloor / Math.max(abs, noiseFloor)))
          } else {
            // Less aggressive attenuation to preserve quiet speech
            filtered[i] = sample * 0.3 // Increased from 0.1 to preserve more
          }
        }
        
        return filtered
      }
      
      processor.onaudioprocess = (audioProcessingEvent) => {
        // Don't process audio if AI is speaking or we shouldn't listen
        if (!shouldListenRef.current || isAISpeakingRef.current) {
          return
        }
        
        const now = Date.now()
        if (now - lastSendTime < minSendInterval) {
          return // Throttle audio sending
        }
        
        const inputData = audioProcessingEvent.inputBuffer.getChannelData(0)
        
        // Apply noise reduction first
        const noiseReduced = reduceNoise(inputData)
        
        // Enhanced voice activity detection
        const hasVoice = detectVoiceActivity(noiseReduced)
        
        if (hasVoice) {
          silenceCounter = 0
          
          // Advanced audio normalization with dynamic range compression
          const normalizedAudio = new Float32Array(noiseReduced.length)
          let maxVal = 0
          
          // Calculate statistics
          for (let i = 0; i < noiseReduced.length; i++) {
            const abs = Math.abs(noiseReduced[i])
            if (abs > maxVal) maxVal = abs
          }
          
          // Smooth, consistent audio normalization for fluent, confident listening
          let normalizeFactor = 1.0
          if (maxVal > 0) {
            if (maxVal < 0.4) {
              // Smooth boost for quiet speech - consistent and confident
              normalizeFactor = Math.min(0.95 / maxVal, 2.4) // Smooth boost for fluency
            } else if (maxVal > 0.85) {
              // Smooth compression for loud signals - prevent clipping while maintaining quality
              normalizeFactor = 0.87 / maxVal
            } else {
              // Normal range - smooth, consistent boost for clear, fluent speech
              normalizeFactor = 1.25 // Optimized for smooth, confident audio
            }
          }
          
          // Apply smooth normalization with gentle soft limiting for fluent audio
          for (let i = 0; i < noiseReduced.length; i++) {
            let sample = noiseReduced[i] * normalizeFactor
            // Smooth, gentle soft limiter - prevents clipping while maintaining natural sound
            if (sample > 0.95) {
              sample = 0.95 + (sample - 0.95) * 0.15 // Slightly more gentle for smoother sound
            } else if (sample < -0.95) {
              sample = -0.95 + (sample + 0.95) * 0.15 // Smooth limiting for natural flow
            }
            normalizedAudio[i] = sample
          }
          
          // Buffer normalized audio
          audioBuffer.push(normalizedAudio)
          
          // Smooth, continuous audio streaming - send when buffer is ready for fluent listening
          if (audioBuffer.length >= bufferSize) {
            // Combine buffered audio
            const totalLength = audioBuffer.reduce((sum, arr) => sum + arr.length, 0)
            const combinedAudio = new Float32Array(totalLength)
            let offset = 0
            audioBuffer.forEach(arr => {
              combinedAudio.set(arr, offset)
              offset += arr.length
            })
            
            const pcmBlob = createPcmBlob(combinedAudio)
            sessionPromiseRef.current?.then((session) => {
              try {
                session.sendRealtimeInput({ media: pcmBlob })
                lastSendTime = now
              } catch (error) {
                console.error('Error sending audio:', error)
              }
            }).catch(error => {
              console.error('Session error:', error)
            })
            
            audioBuffer = []
          }
        } else {
          silenceCounter++
          
          // Smooth handling: allow brief pauses without cutting off speech
          // Flush only after longer silence for fluent, continuous conversation
          if (audioBuffer.length > 0 && silenceCounter >= maxSilenceBeforeFlush) {
            const totalLength = audioBuffer.reduce((sum, arr) => sum + arr.length, 0)
            const combinedAudio = new Float32Array(totalLength)
            let offset = 0
            audioBuffer.forEach(arr => {
              combinedAudio.set(arr, offset)
              offset += arr.length
            })
            
            const pcmBlob = createPcmBlob(combinedAudio)
            sessionPromiseRef.current?.then((session) => {
              try {
                session.sendRealtimeInput({ media: pcmBlob })
                lastSendTime = Date.now()
              } catch (error) {
                console.error('Error sending audio:', error)
              }
            }).catch(error => {
              console.error('Session error:', error)
            })
            
            audioBuffer = []
            silenceCounter = 0
          }
        }
      }
      
      // Smooth, continuous buffer flushing for fluent audio streaming
      const bufferFlushInterval = setInterval(() => {
        if (audioBuffer.length > 0) {
          const totalLength = audioBuffer.reduce((sum, arr) => sum + arr.length, 0)
          const combinedAudio = new Float32Array(totalLength)
          let offset = 0
          audioBuffer.forEach(arr => {
            combinedAudio.set(arr, offset)
            offset += arr.length
          })
          
          const pcmBlob = createPcmBlob(combinedAudio)
          sessionPromiseRef.current?.then((session) => {
            try {
              session.sendRealtimeInput({ media: pcmBlob })
              lastSendTime = Date.now()
            } catch (error) {
              console.error('Error sending audio:', error)
            }
          }).catch(error => {
            console.error('Session error:', error)
          })
          
          audioBuffer = []
        }
      }, 25) // Optimized to 25ms for smooth, fluent, continuous audio streaming
      
      // Store flush interval for cleanup
      ;(globalThis as any).__audioBufferFlushInterval = bufferFlushInterval
      
      // Connect audio nodes: source -> gain -> highpass -> notch -> lowpass -> processor -> destination
      source.connect(gainNode)
      gainNode.connect(highpassFilter)
      highpassFilter.connect(notchFilter)
      notchFilter.connect(lowpassFilter)
      lowpassFilter.connect(processor)
      processor.connect(context.destination)
      
      addMessage(MessageSender.System, "🎤 Microphone active. Start speaking...")

    } catch (err: unknown) {
      console.error("Error starting listener:", err)
      let errorMessage = "An unknown error occurred while trying to start the microphone."
      if (err instanceof Error) {
        switch (err.name) {
          case 'NotAllowedError':
            errorMessage = '❌ Microphone permission denied. Please allow microphone access in your browser settings and refresh the page.'
            break
          case 'NotFoundError':
            errorMessage = '❌ No microphone found. Please ensure a microphone is connected and enabled.'
            break
          case 'NotReadableError':
            errorMessage = '❌ Microphone hardware error. It might be in use by another application.'
            break
          case 'OverconstrainedError':
            errorMessage = '❌ Microphone constraints not supported. Trying with default settings...'
            break
          default:
            errorMessage = `❌ Could not start microphone. Error: ${err.message}`
            break
        }
      }
      addMessage(MessageSender.System, errorMessage)
      setStatus(AssistantStatus.Error)
    }
  }, [status, apiKey, handleLiveMessage, handleLiveError, addMessage])
  
  const sendTextMessage = useCallback(async (text: string) => {
    if (!text.trim() || !apiKey) return

    addMessage(MessageSender.User, text)
    setStatus(AssistantStatus.Processing)
    
    // Reset turn tracking for new text message
    commandsExecutedForTurnRef.current = false
    currentTurnIdRef.current = Date.now().toString()
    lastProcessedTranscriptionRef.current = ""
    
    try {
      const stream = await processTextMessage(apiKey, text)
      let firstChunk = true
      let lastChunkText = ""

      for await (const chunk of stream) {
        if (chunk.functionCalls && chunk.functionCalls.length > 0) {
          // Store function calls as pending - they'll execute after AI finishes responding
          console.log(`Received ${chunk.functionCalls.length} command(s) from text input - waiting for response to complete`)
          for (const fc of chunk.functionCalls) {
            // Check for duplicates before adding
            const isDuplicate = pendingCommandsRef.current.some(
              cmd => cmd.functionName === fc.name && JSON.stringify(cmd.args) === JSON.stringify(fc.args)
            )
            if (!isDuplicate) {
              pendingCommandsRef.current.push({ functionName: fc.name, args: fc.args, id: crypto.randomUUID() })
            }
          }
          // Commands will execute after response completes (handled in turnComplete/audio ended handlers)
          break 
        }
        
        const chunkText = chunk.text
        if (chunkText && chunkText !== lastChunkText) {
          lastChunkText = chunkText
          setMessages(prev => {
            const lastMessage = prev[prev.length - 1]
            // Only append if text is new and not already contained
            if (!firstChunk && lastMessage?.sender === MessageSender.Assistant && lastMessage.text && !lastMessage.text.includes(chunkText)) {
              const updatedMessage = { ...lastMessage, text: lastMessage.text + chunkText, timestamp: getTimestamp() }
              return [...prev.slice(0, -1), updatedMessage]
            } else if (firstChunk || !lastMessage?.text?.includes(chunkText)) {
              firstChunk = false
              return [...prev, { id: crypto.randomUUID(), sender: MessageSender.Assistant, text: chunkText, timestamp: getTimestamp() }]
            }
            return prev
          })
        }
      }
    } catch (error) {
      console.error("Error sending text message:", error)
      addMessage(MessageSender.System, "Sorry, I encountered an error.")
    } finally {
      setStatus(AssistantStatus.Ready)
      
      // After text response completes, execute any pending commands (only once) - execute immediately
      if (pendingCommandsRef.current.length > 0 && !commandsExecutedForTurnRef.current) {
        commandsExecutedForTurnRef.current = true
        // Execute immediately without delay
        const commandsToExecute = [...pendingCommandsRef.current]
        pendingCommandsRef.current = []
        commandsToExecute.forEach(cmd => {
          queueCommand(cmd.functionName, cmd.args)
        })
        // Reset flag quickly
        setTimeout(() => {
          commandsExecutedForTurnRef.current = false
        }, 300) // Reduced from 1000ms to 300ms
      }
    }
  }, [apiKey, addMessage, getTimestamp, queueCommand, executeCommandQueue])

  useEffect(() => {
    if (status === AssistantStatus.Error) {
      stopListening()
    }
  }, [status, stopListening])

  useEffect(() => {
    if (!useTextInput && !sessionPromiseRef.current && status === AssistantStatus.Ready && apiKey) {
      console.log("Pre-initializing live session...")
      sessionPromiseRef.current = createLiveSession(apiKey, handleLiveMessage, handleLiveError)
      sessionPromiseRef.current.catch(err => {
        console.error("Pre-initialization failed:", err)
        sessionPromiseRef.current = null
      })
    } else if (useTextInput && sessionPromiseRef.current) {
      console.log("Closing pre-initialized session due to text input mode.")
      sessionPromiseRef.current.then(session => session.close()).catch(console.error)
      sessionPromiseRef.current = null
    }
  }, [useTextInput, status, apiKey, handleLiveMessage, handleLiveError])
  
  useEffect(() => {
    return () => {
      stopListening()
    }
  }, [stopListening])

  const emergencyStopAll = useCallback(() => {
    console.log('EMERGENCY STOP: Stopping everything including helicopter mode and audio')
    
    // Stop helicopter mode
    if ((globalThis as any).__helicopterModeInterval) {
      clearInterval((globalThis as any).__helicopterModeInterval)
      keepAliveIntervalsRef.current.delete((globalThis as any).__helicopterModeInterval)
      ;(globalThis as any).__helicopterModeInterval = null
    }
    
    // Stop helicopter audio
    if (helicopterAudioRef.current) {
      helicopterAudioRef.current.pause()
      helicopterAudioRef.current.currentTime = 0
      helicopterAudioRef.current = null
    }
    
    // Stop all keep-alive intervals
    keepAliveIntervalsRef.current.forEach(interval => clearInterval(interval))
    keepAliveIntervalsRef.current.clear()
    if ((globalThis as any).__robotKeepAliveInterval) {
      clearInterval((globalThis as any).__robotKeepAliveInterval)
      ;(globalThis as any).__robotKeepAliveInterval = null
    }
    
    // Cancel all queued commands
    queuedCommandsRef.current.forEach((cmd, id) => {
      if (cmd.status === 'pending' || cmd.status === 'executing') {
        cmd.status = 'cancelled'
        queuedCommandsRef.current.set(id, cmd)
      }
    })
    commandQueueRef.current = []
    isExecutingQueueRef.current = false
    setQueuedCommands(Array.from(queuedCommandsRef.current.values()))
    
    // Stop listening if active
    if (status === AssistantStatus.Listening || status === AssistantStatus.Processing) {
      stopListening()
    }
    
    addMessage(MessageSender.System, "🚨 EMERGENCY STOP: All systems stopped including helicopter mode and audio")
  }, [status, stopListening, addMessage])

  // Store emergency stop function globally so emergency stop component can access it
  useEffect(() => {
    ;(globalThis as any).__aiEmergencyStopAll = emergencyStopAll
    return () => {
      delete (globalThis as any).__aiEmergencyStopAll
    }
  }, [emergencyStopAll])

  return { 
    messages, 
    status, 
    useTextInput, 
    setUseTextInput, 
    startListening, 
    stopListening, 
    sendTextMessage,
    queuedCommands,
    cancelQueuedCommand,
    cancelAllQueuedCommands,
    emergencyStopAll,
  }
}

