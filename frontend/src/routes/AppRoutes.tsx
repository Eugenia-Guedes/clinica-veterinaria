
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from 'react-router-dom';

import MainLayout from '../layouts/MainLayout';

import Dashboard from '../pages/Dashboard';
import Usuarios from '../pages/Usuarios';
import Pets from '../pages/Pets';
import Veterinarios from '../pages/Veterinarios';
import Disponibilidade from '../pages/Disponibilidade';
import Consultas from '../pages/Consultas';

export default function AppRoutes() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<MainLayout />}>
          <Route index element={<Dashboard />} />

          <Route
            path="usuarios"
            element={<Usuarios />}
          />

          <Route
            path="pets"
            element={<Pets />}
          />

          <Route
            path="veterinarios"
            element={<Veterinarios />}
          />

          <Route
            path="disponibilidade"
            element={<Disponibilidade />}
          />

          <Route
            path="consultas"
            element={<Consultas />}
          />

          <Route
            path="*"
            element={<Navigate to="/" replace />}
          />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
