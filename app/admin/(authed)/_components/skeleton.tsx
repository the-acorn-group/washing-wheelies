// Pulse-placeholder primitives for the admin loading states.

export function Bar({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded-md bg-black/10 ${className}`} />;
}

export function Card({ children, className = "" }: { children?: React.ReactNode; className?: string }) {
  return (
    <div className={`rounded-md border border-black/10 bg-white p-5 ${className}`}>
      {children}
    </div>
  );
}
