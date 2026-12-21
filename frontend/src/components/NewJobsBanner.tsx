export default function NewJobsBanner({ onClick }: { onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="fixed bottom-5 left-1/2 z-40 -translate-x-1/2 animate-rise rounded-md bg-brand px-4 py-2.5 text-sm font-semibold text-on-brand shadow-lg transition hover:bg-brand-strong active:scale-95"
    >
      New jobs added. Show them
    </button>
  );
}
