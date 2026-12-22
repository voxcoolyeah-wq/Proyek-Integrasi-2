import { useEffect, useState } from 'react'

const THRESHOLD = 0.02

// true selama ada suara di track, untuk menandai siapa yang sedang bicara.
export function useSpeaking(track, enabled) {
  const [speaking, setSpeaking] = useState(false)

  useEffect(() => {
    if (!track || !enabled) return undefined

    const context = new AudioContext()
    const source = context.createMediaStreamSource(new MediaStream([track]))
    const analyser = context.createAnalyser()
    analyser.fftSize = 512
    source.connect(analyser)
    const samples = new Float32Array(analyser.fftSize)
    let lastLoud = 0

    const timer = window.setInterval(() => {
      analyser.getFloatTimeDomainData(samples)
      const power = samples.reduce((sum, value) => sum + value * value, 0) / samples.length
      if (Math.sqrt(power) > THRESHOLD) lastLoud = Date.now()
      setSpeaking(Date.now() - lastLoud < 500)
    }, 120)

    return () => {
      window.clearInterval(timer)
      context.close().catch(() => {})
      setSpeaking(false)
    }
  }, [track, enabled])

  return speaking
}
