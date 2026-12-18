import { ScrollView } from 'react-native'
import { useQueryClient } from '@tanstack/react-query'
import { api } from '../lib/api'
import type { User } from '../lib/types'
import { useColors } from '../theme'
import { useSettings, type ThemeMode } from '../store/settings'
import { useAuth } from '../store/auth'
import { LANGS, useLang, useT, type Lang, type MessageKey } from '../i18n'
import { Card, ListItem, SectionTitle } from '../components/ui'

const MODES: { mode: ThemeMode; label: MessageKey; icon: 'phone-portrait-outline' | 'sunny-outline' | 'moon-outline' }[] = [
  { mode: 'system', label: 'settings.system', icon: 'phone-portrait-outline' },
  { mode: 'light', label: 'settings.light', icon: 'sunny-outline' },
  { mode: 'dark', label: 'settings.dark', icon: 'moon-outline' },
]

export default function Settings() {
  const c = useColors()
  const t = useT()
  const qc = useQueryClient()
  const { lang, setLang } = useLang()
  const { mode, setMode } = useSettings()
  const user = useAuth((s) => s.user)

  const pickLang = (code: Lang) => {
    setLang(code)
    qc.invalidateQueries()
    // emails follow the language saved in the profile
    if (user && user.lang !== code) {
      api<User>('/me/profile', {
        method: 'PUT',
        body: { firstName: user.firstName, lastName: user.lastName, handle: user.handle, bio: user.bio, avatarColor: user.avatarColor, lang: code },
      }).then((u) => useAuth.getState().setUser(u)).catch(() => undefined)
    }
  }

  return (
    <ScrollView style={{ backgroundColor: c.bg }} contentContainerStyle={{ padding: 16, gap: 12 }}>
      <SectionTitle title={t('settings.language')} />
      <Card style={{ paddingVertical: 4 }}>
        {LANGS.map((l) => (
          <ListItem key={l.code} icon={lang === l.code ? 'radio-button-on' : 'radio-button-off'} label={l.native} value={l.code.toUpperCase()} onPress={() => pickLang(l.code)} />
        ))}
      </Card>
      <SectionTitle title={t('settings.theme')} />
      <Card style={{ paddingVertical: 4 }}>
        {MODES.map((m) => (
          <ListItem key={m.mode} icon={mode === m.mode ? 'radio-button-on' : m.icon} label={t(m.label)} onPress={() => setMode(m.mode)} />
        ))}
      </Card>
    </ScrollView>
  )
}
