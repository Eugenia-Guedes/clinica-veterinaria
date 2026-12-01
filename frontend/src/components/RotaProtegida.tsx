import { Navigate, Outlet, useLocation } from 'react-router-dom';
import useAuth from '../hooks/useAuth';

export default function RotaProtegida() {
  const { estaLogado } = useAuth();
  const local = useLocation();

  // guarda a página que a pessoa queria, pra voltar nela depois do login
  if (!estaLogado) {
    return <Navigate to="/login" replace state={{ de: local.pathname }} />;
  }

  return <Outlet />;
}
