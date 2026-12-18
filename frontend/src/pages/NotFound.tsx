import { Link } from 'react-router-dom'
import { Empty } from '../components/Empty'

export default function NotFound() {
  return (
    <div className="pt-32">
      <Empty title="404: a piece went missing" text="This page doesn't exist. It probably rolled under the sofa." action={<Link to="/" className="btn-primary">Back home</Link>} />
    </div>
  )
}
