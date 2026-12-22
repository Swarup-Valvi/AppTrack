// Who is signed in, plus a clearly labelled log out button.
export default function AccountMenu({ user, onLogout }) {
  return (
    <div className="account">
      <span className="account-avatar" aria-hidden="true">{user.email.charAt(0).toUpperCase()}</span>
      <span className="account-email" title={user.email}>{user.email}</span>
      <button className="btn" onClick={onLogout}>Log out</button>
    </div>
  );
}
