import { PropsWithChildren } from 'react';

type ShellCardProps = PropsWithChildren<{
  title: string;
}>;

export function ShellCard({ title, children }: ShellCardProps) {
  return (
    <article className="shell-card">
      <h2>{title}</h2>
      {children}
    </article>
  );
}