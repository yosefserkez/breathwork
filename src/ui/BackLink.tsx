import { Link } from "./Link"

export function BackLink() {
  return (
    <Link className="back" to="">
      <span aria-hidden="true">← </span>All exercises
    </Link>
  )
}
