import './SearchInput.css';

export default function SearchInput({ value, onChange, placeholder = 'Search…', label = 'Search' }) {
  return (
    <label className="search-input">
      <span className="visually-hidden">{label}</span>
      <span className="search-input__icon" aria-hidden="true">⌕</span>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
      />
    </label>
  );
}
