interface AndroidBridge {
  saveAttachment: (name: string) => void
  speak: (id: string, text: string) => void
  stop: (id: string) => void
}

export const androidApp = import.meta.env.MODE === 'android'
export const androidBridge = androidApp ? (window as Window & { InfaAndroid?: AndroidBridge }).InfaAndroid : undefined
