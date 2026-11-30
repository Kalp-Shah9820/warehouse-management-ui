import DashboardIcon from '@mui/icons-material/Dashboard';
import GridViewIcon from '@mui/icons-material/GridView';
import GroupIcon from '@mui/icons-material/Group';
import LocalShippingIcon from '@mui/icons-material/LocalShipping';
import LogoutIcon from '@mui/icons-material/Logout';
import MenuIcon from '@mui/icons-material/Menu';
import AppBar from '@mui/material/AppBar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Container from '@mui/material/Container';
import Divider from '@mui/material/Divider';
import Drawer from '@mui/material/Drawer';
import IconButton from '@mui/material/IconButton';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';
import { useState, type ReactNode } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router';
import { useAuth, useUser } from '../auth/AuthContext';
import { can, ROLE_LABELS, type Permission } from '../auth/roles';
import { ErrorBoundary } from '../components/common/ErrorBoundary';
import { ServerWakeBanner } from '../components/common/ServerWakeBanner';

const NAV_ITEMS: { path: string; label: string; icon: ReactNode; permission: Permission }[] = [
  { path: '/', label: 'Warehouse', icon: <GridViewIcon />, permission: 'viewWarehouse' },
  { path: '/shuttle', label: 'Shuttle', icon: <LocalShippingIcon />, permission: 'viewShuttle' },
  { path: '/dashboard', label: 'Dashboard', icon: <DashboardIcon />, permission: 'viewDashboard' },
  { path: '/users', label: 'Users', icon: <GroupIcon />, permission: 'manageUsers' },
];

/** The frame around every page: title bar, navigation for the user's role, and the page. */
export function AppShell() {
  const user = useUser();
  const { logout } = useAuth();
  const { pathname } = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const closeDrawer = () => setDrawerOpen(false);
  const items = NAV_ITEMS.filter((item) => can(user.role, item.permission));

  const onLogout = () => {
    setIsLoggingOut(true);
    void logout();
  };

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <AppBar position="sticky">
        <Toolbar sx={{ gap: 1 }}>
          <IconButton
            aria-label="Open navigation"
            color="inherit"
            edge="start"
            onClick={() => setDrawerOpen(true)}
            sx={{ display: { md: 'none' } }}
          >
            <MenuIcon />
          </IconButton>
          <Typography component="span" noWrap sx={{ fontWeight: 700, fontSize: '1.1rem', mr: 2 }}>
            Warehouse Management
          </Typography>

          {/* Wide screens: links in the title bar. */}
          <Box
            component="nav"
            aria-label="Main"
            sx={{ display: { xs: 'none', md: 'flex' }, gap: 0.5 }}
          >
            {items.map((item) => (
              <Button
                key={item.path}
                component={NavLink}
                to={item.path}
                end
                color="inherit"
                startIcon={item.icon}
                sx={{ '&.active': { bgcolor: 'rgba(255, 255, 255, 0.2)' } }}
              >
                {item.label}
              </Button>
            ))}
          </Box>
          <Box
            sx={{ display: { xs: 'none', md: 'flex' }, ml: 'auto', gap: 2, alignItems: 'center' }}
          >
            <Typography variant="body2">
              {user.username} ({ROLE_LABELS[user.role]})
            </Typography>
            <Button
              color="inherit"
              startIcon={<LogoutIcon />}
              onClick={onLogout}
              disabled={isLoggingOut}
            >
              Log out
            </Button>
          </Box>
        </Toolbar>
      </AppBar>

      {/* Narrow screens: the same links in a drawer. */}
      <Drawer open={drawerOpen} onClose={closeDrawer} sx={{ display: { md: 'none' } }}>
        <Box sx={{ width: 260 }}>
          <Typography sx={{ p: 2 }}>
            Signed in as <strong>{user.username}</strong> ({ROLE_LABELS[user.role]})
          </Typography>
          <Divider />
          <Box component="nav" aria-label="Main">
            <List>
              {items.map((item) => (
                <ListItem key={item.path} disablePadding>
                  <ListItemButton
                    component={NavLink}
                    to={item.path}
                    end
                    onClick={closeDrawer}
                    sx={{ '&.active': { bgcolor: 'action.selected' } }}
                  >
                    <ListItemIcon>{item.icon}</ListItemIcon>
                    <ListItemText primary={item.label} />
                  </ListItemButton>
                </ListItem>
              ))}
            </List>
          </Box>
          <Divider />
          <List>
            <ListItem disablePadding>
              <ListItemButton
                disabled={isLoggingOut}
                onClick={() => {
                  closeDrawer();
                  onLogout();
                }}
              >
                <ListItemIcon>
                  <LogoutIcon />
                </ListItemIcon>
                <ListItemText primary="Log out" />
              </ListItemButton>
            </ListItem>
          </List>
        </Box>
      </Drawer>

      <ServerWakeBanner />
      <Container component="main" maxWidth="xl" sx={{ flexGrow: 1, py: 3 }}>
        {/* A new key per page: opening another page leaves the error behind. */}
        <ErrorBoundary key={pathname}>
          <Outlet />
        </ErrorBoundary>
      </Container>
    </Box>
  );
}
