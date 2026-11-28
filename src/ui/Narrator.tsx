import { useEffect, useRef, useState } from 'react'
import { Volume2, VolumeX } from 'lucide-react'

export function Narrator({ text }: { text: string }) {
  const active = useRef<SpeechSynthesisUtterance | null>(null)
  const [playing, setPlaying] = useState(false)
  const [notice, setNotice] = useState('')
  const supported = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window

  useEffect(() => () => {
    if (active.current) window.speechSynthesis.cancel()
  }, [text])

  function speak() {
    const speech = window.speechSynthesis
    if (active.current) {
      active.current = null
      speech.cancel()
      setPlaying(false)
      return
    }
    speech.cancel()
    const line = new SpeechSynthesisUtterance(text)
    line.lang = 'ru-RU'
    line.rate = .9
    const voice = speech.getVoices().find((item) => item.lang.toLowerCase().startsWith('ru'))
    if (voice) line.voice = voice
    active.current = line
    function finish(event: SpeechSynthesisEvent | SpeechSynthesisErrorEvent) {
      if (active.current !== line) return
      active.current = null
      setPlaying(false)
      if ('error' in event && event.error !== 'canceled' && event.error !== 'interrupted') {
        setNotice('Озвучка недоступна. Проверь системные голоса в настройках устройства.')
      }
    }
    line.onend = finish
    line.onerror = finish
    setPlaying(true)
    setNotice('')
    speech.speak(line)
  }

  return supported && <div className="narration">
    <button type="button" className="button subtle" onClick={speak}>
      {playing ? <><VolumeX size={16} aria-hidden="true" /> Остановить озвучку</> : <><Volume2 size={16} aria-hidden="true" /> Озвучить условие</>}
    </button>
    <p className="muted" role="status">{notice}</p>
  </div>
}
