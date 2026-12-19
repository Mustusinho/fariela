import Link from '@/components/layout/SiteLink'
export function Mark() {
  return (
    <svg
      aria-hidden="true"
      width="48"
      height="48"
      viewBox="0 0 48 48"
      xmlns="http://www.w3.org/2000/svg"
    >
      <circle cx="24" cy="24" r="24" fill="#1748E8" />
      <path
        d="M12 47C22 30 19 6 46 7M5 29Q23 21 49 21"
        fill="none"
        stroke="white"
        strokeWidth="5"
        strokeLinecap="round"
      />
    </svg>
  )
}
export default function Brand() {
  return (
    <Link href="/" className="brand" aria-label="Fariela home">
      <Mark />
      Fariela
    </Link>
  )
}
