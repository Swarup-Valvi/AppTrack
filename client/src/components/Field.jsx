export default function Field({ label, as: Tag = 'input', error, name, children, ...props }) {
  const id = `field-${name}`;
  return (
    <label className="field" htmlFor={id}>
      <span>{label}</span>
      <Tag id={id} name={name} aria-invalid={Boolean(error)} {...props}>{children}</Tag>
      {error && <small className="error">{error}</small>}
    </label>
  );
}
