import React, { useState } from 'react';
import { Routes, Route, Link, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider, useTheme } from './context/ThemeContext';
import Login from './components/Login';
import Dashboard from './components/Dashboard';
import ErrorBoundary from './components/ErrorBoundary';
import DarkModeToggle from './components/DarkModeToggle';
import { db } from './firebase';
import { collection, addDoc } from 'firebase/firestore';
import toast, { Toaster } from 'react-hot-toast';
import './App.css';

// -------- Constantes --------
const SERVICE_OPTIONS = [
  'UAP 1', 'UAP 2', 'Logistique', 'Extrusion',
  'Transformation', 'Injection', 'Qualité', 'Achats',
  'Finance', 'IT', 'RH', 'Amélioration continue',
  'Indus', 'Méthodes', 'Mécanique', 'Maintenance'
];

const LIGNE_ZONE_OPTIONS = [
  'F01', 'F02', 'F89', 'F99', 'F85', 'F86',
  'L77', 'L76', 'L84', 'L101', 'L108',
  'F31', 'F87', 'F15',
  'demag 120T', 'demag 80T', 'billon 50T',
  'Engel 125T', 'billon 550T', 'huarong 420T',
  'huarong 520T', 'Engel 400T',
  'Boy1', 'Boy2', 'Boy A12', 'F06'
];

// -------- Translations --------
const translations = {
  fr: {
    title: '📋 Proposition d’amélioration',
    subtitle: 'Soumettez vos idées pour contribuer à l’amélioration continue',
    date: 'Date *',
    nom: 'Nom *',
    prenom: 'Prénom *',
    service: 'Service *',
    selectService: 'Sélectionner un service',
    fonction: 'Fonction *',
    ligneZone: 'Ligne / Zone *',
    selectLigneZone: 'Sélectionner une ligne/zone',
    probleme: 'Problème / Situation *',
    problemePlaceholder: 'Décrivez le problème ou la situation actuelle...',
    proposition: 'Proposition / Amélioration *',
    propositionPlaceholder: 'Votre proposition d’amélioration...',
    photo: 'Photo (optionnel)',
    photoLabel: '📎 Choisir une image',
    photoHint: 'Formats acceptés : JPG, PNG, GIF (max 5 Mo)',
    submit: 'Soumettre la proposition',
    reset: 'Réinitialiser',
    thankYou: 'Merci pour votre proposition !',
    thankYouText: 'Votre contribution est précieuse pour l’amélioration continue de notre organisation.',
    newProposal: '📝 Nouvelle proposition',
    navHome: '🏠 Accueil',
    navAdmin: '🔐 Admin',
    submitting: 'Envoi...',
    errorSaving: "Erreur lors de l'envoi. Veuillez réessayer.",
  },
  en: {
    title: '📋 Improvement Proposal',
    subtitle: 'Submit your ideas to contribute to continuous improvement',
    date: 'Date *',
    nom: 'Last Name *',
    prenom: 'First Name *',
    service: 'Department *',
    selectService: 'Select a department',
    fonction: 'Role *',
    ligneZone: 'Line / Zone *',
    selectLigneZone: 'Select a line/zone',
    probleme: 'Problem / Situation *',
    problemePlaceholder: 'Describe the problem or current situation...',
    proposition: 'Proposal / Improvement *',
    propositionPlaceholder: 'Your improvement proposal...',
    photo: 'Photo (optional)',
    photoLabel: '📎 Choose an image',
    photoHint: 'Accepted formats: JPG, PNG, GIF (max 5 MB)',
    submit: 'Submit proposal',
    reset: 'Reset',
    thankYou: 'Thank you for your proposal!',
    thankYouText: 'Your contribution is valuable for our continuous improvement.',
    newProposal: '📝 New proposal',
    navHome: '🏠 Home',
    navAdmin: '🔐 Admin',
    submitting: 'Sending...',
    errorSaving: 'Error saving. Please try again.',
  },
  ar: {
    title: '📋 اقتراح تحسين',
    subtitle: 'قدّم أفكارك للمساهمة في التحسين المستمر',
    date: 'التاريخ *',
    nom: 'الاسم الأخير *',
    prenom: 'الاسم الأول *',
    service: 'القسم *',
    selectService: 'اختر القسم',
    fonction: 'الوظيفة *',
    ligneZone: 'الخط / المنطقة *',
    selectLigneZone: 'اختر خط/منطقة',
    probleme: 'المشكلة / الوضع *',
    problemePlaceholder: 'صف المشكلة أو الوضع الحالي...',
    proposition: 'الاقتراح / التحسين *',
    propositionPlaceholder: 'اقتراحك للتحسين...',
    photo: 'صورة (اختياري)',
    photoLabel: '📎 اختر صورة',
    photoHint: 'الصيغ المقبولة: JPG, PNG, GIF (حد أقصى 5 ميجابايت)',
    submit: 'إرسال الاقتراح',
    reset: 'إعادة تعيين',
    thankYou: 'شكراً لاقتراحك!',
    thankYouText: 'مساهمتك ثمينة لتحسين مؤسستنا.',
    newProposal: '📝 اقتراح جديد',
    navHome: '🏠 الرئيسية',
    navAdmin: '🔐 المشرف',
    submitting: 'جاري الإرسال...',
    errorSaving: 'خطأ في الحفظ. يرجى المحاولة مرة أخرى.',
  }
};

