import { useState } from 'react'
import App from './App'
import Login from './Login'

export default function Root() {
  const [autenticado, setAutenticado] = useState(
    () =>
      Boolean(localStorage.getItem('access_token')) &&
      localStorage.getItem('usuario_perfil') === 'admin',
  )

  return autenticado ? (
    <App />
  ) : (
    <Login onAuthenticated={() => setAutenticado(true)} />
  )
}
