import { useState } from "react";
import {
  Dashboard,
  Group,
  PersonAdd,
  Menu as MenuIcon,
  Close as CloseIcon,
  Logout as LogoutIcon,
} from "@mui/icons-material";

import {
  Box,
  Divider,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Typography,
  AppBar,
  Toolbar,
  IconButton,
  Drawer,
  Stack,
  Chip,
} from "@mui/material";
import Inventory2 from "@mui/icons-material/Inventory2";
import BusinessIcon from "@mui/icons-material/Business";
import WarehouseIcon from "@mui/icons-material/Warehouse";
import DirectionsCarIcon from "@mui/icons-material/DirectionsCar";
import BusinessCenterIcon from "@mui/icons-material/BusinessCenter";
import MoveToInboxIcon from "@mui/icons-material/MoveToInbox";
import ReceiptLongIcon from "@mui/icons-material/ReceiptLong";
import LocalShippingIcon from "@mui/icons-material/LocalShipping";
import AssessmentIcon from "@mui/icons-material/Assessment";

import { useLocation, Link, useNavigate } from "react-router-dom";

const navItems = [
  { path: "/dashboard", label: "Dashboard", Icon: Dashboard },
  { path: "/users", label: "Users", Icon: Group },
  
  { path: "/items", label: "Items", Icon: Inventory2 },
  { path: "/dpcs", label: "Dpc's", Icon: BusinessIcon },
  { path: "/warehouses", label: "Warehouses", Icon: WarehouseIcon },
  { path: "/vehicles", label: "Vehicles", Icon: DirectionsCarIcon },
  { path: "/customer-vendor", label: "Customer/Vendor", Icon: BusinessCenterIcon },
  { path: "/legal-entity", label: "Legal Entity", Icon: BusinessIcon },
  { path: "/inwards", label: "Inward", Icon: MoveToInboxIcon },
  { path: "/inward-list", label: "Inward List", Icon: ReceiptLongIcon },
  { path: "/outwards", label: "Outward", Icon: LocalShippingIcon },
  { path: "/outward-list", label: "Outward List", Icon: ReceiptLongIcon },
  { path: "/monthly-report", label: "Monthly Report", Icon: AssessmentIcon },
];

