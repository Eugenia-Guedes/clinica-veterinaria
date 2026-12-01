import { useContext } from 'react';
import { AuthContext } from '../contexts/authContext';

export default function useAuth() {
  const contexto = useContext(AuthContext);

  if (!contexto) {
    throw new Error('useAuth precisa ficar dentro do AuthProvider');
  }

  return contexto;
}
