import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { collection, query, orderBy, onSnapshot, deleteDoc, doc } from 'firebase/firestore';
import { db } from '../firebase';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import toast from 'react-hot-toast';
import StatsChart from './StatsChart';
import ProposalFilters from './ProposalFilters';
import KPICards from './KPICards';

function Dashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [proposals, setProposals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedPhoto, setSelectedPhoto] = useState(null);
  const [sortConfig, setSortConfig] = useState({ key: 'date', direction: 'desc' });
  const [filters, setFilters] = useState({ service: '', date: '' });
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;
  const prevProposalsRef = useRef([]);

  // --- Real-time listener avec onSnapshot ---
  useEffect(() => {
    const q = query(collection(db, 'proposals'), orderBy('date', 'desc'));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const newData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        const oldIds = new Set(prevProposalsRef.current.map(p => p.id));
        const newIds = new Set(newData.map(p => p.id));

        // Notifications
        if (newData.length > prevProposalsRef.current.length) {
          // Ajout
          const added = newData.find(p => !oldIds.has(p.id));
          if (added) {
            toast.success(`📩 Nouvelle proposition de ${added.nom} ${added.prenom}`);
          }
        } else if (newData.length < prevProposalsRef.current.length) {
          // Suppression
          toast.info('🗑️ Une proposition a été supprimée.');
        }

        setProposals(newData);
        prevProposalsRef.current = newData;
        setLoading(false);
      },
      (err) => {
        if (err.code === 'permission-denied') {
          setError("Vous n'avez pas les droits pour consulter les propositions.");
        } else {
          setError('Erreur de chargement des données.');
        }
        console.error(err);
        setLoading(false);
      }
    );
    return unsubscribe;
  }, []);

  // --- Filtrage, tri, pagination (inchangés) ---
  const filteredData = useMemo(() => {
    let data = proposals;
    if (searchTerm.trim()) {
      const lower = searchTerm.toLowerCase();
      data = data.filter(p =>
        Object.values(p).some(val =>
          String(val).toLowerCase().includes(lower)
        )
      );
    }
    if (filters.service) {
      data = data.filter(p => p.service === filters.service);
    }
    if (filters.date) {
      data = data.filter(p => p.date === filters.date);
    }
    return data;
  }, [proposals, searchTerm, filters]);

  const sortedData = useMemo(() => {
    if (!sortConfig.key) return filteredData;
    const sorted = [...filteredData];
    sorted.sort((a, b) => {
      const aVal = a[sortConfig.key] || '';
      const bVal = b[sortConfig.key] || '';
      if (aVal < bVal) return sortConfig.direction === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortConfig.direction === 'asc' ? 1 : -1;
      return 0;
    });
    return sorted;
  }, [filteredData, sortConfig]);

  const totalPages = Math.ceil(sortedData.length / pageSize);
  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return sortedData.slice(start, start + pageSize);
  }, [sortedData, currentPage]);

  // --- Exports ---
  const exportCSV = () => {
    if (filteredData.length === 0) {
      toast.error('Aucune donnée à exporter.');
      return;
    }
    const headers = ['Date', 'Nom', 'Prénom', 'Service', 'Fonction', 'Ligne/Zone', 'Problème', 'Proposition', 'Photo'];
    const rows = filteredData.map(p => [
      p.date || '', p.nom || '', p.prenom || '', p.service || '', p.fonction || '',
      p.ligneZone || '', p.problemeSituation || '', p.proposition || '', p.photoBase64 ? 'Oui' : 'Non'
    ]);
    const csvContent = [headers.join(','), ...rows.map(row => row.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `propositions_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    toast.success('Export CSV réussi.');
  };

  const exportExcel = () => {
    if (filteredData.length === 0) {
      toast.error('Aucune donnée à exporter.');
      return;
    }
    const data = filteredData.map(({ id, photoBase64, ...rest }) => rest);
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Propositions');
    XLSX.writeFile(wb, `propositions_${new Date().toISOString().slice(0, 10)}.xlsx`);
    toast.success('Export Excel réussi.');
  };

  const exportPDF = () => {
    if (filteredData.length === 0) {
      toast.error('Aucune donnée à exporter.');
      return;
    }
    const doc = new jsPDF('landscape', 'mm', 'a4');
    const headers = ['Date', 'Nom', 'Prénom', 'Service', 'Fonction', 'Ligne/Zone', 'Problème', 'Proposition', 'Photo'];
    const rows = filteredData.map(p => [
      p.date || '', p.nom || '', p.prenom || '', p.service || '', p.fonction || '',
      p.ligneZone || '', p.problemeSituation || '', p.proposition || '', p.photoBase64 ? '✓' : ''
    ]);
    doc.autoTable({
      head: [headers],
      body: rows,
      theme: 'striped',
      styles: { fontSize: 7 },
      headStyles: { fillColor: [11, 26, 51] },
      margin: { top: 10 },
    });
    doc.save(`propositions_${new Date().toISOString().slice(0, 10)}.pdf`);
    toast.success('Export PDF réussi.');
  };

  // --- Suppression ---
  const handleDelete = async (id) => {
    if (!window.confirm('Supprimer cette proposition ?')) return;
    try {
      await deleteDoc(doc(db, 'proposals', id));
      toast.success('Proposition supprimée.');
    } catch (err) {
      toast.error('Erreur lors de la suppression.');
      console.error(err);
    }
  };

  const handleSort = (key) => {
    setSortConfig(prev => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc',
    }));
  };

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  if (loading) {
    return (
      <div className="dashboard-container">
        <div className="loading-spinner">Chargement des propositions...</div>
      </div>
    );
  }

  return (
    <div className="dashboard-container">
      {/* Header */}
      <div className="dashboard-header">
        <div>
          <h2>📊 Tableau de bord administrateur</h2>
          <p className="dashboard-subtitle">Gestion des propositions d'amélioration</p>
        </div>
        <div className="dashboard-actions">
          <span className="user-email">{user?.email}</span>
          <button onClick={handleLogout} className="btn-logout">Déconnexion</button>
        </div>
      </div>

      {/* KPI Cards */}
      <KPICards proposals={proposals} />

      {/* Graphiques */}
      <StatsChart proposals={proposals} />

      {/* Toolbar */}
      <div className="dashboard-toolbar">
        <div className="stats-group">
          <div className="stat-card">Total : <strong>{proposals.length}</strong></div>
          <div className="stat-card">Filtré : <strong>{filteredData.length}</strong></div>
          <div className="stat-card">Page {currentPage} / {totalPages || 1}</div>
        </div>
        <div className="export-group">
          <button onClick={exportCSV} className="btn-export csv">📄 CSV</button>
          <button onClick={exportExcel} className="btn-export excel">📊 Excel</button>
          <button onClick={exportPDF} className="btn-export pdf">📄 PDF</button>
          <button onClick={() => setFilters({ service: '', date: '' })} className="btn-clear-filter">✕ Effacer</button>
        </div>
      </div>

      {/* Filtres et recherche */}
      <ProposalFilters proposals={proposals} filters={filters} setFilters={setFilters} />
      <div className="search-bar">
        <input
          type="text"
          placeholder="🔍 Rechercher dans toutes les colonnes..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="search-input"
        />
      </div>

      {error ? (
        <div className="error-message">{error}</div>
      ) : (
        <>
          <div className="table-responsive">
            <table className="proposals-table">
              <thead>
                <tr>
                  <th onClick={() => handleSort('date')}>Date {sortConfig.key === 'date' && (sortConfig.direction === 'asc' ? '↑' : '↓')}</th>
                  <th onClick={() => handleSort('nom')}>Nom {sortConfig.key === 'nom' && (sortConfig.direction === 'asc' ? '↑' : '↓')}</th>
                  <th onClick={() => handleSort('prenom')}>Prénom {sortConfig.key === 'prenom' && (sortConfig.direction === 'asc' ? '↑' : '↓')}</th>
                  <th onClick={() => handleSort('service')}>Service {sortConfig.key === 'service' && (sortConfig.direction === 'asc' ? '↑' : '↓')}</th>
                  <th onClick={() => handleSort('fonction')}>Fonction {sortConfig.key === 'fonction' && (sortConfig.direction === 'asc' ? '↑' : '↓')}</th>
                  <th onClick={() => handleSort('ligneZone')}>Ligne/Zone {sortConfig.key === 'ligneZone' && (sortConfig.direction === 'asc' ? '↑' : '↓')}</th>
                  <th>Problème</th>
                  <th>Proposition</th>
                  <th>Photo</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {paginatedData.length === 0 ? (
                  <tr><td colSpan="10" className="empty-state">Aucune proposition trouvée.</td></tr>
                ) : (
                  paginatedData.map((p) => (
                    <tr key={p.id}>
                      <td>{p.date}</td>
                      <td>{p.nom}</td>
                      <td>{p.prenom}</td>
                      <td>{p.service}</td>
                      <td>{p.fonction}</td>
                      <td>{p.ligneZone}</td>
                      <td className="text-preview">{p.problemeSituation}</td>
                      <td className="text-preview">{p.proposition}</td>
                      <td>
                        {p.photoBase64 ? (
                          <img
                            src={p.photoBase64}
                            alt="photo"
                            className="table-photo clickable"
                            onClick={() => setSelectedPhoto(p.photoBase64)}
                          />
                        ) : '—'}
                      </td>
                      <td>
                        <button onClick={() => handleDelete(p.id)} className="btn-delete">🗑️</button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="pagination">
            <button
              disabled={currentPage === 1}
              onClick={() => setCurrentPage(prev => prev - 1)}
              className="btn-page"
            >
              Précédent
            </button>
            <span>Page {currentPage} / {totalPages || 1}</span>
            <button
              disabled={currentPage === totalPages || totalPages === 0}
              onClick={() => setCurrentPage(prev => prev + 1)}
              className="btn-page"
            >
              Suivant
            </button>
          </div>

          <div className="dashboard-footer">
            <button className="btn-back" onClick={() => navigate('/')}>← Retour à l'accueil</button>
          </div>
        </>
      )}

      {/* Lightbox Modal */}
      {selectedPhoto && (
        <div className="photo-modal" onClick={() => setSelectedPhoto(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <span className="modal-close" onClick={() => setSelectedPhoto(null)}>&times;</span>
            <img src={selectedPhoto} alt="Agrandissement" className="modal-image" />
          </div>
        </div>
      )}
    </div>
  );
}

export default Dashboard;