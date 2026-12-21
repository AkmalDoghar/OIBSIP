export default function SearchToolbar({ value, onChange, placeholder = 'Search...', countLabel, children }) {
  return (
    <div className="search-toolbar-card card">
      <div className="search-toolbar-input-wrap">
        <span className="search-toolbar-ico" aria-hidden="true">⌕</span>
        <input
          type="search"
          className="menu-search search-toolbar-input"
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-label={placeholder}
        />
        {value && (
          <button
            type="button"
            className="search-clear-btn"
            onClick={() => onChange('')}
            aria-label="Clear search"
            title="Clear"
          >
            ✕
          </button>
        )}
      </div>
      {(children || countLabel) && (
        <div className="search-toolbar-meta">
          <div className="crust-pills">{children}</div>
          {countLabel && <span className="band-count">{countLabel}</span>}
        </div>
      )}
    </div>
  );
}
