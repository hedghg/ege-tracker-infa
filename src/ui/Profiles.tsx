import { useState } from 'react'
import { guest, type Profile, type Profiles } from '../domain/profiles.ts'

export function ProfilePage({ profiles, change }: { profiles: Profiles; change: (next: Profiles) => boolean }) {
  const [name, setName] = useState('')
  const [feedback, setFeedback] = useState('')
  const active = profiles.entries.find(({ id }) => id === profiles.active) ?? guest
  return <>
    <div className="page-intro"><h1 tabIndex={-1}>Профили</h1><p>У каждого профиля свой прогресс в этом браузере. Вход выполняется выбором имени на этом устройстве.</p></div>
    <section className="panel content-card profiles">
      <h2>Текущий профиль · {active.name}</h2>
      <ul className="badges">
        {profiles.entries.map((profile) => <li className="profile-row" key={profile.id}>
          <strong>{profile.name}</strong>
          {profile.id === active.id ? <span className="chip success">Активен</span> :
            <button type="button" className="button subtle" aria-label={`Войти как ${profile.name}`}
              onClick={() => {
                if (!change({ ...profiles, active: profile.id })) setFeedback('Не удалось сменить профиль.')
              }}>Войти <span className="sr-only">как {profile.name}</span></button>}
        </li>)}
      </ul>
      <form className="profile-form" onSubmit={(event) => {
        event.preventDefault()
        const cleaned = name.trim()
        if (!cleaned) return setFeedback('Введи имя или псевдоним.')
        if (profiles.entries.some((profile) => profile.name.toLocaleLowerCase('ru') === cleaned.toLocaleLowerCase('ru'))) {
          return setFeedback('Профиль с таким именем уже есть.')
        }
        const profile: Profile = { name: cleaned, id: crypto.randomUUID?.() ?? Date.now().toString(36) }
        if (!change({ active: profile.id, entries: [...profiles.entries, profile] })) setFeedback('Не удалось сохранить профиль.')
      }}>
        <label>Имя или псевдоним <input type="text" value={name} onChange={(event) => setName(event.target.value)}
          maxLength={32} autoComplete="off" required /></label>
        <button className="button primary" type="submit">Создать профиль</button>
      </form>
      <p role="status">{feedback}</p>
    </section>
  </>
}