// -------- Protected Route --------
function ProtectedRoute({ children }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" />;
  return children;
}

// -------- Main Proposal Form --------
function ProposalForm({ lang, setLang }) {
  const t = translations[lang];
  const [formData, setFormData] = useState({
    date: '', nom: '', prenom: '', service: '', fonction: '',
    ligneZone: '', problemeSituation: '', proposition: '', photo: null
  });
  const [submitted, setSubmitted] = useState(false);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const today = new Date().toISOString().split('T')[0];

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setFormData(prev => ({ ...prev, photo: file }));
      const reader = new FileReader();
      reader.onloadend = () => setPhotoPreview(reader.result);
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      let photoBase64 = null;
      if (formData.photo) {
        const file = formData.photo;
        const base64 = await new Promise((resolve) => {
          const r = new FileReader();
          r.onloadend = () => resolve(r.result);
          r.readAsDataURL(file);
        });
        photoBase64 = base64;
      }
      const dataToSave = {
        date: formData.date || today,
        nom: formData.nom,
        prenom: formData.prenom,
        service: formData.service,
        fonction: formData.fonction,
        ligneZone: formData.ligneZone,
        problemeSituation: formData.problemeSituation,
        proposition: formData.proposition,
        photoBase64,
        createdAt: new Date().toISOString(),
      };
      await addDoc(collection(db, 'proposals'), dataToSave);
      setSubmitted(true);
      toast.success('Proposition envoyée avec succès !');
    } catch (err) {
      console.error(err);
      setError(t.errorSaving);
      toast.error(t.errorSaving);
    }
    setSaving(false);
  };

  const handleReset = () => {
    setSubmitted(false);
    setFormData({
      date: '', nom: '', prenom: '', service: '', fonction: '',
      ligneZone: '', problemeSituation: '', proposition: '', photo: null
    });
    setPhotoPreview(null);
    const input = document.getElementById('photo');
    if (input) input.value = '';
  };

  if (submitted) {
    return (
      <div className="card">
        <div className="thank-you">
          <div className="thank-you-icon">🙏</div>
          <h2>{t.thankYou}</h2>
          <p>{t.thankYouText}</p>
          <button onClick={handleReset} className="btn-new-proposal">{t.newProposal}</button>
        </div>
      </div>
    );
  }

  return (
    <div className="card">
      <div className="card-header">
        <div>
          <h1>{t.title}</h1>
          <p className="subtitle">{t.subtitle}</p>
        </div>
        <div className="lang-switcher">
          <button onClick={() => setLang('fr')} className={lang === 'fr' ? 'active' : ''}>🇫🇷</button>
          <button onClick={() => setLang('en')} className={lang === 'en' ? 'active' : ''}>🇬🇧</button>
          <button onClick={() => setLang('ar')} className={lang === 'ar' ? 'active' : ''}>🇸🇦</button>
        </div>
      </div>

      {error && <div className="form-error">{error}</div>}

      <form onSubmit={handleSubmit} className="form">
        <div className="form-grid">
          {/* Date */}
          <div className="form-group">
            <label htmlFor="date">{t.date}</label>
            <input type="date" id="date" name="date" value={formData.date || today} onChange={handleChange} required />
          </div>

          {/* Nom */}
          <div className="form-group">
            <label htmlFor="nom">{t.nom}</label>
            <input type="text" id="nom" name="nom" placeholder={t.nom.replace('*','').trim()} value={formData.nom} onChange={handleChange} required />
          </div>

          {/* Prénom */}
          <div className="form-group">
            <label htmlFor="prenom">{t.prenom}</label>
            <input type="text" id="prenom" name="prenom" placeholder={t.prenom.replace('*','').trim()} value={formData.prenom} onChange={handleChange} required />
          </div>

          {/* Service (select) */}
          <div className="form-group">
            <label htmlFor="service">{t.service}</label>
            <select id="service" name="service" value={formData.service} onChange={handleChange} required>
              <option value="">-- {t.selectService} --</option>
              {SERVICE_OPTIONS.map(opt => (
                <option key={opt} value={opt}>{opt}</option>
              ))}
            </select>
          </div>

          {/* Fonction */}
          <div className="form-group">
            <label htmlFor="fonction">{t.fonction}</label>
            <input type="text" id="fonction" name="fonction" placeholder={t.fonction.replace('*','').trim()} value={formData.fonction} onChange={handleChange} required />
          </div>

          {/* Ligne / Zone (select) */}
          <div className="form-group">
            <label htmlFor="ligneZone">{t.ligneZone}</label>
            <select id="ligneZone" name="ligneZone" value={formData.ligneZone} onChange={handleChange} required>
              <option value="">-- {t.selectLigneZone} --</option>
              {LIGNE_ZONE_OPTIONS.map(opt => (
                <option key={opt} value={opt}>{opt}</option>
              ))}
            </select>
          </div>

          {/* Problème */}
          <div className="form-group full-width">
            <label htmlFor="problemeSituation">{t.probleme}</label>
            <textarea id="problemeSituation" name="problemeSituation" rows="3" placeholder={t.problemePlaceholder} value={formData.problemeSituation} onChange={handleChange} required />
          </div>

          {/* Proposition */}
          <div className="form-group full-width">
            <label htmlFor="proposition">{t.proposition}</label>
            <textarea id="proposition" name="proposition" rows="4" placeholder={t.propositionPlaceholder} value={formData.proposition} onChange={handleChange} required />
          </div>

          {/* Photo */}
          <div className="form-group full-width">
            <label htmlFor="photo">{t.photo}</label>
            <div className="photo-upload">
              <input type="file" id="photo" name="photo" accept="image/*" onChange={handleFileChange} className="file-input" />
              <label htmlFor="photo" className="file-label">{t.photoLabel}</label>
              {photoPreview && (
                <div className="photo-preview">
                  <img src={photoPreview} alt="Aperçu" />
                  <button type="button" className="remove-photo" onClick={() => {
                    setPhotoPreview(null);
                    setFormData(prev => ({ ...prev, photo: null }));
                    document.getElementById('photo').value = '';
                  }}>✕</button>
                </div>
              )}
            </div>
            <small>{t.photoHint}</small>
          </div>
        </div>

        <div className="form-actions">
          <button type="submit" className="btn-submit" disabled={saving}>{saving ? t.submitting : t.submit}</button>
          <button type="reset" className="btn-reset" onClick={handleReset}>{t.reset}</button>
        </div>
      </form>
    </div>
  );
}

// -------- Main App --------
function AppContent() {
  const [lang, setLang] = useState('fr');
  const { darkMode } = useTheme();

  return (
    <div className={darkMode ? 'dark' : ''}>
      <Toaster position="top-right" toastOptions={{ duration: 4000 }} />
      <div className="app-container">
        <nav className="main-nav">
          <div className="nav-logo">
          <img src="/logo.png" alt="Logo" className="logo-image" />
          </div>
          <Link to="/" className="nav-link">🏠 {translations[lang].navHome}</Link>
          <Link to="/login" className="nav-link">🔐 {translations[lang].navAdmin}</Link>
          <DarkModeToggle />
        </nav>
        <ErrorBoundary>
          <Routes>
            <Route path="/" element={<ProposalForm lang={lang} setLang={setLang} />} />
            <Route path="/login" element={<Login />} />
            <Route path="/admin" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
          </Routes>
        </ErrorBoundary>
      </div>
    </div>
  );
}

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;