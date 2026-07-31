import React from 'react';
import Select from 'react-select';

function ProposalFilters({ proposals, filters, setFilters }) {
  // Extraire les services uniques
  const serviceOptions = [...new Set(proposals.map(p => p.service).filter(Boolean))]
    .map(service => ({ value: service, label: service }));

  const handleServiceChange = (selected) => {
    setFilters(prev => ({ ...prev, service: selected ? selected.value : '' }));
  };

  const handleDateChange = (e) => {
    setFilters(prev => ({ ...prev, date: e.target.value }));
  };

  return (
    <div className="proposal-filters">
      <Select
        options={serviceOptions}
        isClearable
        placeholder="Filtrer par service"
        onChange={handleServiceChange}
        className="filter-select"
        classNamePrefix="react-select"
        value={serviceOptions.find(opt => opt.value === filters.service) || null}
      />
      <input
        type="date"
        value={filters.date}
        onChange={handleDateChange}
        placeholder="Filtrer par date"
        className="filter-date"
      />
      <button onClick={() => setFilters({ service: '', date: '' })} className="btn-clear-filter">
        ✕ Effacer les filtres
      </button>
    </div>
  );
}

export default ProposalFilters;