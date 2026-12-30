/** Texto com trechos entre `**` em destaque. */
export function RichText({ children }: { children: string }) {
  return children.split("**").map((part, i) =>
    i % 2 ? (
      <strong key={i} className="text-white">
        {part}
      </strong>
    ) : (
      <span key={i}>{part}</span>
    ),
  );
}
