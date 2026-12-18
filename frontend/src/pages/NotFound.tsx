import { Link } from 'react-router-dom'
import { Empty } from '../components/Empty'

export default function NotFound() {
  return (
    <div className="pt-32">
      <Empty title="404: деталь потерялась" text="Такой страницы нет. Наверное, она закатилась под диван." action={<Link to="/" className="btn-primary">На главную</Link>} />
    </div>
  )
}
