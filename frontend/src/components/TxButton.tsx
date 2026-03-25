'use client';
import { useState } from 'react';

interface Props {
  label:        string;
  pendingLabel?: string;
  onClick:      () => Promise<void>;
  disabled?:    boolean;
  className?:   string;
}

export function TxButton({ label, pendingLabel, onClick, disabled, className }: Props) {
  const [pending, setPending] = useState(false);
  const [err,     setErr]     = useState<string | null>(null);
  const [ok,      setOk]      = useState(false);

  const handle = async () => {
    setPending(true); setErr(null); setOk(false);
    try {
      await onClick();
      setOk(true);
      setTimeout(() => setOk(false), 3000);
    } catch (e: unknown) {
      const msg = (e as { reason?: string; message?: string }).reason
        ?? (e as Error).message
        ?? 'Transaction failed';
      setErr(msg.length > 80 ? msg.slice(0, 80) + '…' : msg);
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="flex flex-col gap-1">
      <button
        onClick={handle}
        disabled={disabled || pending}
        className={`btn-primary disabled:opacity-50 disabled:cursor-not-allowed ${className ?? ''}`}
        suppressHydrationWarning
      >
        {pending ? (pendingLabel ?? 'Pending…') : ok ? '✓ Done' : label}
      </button>
      {err && <p className="text-xs text-red-400">{err}</p>}
    </div>
  );
}
