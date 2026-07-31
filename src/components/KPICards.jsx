import React from 'react';

function KPICards({ proposals }) {
  const total = proposals.length;

  // Nombre par service
  const serviceCounts = proposals.reduce((acc, p) => {
    const service = p.service || 'Non défini';
    acc[service] = (acc[service] || 0) + 1;
    return acc;
  }, {});
  const topService = Object.entries(serviceCounts).sort((a, b) => b[1] - a[1])[0];

  // Avec photo
  const withPhoto = proposals.filter(p => p.photoBase64).length;

  // Dernière proposition
  const lastDate = proposals.length > 0
    ? proposals.reduce((max, p) => p.date > max ? p.date : max, '')
    : '—';

  return (
    <div className="kpi-cards">
      <div className="kpi-card">
        <span className="kpi-icon">📋</span>
        <div>
          <div className="kpi-value">{total}</div>
          <div className="kpi-label">Total propositions</div>
        </div>
      </div>
      <div className="kpi-card">
        <span className="kpi-icon">🏢</span>
        <div>
          <div className="kpi-value">{topService ? `${topService[0]} (${topService[1]})` : '—'}</div>
          <div className="kpi-label">Service le plus actif</div>
        </div>
      </div>
      <div className="kpi-card">
        <span className="kpi-icon">🖼️</span>
        <div>
          <div className="kpi-value">{withPhoto} / {total}</div>
          <div className="kpi-label">Avec photo</div>
        </div>
      </div>
      <div className="kpi-card">
        <span className="kpi-icon">📅</span>
        <div>
          <div className="kpi-value">{lastDate}</div>
          <div className="kpi-label">Dernière proposition</div>
        </div>
      </div>
    </div>
  );
}

export default KPICards;