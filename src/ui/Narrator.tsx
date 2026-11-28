import { useEffect, useRef, useState } from 'react'
import { Volume2, VolumeX } from 'lucide-react'
import { androidBridge } from '../domain/android.ts'

const speechUnavailable = 'Озвучка недоступна. Проверь, установлен ли русский голос на устройстве.'

export function Narrator({ text }: { text: string }) {
  const nativeId = useRef<string | null>(null)
  const active = useRef<SpeechSynthesisUtterance | null>(null)
  const [playing, setPlaying] = useState(false)
  const [notice, setNotice] = useState('')
  const supported = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window

  useEffect(() => {
    const done = (event: Event) => {
      const { id, status } = (event as CustomEvent<{ id: string; status: string }>).detail
      if (id !== nativeId.current) return
      nativeId.current = null
      setPlaying(false)
      if (status === 'error') setNotice(speechUnavailable)
    }
    if (androidBridge) window.addEventListener('infa-android-speech', done)
    return () => {
      window.removeEventListener('infa-android-speech', done)
      if (nativeId.current) androidBridge?.stop(nativeId.current)
      if (active.current) window.speechSynthesis.cancel()
    }
  }, [text])

  function speak() {
    if (androidBridge) {
      if (nativeId.current) {
        androidBridge.stop(nativeId.current)
      } else {
        const id = crypto.randomUUID()
        nativeId.current = id
        setPlaying(true)
        setNotice('')
        androidBridge.speak(id, text)
      }
      return
    }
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
        setNotice(speechUnavailable)
      }
    }
    line.onend = finish
    line.onerror = finish
    setPlaying(true)
    setNotice('')
    speech.speak(line)
  }

  return (supported || androidBridge) && <div className="narration">
    <button type="button" className="button subtle" onClick={speak}>
      {playing ? <><VolumeX size={16} aria-hidden="true" /> Остановить озвучку</> : <><Volume2 size={16} aria-hidden="true" /> Озвучить условие</>}
    </button>
    <p className="muted" role="status">{notice}</p>
  </div>
}
