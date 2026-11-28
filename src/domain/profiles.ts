const key = 'infa-track:profiles:v1'
export const guest = { id: 'guest', name: 'Гость' }

export interface Profile {
  id: string
  name: string
}

export interface Profiles {
  active: string
  entries: Profile[]
}

export function readProfiles(storage: Storage): Profiles {
  try {
    const parsed = JSON.parse(storage.getItem(key) ?? 'null') as Profiles | null
    if (parsed && Array.isArray(parsed.entries)) {
      const entries = [guest, ...parsed.entries.filter((profile) => profile.id !== guest.id && /^[a-z0-9-]+$/.test(profile.id) && typeof profile.name === 'string')]
      return { entries, active: entries.some(({ id }) => id === parsed.active) ? parsed.active : guest.id }
    }
  } catch {
    // The original guest progress has its own storage key.
  }
  return { active: guest.id, entries: [guest] }
}

export function writeProfiles(storage: Storage, profiles: Profiles) {
  storage.setItem(key, JSON.stringify(profiles))
}
