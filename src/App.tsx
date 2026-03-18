import { HashRouter, Routes, Route } from 'react-router-dom';
import { Layout } from '@/components/Layout';
import DashboardOverview from '@/pages/DashboardOverview';
import AdminPage from '@/pages/AdminPage';
import WartungPruefungPage from '@/pages/WartungPruefungPage';
import MitarbeiterverwaltungPage from '@/pages/MitarbeiterverwaltungPage';
import WerkzeugausleihePage from '@/pages/WerkzeugausleihePage';
import WerkzeugkatalogPage from '@/pages/WerkzeugkatalogPage';

export default function App() {
  return (
    <HashRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<DashboardOverview />} />
          <Route path="wartung-&-pruefung" element={<WartungPruefungPage />} />
          <Route path="mitarbeiterverwaltung" element={<MitarbeiterverwaltungPage />} />
          <Route path="werkzeugausleihe" element={<WerkzeugausleihePage />} />
          <Route path="werkzeugkatalog" element={<WerkzeugkatalogPage />} />
          <Route path="admin" element={<AdminPage />} />
        </Route>
      </Routes>
    </HashRouter>
  );
}