export default function Sidebar() {
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    localStorage.removeItem("token");
    navigate("/");
  };

  const currentNav = navItems.find((item) => item.path === location.pathname);
  const currentLabel = currentNav?.label || "UMS";

  const itemSx = (active) => ({
    mx: 1.5,
    my: 0.4,
    px: 2,
    py: 1,
    borderRadius: "10px",
    color: active ? "#FFFFFF !important" : "rgba(255,255,255,0.85) !important",
    bgcolor: active ? "#2563EB !important" : "transparent",
    "&:hover": {
      bgcolor: active ? "#1D4ED8 !important" : "rgba(255,255,255,0.08) !important",
    },
  });

  const iconSx = (active) => ({
    color: active ? "#FFFFFF !important" : "rgba(255,255,255,0.85) !important",
    minWidth: 36,
  });

  const renderNavList = (onItemClick) => (
    <>
      <List
        sx={{
          flex: 1,
          py: 1,
          overflowY: "auto",
        }}
      >
        {navItems.map(({ path, label, Icon }) => {
          const active = location.pathname === path;
          return (
            <ListItemButton
              key={path}
              component={Link}
              to={path}
              selected={active}
              onClick={onItemClick}
              sx={itemSx(active)}
            >
              <ListItemIcon sx={iconSx(active)}>
                <Icon fontSize="small" sx={{ color: "inherit" }} />
              </ListItemIcon>
              <ListItemText
                primary={label}
                primaryTypographyProps={{
                  fontSize: 14,
                  fontWeight: active ? 700 : 500,
                  color: "inherit",
                }}
              />
            </ListItemButton>
          );
        })}
      </List>
    </>
  );

  return (
    <>
      {/* ==========================================================
          1. MOBILE TOP APP BAR & SLIDE-OUT DRAWER (< md)
      =========================================================== */}
      <Box sx={{ display: { xs: "block", md: "none" }, width: "100%", position: "sticky", top: 0, zIndex: 1100 }}>
        <AppBar
          position="static"
          elevation={0}
          sx={{
            bgcolor: "#0F172A",
            borderBottom: "1px solid rgba(255,255,255,0.12)",
          }}
        >
          <Toolbar
            sx={{
              justifyContent: "space-between",
              px: { xs: 1.5, sm: 2 },
              minHeight: "56px !important",
            }}
          >
            <Stack direction="row" alignItems="center" spacing={1.5}>
              <IconButton
                color="inherit"
                edge="start"
                onClick={() => setMobileOpen(true)}
                sx={{
                  p: 0.8,
                  bgcolor: "rgba(255,255,255,0.08)",
                  borderRadius: "10px",
                  "&:hover": { bgcolor: "rgba(255,255,255,0.15)" },
                }}
              >
                <MenuIcon fontSize="small" />
              </IconButton>

              <Typography
                sx={{
                  fontSize: 18,
                  fontWeight: 800,
                  letterSpacing: "0.5px",
                  color: "#fff",
                }}
              >
                UMS
              </Typography>

              <Chip
                label={currentLabel}
                size="small"
                sx={{
                  bgcolor: "rgba(255,255,255,0.12)",
                  color: "#fff",
                  fontWeight: 600,
                  fontSize: "0.75rem",
                  height: 24,
                  border: "1px solid rgba(255,255,255,0.18)",
                }}
              />
            </Stack>
          </Toolbar>
        </AppBar>

        {/* Mobile Drawer */}
        <Drawer
          anchor="left"
          open={mobileOpen}
          onClose={() => setMobileOpen(false)}
          ModalProps={{ keepMounted: true }}
          sx={{
            display: { xs: "block", md: "none" },
            zIndex: 1400,
            "& .MuiDrawer-paper": {
              width: 280,
              bgcolor: "#0F172A !important",
              color: "#FFFFFF !important",
              boxSizing: "border-box",
              backgroundImage: "none !important",
              borderRight: "1px solid rgba(255,255,255,0.12)",
            },
          }}
          slotProps={{
            paper: {
              sx: {
                width: 280,
                bgcolor: "#0F172A !important",
                color: "#FFFFFF !important",
                boxSizing: "border-box",
                backgroundImage: "none !important",
                borderRight: "1px solid rgba(255,255,255,0.12)",
              },
            },
          }}
        >
          <Box
            sx={{
              width: "100%",
              height: "100%",
              bgcolor: "#0F172A",
              color: "#FFFFFF",
              display: "flex",
              flexDirection: "column",
            }}
          >
            <Box
              sx={{
                p: 2,
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <Typography
                sx={{
                  fontSize: 20,
                  fontWeight: 800,
                  letterSpacing: "0.5px",
                  color: "#FFFFFF",
                }}
              >
                UMS
              </Typography>
              <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                <IconButton
                  onClick={() => {
                    handleLogout();
                    setMobileOpen(false);
                  }}
                  sx={{
                    color: "rgba(255,255,255,0.75)",
                    "&:hover": { color: "#FFFFFF", bgcolor: "rgba(255,255,255,0.08)" },
                  }}
                  aria-label="logout"
                  title="Logout"
                >
                  <LogoutIcon fontSize="small" />
                </IconButton>
                <IconButton
                  onClick={() => setMobileOpen(false)}
                  sx={{
                    color: "rgba(255,255,255,0.7)",
                    "&:hover": { color: "#FFFFFF" },
                  }}
                >
                  <CloseIcon fontSize="small" />
                </IconButton>
              </Box>
            </Box>

            <Divider sx={{ borderColor: "rgba(255,255,255,0.12)" }} />

            {renderNavList(() => setMobileOpen(false))}
          </Box>
        </Drawer>
      </Box>

      {/* ==========================================================
          2. DESKTOP PERMANENT SIDEBAR (>= md)
      =========================================================== */}
      <Box
        sx={{
          width: 240,
          flexShrink: 0,
          bgcolor: "#0F172A",
          color: "#fff",
          minHeight: "100vh",
          position: "sticky",
          top: 0,
          alignSelf: "flex-start",
          display: { xs: "none", md: "flex" },
          flexDirection: "column",
        }}
      >
        <Box
          sx={{
            px: 3,
            py: 1.5,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <Typography
            sx={{
              fontSize: 22,
              fontWeight: 700,
              letterSpacing: "0.5px",
            }}
          >
            UMS
          </Typography>
          <IconButton
            onClick={handleLogout}
            sx={{
              color: "rgba(255,255,255,0.75)",
              "&:hover": { color: "#FFFFFF", bgcolor: "rgba(255,255,255,0.08)" },
            }}
            aria-label="logout"
            title="Logout"
          >
            <LogoutIcon fontSize="small" />
          </IconButton>
        </Box>

        <Divider sx={{ borderColor: "rgba(255,255,255,0.12)" }} />

        {renderNavList(undefined)}
      </Box>
    </>
  );
}