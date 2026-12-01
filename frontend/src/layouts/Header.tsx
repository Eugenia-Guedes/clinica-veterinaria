
import {
  AppBar,
  Toolbar,
  Typography,
  Box,
  Avatar,
  Stack,
} from '@mui/material';

import { NavLink } from 'react-router-dom';

import useAuth from '../hooks/useAuth';

export default function Header() {
  const { usuario } = useAuth();
  const inicial = usuario?.nome.trim().charAt(0).toUpperCase() || 'U';

  return (
    <AppBar
      position="static"
      elevation={0}
      sx={{
        backgroundColor: 'background.paper',
        color: 'text.primary',
        borderBottom: '1px solid #E2E8F0',
      }}
    >
      <Toolbar
        sx={{
          minHeight: 72,
          justifyContent: 'space-between',
          px: 3,
        }}
      >
        <Box>
          <Typography variant="h6">
            Clínica Veterinária
          </Typography>

          <Typography
            variant="caption"
            color="text.secondary"
          >
            Sistema de gerenciamento veterinário
          </Typography>
        </Box>

        <Stack
          direction="row"
          spacing={2}
          sx={{ alignItems: 'center' }}
          >
          <Box sx={{ textAlign: 'right' }}>
            
            <Typography
              variant="body2"
              sx={{ fontWeight: 600 }}
              >
              {usuario?.nome ?? 'Usuário'}
            </Typography>

            <Typography
              variant="caption"
              color="text.secondary"
            >
              {usuario?.email ?? 'Minha conta'}
            </Typography>
          </Box>

          <Avatar
            component={NavLink}
            to="/perfil"
            sx={{
              bgcolor: 'primary.main',
              color: '#FFFFFF',
              width: 42,
              height: 42,
            }}
          >
            {inicial}
          </Avatar>
        </Stack>
      </Toolbar>
    </AppBar>
  );
}
