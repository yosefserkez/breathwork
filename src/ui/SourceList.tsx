import type { Source } from "../data/sources"

export function SourceList({ items }: { items: Source[] }) {
  return (
    <ul className="sources">
      {items.map((source) => (
        <li key={source.url}>
          <a href={source.url} target="_blank" rel="noopener noreferrer">
            {source.title}
          </a>
          <span> {source.publisher}</span>
        </li>
      ))}
    </ul>
  )
}
