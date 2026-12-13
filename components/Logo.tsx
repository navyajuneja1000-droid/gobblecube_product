import Link from 'next/link';
export default function Logo({ sub = 'Growth Lab' }: { sub?: string }) {
  return <Link href="/" className="logo">GOAT.<small>{sub}</small></Link>;
}
