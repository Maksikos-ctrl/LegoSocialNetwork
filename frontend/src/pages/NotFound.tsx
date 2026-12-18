import { Link } from 'react-router-dom'
import { Empty } from '../components/Empty'
import { useT } from '../i18n'
import { Seo } from '../components/Seo'

export default function NotFound() {
  const t = useT()
  return (
    <div className="pt-32">
      <Seo title={t('seo.notFound')} noindex />
      <Empty title={t('notFound.title')} text={t('notFound.text')} action={<Link to="/" className="btn-primary">{t('notFound.home')}</Link>} />
    </div>
  )
}
