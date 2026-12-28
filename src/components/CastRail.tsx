import { Link } from 'react-router-dom'
import { SmartImage } from './SmartImage'
import type { CastMember } from '@/types/tmdb'

export function CastRail({ cast }: { cast: CastMember[] }) {
  if (!cast.length) {
    return <p className="text-sm text-ink-400">TMDB has no cast listed for this title.</p>
  }

  return (
    <ul className="rail -mx-1 flex gap-4 overflow-x-auto px-1 pb-2" aria-label="Top billed cast">
      {cast.map((member) => (
        <li key={member.credit_id} className="w-32 shrink-0 sm:w-36">
          <Link to={`/person/${member.id}`} className="group block">
            <SmartImage
              path={member.profile_path}
              alt={`${member.name} headshot`}
              kind="profile"
              sizes="144px"
              fallbackLabel={member.name}
              className="aspect-[2/3] w-full rounded-xl object-cover ring-1 ring-ink-800 transition group-hover:ring-amber-glow/50"
            />
            <p className="mt-2 text-sm font-medium leading-snug text-ink-100">{member.name}</p>
            {member.character ? (
              <p className="mt-0.5 text-xs leading-snug text-ink-400">{member.character}</p>
            ) : null}
          </Link>
        </li>
      ))}
    </ul>
  )
}
