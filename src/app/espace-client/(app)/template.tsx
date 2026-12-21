/** Transition douce entre les pages (désactivée si « réduire les animations »). */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="nl-enter">{children}</div>;
}
