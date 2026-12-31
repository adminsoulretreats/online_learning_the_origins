
import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";

import {
  AppBar,
  Avatar,
  Box,
  Button,
  Divider,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Toolbar,
  Typography,
  useMediaQuery,
  useTheme,
} from "@mui/material";

import {
  Menu as MenuIcon,
  Close as CloseIcon,
  LogoutOutlined,
  SchoolOutlined,
  MenuBookOutlined,
} from "@mui/icons-material";

import { useAuth } from "../contexts/AuthContext";
import { logoutUser } from "../services/auth.service";

const drawerWidth = 250;

const navigationItems = [
  {
    label: "My Learning",
    path: "/learning",
    icon: <MenuBookOutlined />,
  },
];

const StudentSidebar = ({ onNavigate }) => {
  return (
    <Box
      sx={{
        height: "100%",
        display: "flex",
        flexDirection: "column",
      }}
    >
      <Toolbar>
        <SchoolOutlined color="primary" sx={{ mr: 1 }} />

        <Typography variant="h6" fontWeight={700}>
          My Learning
        </Typography>
      </Toolbar>

      <Divider />

      <List sx={{ px: 1.5, py: 2 }}>
        {navigationItems.map((item) => (
          <ListItemButton
            key={item.path}
            component={NavLink}
            to={item.path}
            end
            onClick={onNavigate}
            sx={{
              borderRadius: 2,
              mb: 0.5,
              py: 1.2,
              "&.active": {
                bgcolor: "action.selected",
                color: "primary.main",
                "& .MuiListItemIcon-root": {
                  color: "primary.main",
                },
              },
            }}
          >
            <ListItemIcon sx={{ minWidth: 40 }}>
              {item.icon}
            </ListItemIcon>

            <ListItemText
              primary={item.label}
              primaryTypographyProps={{
                fontWeight: 500,
              }}
            />
          </ListItemButton>
        ))}
      </List>

      <Box sx={{ flexGrow: 1 }} />

      <Divider />

      <Box sx={{ p: 2 }}>
        <Typography variant="caption" color="text.secondary">
          Online Learning Platform
        </Typography>

        <Typography
          variant="caption"
          display="block"
          color="text.secondary"
        >
          Student Portal
        </Typography>
      </Box>
    </Box>
  );
};

export default function StudentLayout() {
  const theme = useTheme();
  const isDesktop = useMediaQuery(theme.breakpoints.up("md"));

  const navigate = useNavigate();
  const { user } = useAuth();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async () => {
    try {
      setLoggingOut(true);

      await logoutUser();

      navigate("/login", { replace: true });
    } catch (error) {
      console.error("Student logout error:", error);
      setLoggingOut(false);
    }
  };

  return (
    <Box sx={{ display: "flex", minHeight: "100vh" }}>
      <AppBar
        position="fixed"
        color="inherit"
        elevation={1}
        sx={{
          zIndex: theme.zIndex.drawer + 1,
        }}
      >
        <Toolbar sx={{ gap: 2 }}>
          {!isDesktop && (
            <IconButton
              edge="start"
              color="inherit"
              onClick={() => setMobileOpen((previous) => !previous)}
              aria-label="Open navigation"
            >
              {mobileOpen ? <CloseIcon /> : <MenuIcon />}
            </IconButton>
          )}

          <Typography
            variant="h6"
            fontWeight={700}
            noWrap
            sx={{ flexGrow: 1 }}
          >
            Online Learning
          </Typography>

          <Avatar
            sx={{
              width: 34,
              height: 34,
              bgcolor: "primary.main",
              fontSize: 14,
            }}
          >
            {(user?.displayName || user?.email || "S")
              .charAt(0)
              .toUpperCase()}
          </Avatar>

          <Box
            sx={{
              display: { xs: "none", sm: "block" },
              maxWidth: 220,
              overflow: "hidden",
            }}
          >
            <Typography variant="body2" fontWeight={600} noWrap>
              {user?.displayName || "Student"}
            </Typography>

            <Typography variant="caption" color="text.secondary" noWrap>
              {user?.email}
            </Typography>
          </Box>

          <Button
            color="inherit"
            startIcon={<LogoutOutlined />}
            onClick={handleLogout}
            disabled={loggingOut}
            sx={{ ml: 1, whiteSpace: "nowrap" }}
          >
            {loggingOut ? "Signing out..." : "Logout"}
          </Button>
        </Toolbar>
      </AppBar>

      <Drawer
        variant="permanent"
        sx={{
          display: { xs: "none", md: "block" },
          width: drawerWidth,
          flexShrink: 0,
          "& .MuiDrawer-paper": {
            width: drawerWidth,
            boxSizing: "border-box",
          },
        }}
      >
        <StudentSidebar />
      </Drawer>

      <Drawer
        variant="temporary"
        open={mobileOpen && !isDesktop}
        onClose={() => setMobileOpen(false)}
        ModalProps={{
          keepMounted: true,
        }}
        sx={{
          display: { xs: "block", md: "none" },
          "& .MuiDrawer-paper": {
            width: drawerWidth,
            boxSizing: "border-box",
          },
        }}
      >
        <StudentSidebar
          onNavigate={() => setMobileOpen(false)}
        />
      </Drawer>

      <Box
        component="main"
        sx={{
          flexGrow: 1,
          minWidth: 0,
          bgcolor: "background.default",
          p: { xs: 2, sm: 3 },
          width: { md: `calc(100% - ${drawerWidth}px)` },
        }}
      >
        <Toolbar />

        <Outlet />
      </Box>
    </Box>
  );
}
