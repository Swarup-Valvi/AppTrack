import { useRef } from 'react';

export default function ImportButton({ onImport }) {
  const input = useRef(null);

  function handleChange(e) {
    const file = e.target.files[0];
    e.target.value = ''; // allow picking the same file again
    if (file) onImport(file);
  }

  return (
    <>
      <button className="btn" onClick={() => input.current.click()}>Import CSV</button>
      <input ref={input} type="file" accept=".csv,text/csv" hidden onChange={handleChange} />
    </>
  );
}
