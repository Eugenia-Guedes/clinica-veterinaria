
import {
  AppBar,
  Toolbar,
  Typography,
  Box,
  Avatar,
  Stack,
} from '@mui/material';

export default function Header() {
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
              Usuário
            </Typography>

            <Typography
              variant="caption"
              color="text.secondary"
            >
              Minha conta
            </Typography>
          </Box>

          <Avatar
            sx={{
              bgcolor: 'primary.main',
              color: '#FFFFFF',
              width: 42,
              height: 42,
            }}
          >
            U
          </Avatar>
        </Stack>
      </Toolbar>
    </AppBar>
  );
}
