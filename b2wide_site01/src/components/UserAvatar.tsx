import styles from './UserAvatar.module.css';

/** Initials from the name ("Ana Paula Souza" -> "AS"), else the e-mail's first letter. */
function initialsOf(name?: string | null, email?: string | null) {
  const words = (name ?? '').trim().split(/\s+/).filter(Boolean);
  if (words.length) return (words[0][0] + (words.length > 1 ? words[words.length - 1][0] : '')).toUpperCase();
  return (email ?? '').trim().charAt(0).toUpperCase() || '·';
}

/** Signed-in identity: the person's initials on the brand pink. The parent
 *  control supplies the accessible name. */
export function UserAvatar({ name, email, className = '' }: { name?: string | null; email?: string | null; className?: string }) {
  return <span className={`${styles.avatar} ${className}`} data-user-avatar aria-hidden="true">{initialsOf(name, email)}</span>;
}
