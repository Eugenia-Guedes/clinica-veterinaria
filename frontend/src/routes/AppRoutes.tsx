
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from 'react-router-dom';

import MainLayout from '../layouts/MainLayout';
import RotaProtegida from '../components/RotaProtegida';

import Dashboard from '../pages/Dashboard';
import Usuarios from '../pages/Usuarios';
import Pets from '../pages/Pets';
import Veterinarios from '../pages/Veterinarios';
import Disponibilidade from '../pages/Disponibilidade';
import Consultas from '../pages/Consultas';
import Login from '../pages/Login';
import Cadastro from '../pages/Cadastro';
import Perfil from '../pages/Perfil';

export default function AppRoutes() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/cadastro" element={<Cadastro />} />

        <Route element={<RotaProtegida />}>
          <Route path="/" element={<MainLayout />}>
            <Route index element={<Dashboard />} />

            <Route
              path="usuarios"
              element={<Usuarios />}
            />

            <Route
              path="perfil"
              element={<Perfil />}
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
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
