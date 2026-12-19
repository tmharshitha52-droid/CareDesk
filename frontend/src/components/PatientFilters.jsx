import { Search, X } from 'lucide-react';

function FilterSelect({ label, value, options, onChange }) {
  return (
    <select aria-label={`Filter by ${label}`} value={value} onChange={onChange}>
      <option value="">All {label}s</option>
      {options.map((option) => <option key={option} value={option}>{option}</option>)}
    </select>
  );
}

export default function PatientFilters({ filters, options, onFilterChange, onClear, resultCount, totalCount }) {
  function handleChange(event) {
    onFilterChange(event.target.name, event.target.value);
  }

  return (
    <div className="filters-toolbar">
      <div className="filters-controls">
        <label className="search-box">
          <Search size={16} aria-hidden="true" />
          <input name="search" type="search" value={filters.search} onChange={handleChange} placeholder="Search by patient name..." aria-label="Search by patient name" />
        </label>
        <FilterSelect label="Ward" value={filters.ward} options={options.wards} onChange={(event) => onFilterChange('ward', event.target.value)} />
        <FilterSelect label="Department" value={filters.department} options={options.departments} onChange={(event) => onFilterChange('department', event.target.value)} />
        <FilterSelect label="Doctor" value={filters.doctor} options={options.doctors} onChange={(event) => onFilterChange('doctor', event.target.value)} />
        <button className="text-button clear-button" type="button" onClick={onClear}><X size={16} />Clear Filters</button>
      </div>
      <p className="matching-count">Showing {resultCount} of {totalCount} patients</p>
    </div>
  );
}
