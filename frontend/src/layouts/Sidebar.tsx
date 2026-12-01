
import {
  Box,
  Drawer,
  Typography,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Divider,
  Stack,
} from '@mui/material';

import PetsIcon from '@mui/icons-material/Pets';
import DashboardIcon from '@mui/icons-material/Dashboard';
import PeopleIcon from '@mui/icons-material/People';
import MedicalServicesIcon from '@mui/icons-material/MedicalServices';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import LogoutIcon from '@mui/icons-material/Logout';

import { NavLink } from 'react-router-dom';

import useAuth from '../hooks/useAuth';

export const drawerWidth = 250;

const menuItems = [
  {
    label: 'Dashboard',
    path: '/',
    icon: <DashboardIcon />,
  },
  {
    label: 'Usuários',
    path: '/usuarios',
    icon: <PeopleIcon />,
  },
  {
    label: 'Pets',
    path: '/pets',
    icon: <PetsIcon />,
  },
  {
    label: 'Veterinários',
    path: '/veterinarios',
    icon: <MedicalServicesIcon />,
  },
  {
    label: 'Disponibilidade',
    path: '/disponibilidade',
    icon: <AccessTimeIcon />,
  },
  {
    label: 'Consultas',
    path: '/consultas',
    icon: <CalendarMonthIcon />,
  },
];

export default function Sidebar() {
  const { sair } = useAuth();

  return (
    <Drawer
      variant="permanent"
      sx={{
        width: drawerWidth,
        flexShrink: 0,

        '& .MuiDrawer-paper': {
          width: drawerWidth,
          boxSizing: 'border-box',
          backgroundColor: 'primary.main',
          color: '#FFFFFF',
          border: 'none',
        },
      }}
    >
      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          height: '100%',
        }}
      >
        <Stack
          direction="row"
          spacing={2}
          sx={{
           p: 3,
           alignItems: 'center',
         }}
        >
          <PetsIcon sx={{ fontSize: 36 }} />

          <Box>
            <Typography variant="h6">
              Clínica Vet
            </Typography>

            <Typography
              variant="caption"
              sx={{ opacity: 0.8 }}
            >
              Sistema de gestão
            </Typography>
          </Box>
        </Stack>

        <Divider
          sx={{ borderColor: 'rgba(255,255,255,0.2)' }}
        />

        <Typography
          variant="caption"
          sx={{
            px: 3,
            pt: 3,
            pb: 1,
            opacity: 0.7,
            fontWeight: 600,
          }}
        >
          MENU PRINCIPAL
        </Typography>

        <List sx={{ px: 1 }}>
          {menuItems.map((item) => (
            <ListItemButton
              key={item.path}
              component={NavLink}
              to={item.path}
              end={item.path === '/'}
              sx={{
                borderRadius: 2,
                mb: 0.5,
                py: 1.3,
                color: '#FFFFFF',

                '&:hover': {
                  backgroundColor: 'rgba(255,255,255,0.1)',
                },

                '&.active': {
                  backgroundColor: 'rgba(255,255,255,0.2)',
                },
              }}
            >
              <ListItemIcon
                sx={{
                  color: 'inherit',
                  minWidth: 42,
                }}
              >
                {item.icon}
              </ListItemIcon>

              <ListItemText primary={item.label} />
            </ListItemButton>
          ))}
        </List>

        <Box sx={{ flexGrow: 1 }} />

        <Divider
          sx={{ borderColor: 'rgba(255,255,255,0.2)' }}
        />

        <List sx={{ px: 1 }}>
          <ListItemButton
            onClick={sair}
            sx={{
              borderRadius: 2,
              color: '#FFFFFF',

              '&:hover': {
                backgroundColor: 'rgba(255,255,255,0.1)',
              },
            }}
          >
            <ListItemIcon sx={{ color: '#FFFFFF' }}>
              <LogoutIcon />
            </ListItemIcon>

            <ListItemText primary="Sair" />
          </ListItemButton>
        </List>

        <Typography
           variant="caption"
            sx={{
             p: 2,
             opacity: 0.7,
              textAlign: 'center',
            }}
          >
          Projeto acadêmico — UNIESP
        </Typography>
      </Box>
    </Drawer>
  );
}
