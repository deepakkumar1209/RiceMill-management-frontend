import {
  Box,
  Card,
  CardContent,
  Typography,
  Grid,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Chip,
  Stack,
  CircularProgress,
  TextField,
  MenuItem,
  InputAdornment,
  Button,
} from "@mui/material";

import AccountBalanceIcon from "@mui/icons-material/AccountBalance";
import ArrowDownwardIcon from "@mui/icons-material/ArrowDownward";
import ArrowUpwardIcon from "@mui/icons-material/ArrowUpward";
import InventoryIcon from "@mui/icons-material/Inventory";
import ShoppingBagIcon from "@mui/icons-material/ShoppingBag";
import PeopleIcon from "@mui/icons-material/People";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import CancelIcon from "@mui/icons-material/Cancel";
import CalendarMonthIcon from "@mui/icons-material/CalendarMonth";
import LogoutIcon from "@mui/icons-material/Logout";

import Sidebar from "../components/Sidebar";
import { useEffect, useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { getUsers } from "../services/userService";
import { getMonthlyReport } from "../services/monthlyReportService";
import { getStockKpis } from "../utils/reportKpis";

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

// Earliest year that appears in the Current Period dropdown.
const PERIOD_START_YEAR = 2020;

// Every month of past years, the months reached this year, and the first
// five months of the upcoming year.
const buildPeriodOptions = () => {
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth();
  const options = [];

  for (let year = PERIOD_START_YEAR; year <= currentYear; year += 1) {
    const lastMonth = year === currentYear ? currentMonth : 11;
    for (let month = 0; month <= lastMonth; month += 1) {
      options.push({
        value: `${year}-${String(month + 1).padStart(2, "0")}`,
        label: `${MONTH_NAMES[month]} ${year}`,
      });
    }
  }

  for (let month = 0; month < 5; month += 1) {
    options.push({
      value: `${currentYear + 1}-${String(month + 1).padStart(2, "0")}`,
      label: `${MONTH_NAMES[month]} ${currentYear + 1}`,
    });
  }

  return options;
};

export default function DashboardPage() {
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem("token");
    navigate("/");
  };

  const [stats, setStats] = useState({
    total: 0,
    active: 0,
    inactive: 0,
  });

  const [report, setReport] = useState(null);
  const [loadingReport, setLoadingReport] = useState(true);

  // Selected period in YYYY-MM format (defaults to the current month)
  const [selectedPeriod, setSelectedPeriod] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  });

  const periodOptions = useMemo(() => buildPeriodOptions(), []);

  useEffect(() => {
    const role = localStorage.getItem("role");

    if (role !== "SUPER_ADMIN") {
      navigate("/user-home");
      return;
    }

    let isMounted = true;

    // Load users
    getUsers()
      .then((data) => {
        if (!isMounted || !Array.isArray(data)) return;
        const total = data.length;
        const active = data.filter(
          (u) => (u.status || "").toLowerCase() === "active"
        ).length;
        const inactive = total - active;

        setStats({
          total,
          active,
          inactive,
        });
      })
      .catch((error) => {
        console.log("Error loading users:", error);
      });

    return () => {
      isMounted = false;
    };
  }, [navigate]);

  // Load inventory stats for the selected period
  useEffect(() => {
    let isMounted = true;

    const [year, month] = selectedPeriod.split("-").map(Number);
    const lastDay = new Date(year, month, 0).getDate();
    const fromDate = `${selectedPeriod}-01`;
    const toDate = `${selectedPeriod}-${String(lastDay).padStart(2, "0")}`;

    setLoadingReport(true);
    setReport(null);

    getMonthlyReport(fromDate, toDate)
      .then((data) => {
        if (!isMounted) return;
        setReport(data);
      })
      .catch((err) => {
        console.log("Error loading inventory stats:", err);
      })
      .finally(() => {
        if (isMounted) setLoadingReport(false);
      });

    return () => {
      isMounted = false;
    };
  }, [selectedPeriod]);

  // KPI totals derived from real backend report rows
  const kpis = useMemo(() => getStockKpis(report), [report]);

  // Rice due at 68% outturn on the closing balance
  const closingRiceDue = useMemo(
    () => ((Number(kpis.closingWeight) || 0) * 68) / 100,
    [kpis.closingWeight]
  );

  // Derive UI display Net Weight per row without altering backend calculations
  const breakdownRows = useMemo(() => {
    if (!report || !Array.isArray(report.breakdown)) return [];

    const ricePaddyDeductionByVariety = new Map();
    report.breakdown.forEach((r) => {
      if ((r.item || "").toUpperCase() === "BOILED RICE") {
        const v = r.variety || "A";
        const deduction = Number(r.paddyEquivalent) || Number(r.outwardWeight) || 0;
        ricePaddyDeductionByVariety.set(v, (ricePaddyDeductionByVariety.get(v) || 0) + deduction);
      }
    });

    return report.breakdown.map((row) => {
      const itemName = (row.item || "").toUpperCase();
      const v = row.variety || "A";
      const actualOutward = Number(row.rawOutwardWeight ?? row.outwardWeight) || 0;

      let displayNetWeight = Number(row.closingWeight) || 0;
      if (itemName === "RAW PADDY") {
        const riceDeduction = ricePaddyDeductionByVariety.get(v) || 0;
        displayNetWeight = Number(((Number(row.closingWeight) || 0) - riceDeduction).toFixed(2));
      } else if (itemName === "BOILED RICE") {
        displayNetWeight = Number(
          ((Number(row.openingWeight) || 0) + (Number(row.inwardWeight) || 0) - actualOutward).toFixed(2)
        );
      }

      return {
        ...row,
        displayNetWeight,
      };
    });
  }, [report]);

  // Totals for the Item & Bag Breakdown Table
  const tableTotals = useMemo(() => {
    if (!report || !Array.isArray(report.breakdown)) {
      return {
        inwardWeight: 0,
        outwardWeight: 0,
        closingWeight: 0,
        nbg: 0,
        onb: 0,
        ssg: 0,
        swp: 0,
        usb: 0,
        totalBags: 0,
      };
    }

    return report.breakdown.reduce(
      (acc, row) => ({
        inwardWeight: acc.inwardWeight + (Number(row.inwardWeight) || 0),
        outwardWeight:
          acc.outwardWeight + (Number(row.rawOutwardWeight ?? row.outwardWeight) || 0),
        closingWeight: acc.closingWeight + (Number(row.closingWeight) || 0),
        nbg: acc.nbg + (Number(row.nbg) || 0),
        onb: acc.onb + (Number(row.onb) || 0),
        ssg: acc.ssg + (Number(row.ssg) || 0),
        swp: acc.swp + (Number(row.swp) || 0),
        usb: acc.usb + (Number(row.usb) || 0),
        totalBags: acc.totalBags + (Number(row.totalBags ?? row.closingBags) || 0),
      }),
      {
        inwardWeight: 0,
        outwardWeight: 0,
        closingWeight: 0,
        nbg: 0,
        onb: 0,
        ssg: 0,
        swp: 0,
        usb: 0,
        totalBags: 0,
      }
    );
  }, [report]);

  return (
    <Box sx={{ display: "flex", flexDirection: { xs: "column", md: "row" }, bgcolor: "#F9FAFB", minHeight: "100vh" }}>
      <Sidebar />

      <Box
        sx={{
          flex: 1,
          minWidth: 0,
          width: "100%",
          p: { xs: 2, sm: 3, md: 4 },
          maxWidth: "1600px",
          margin: "0 auto",
          boxSizing: "border-box",
        }}
      >
        {/* ========================================================
            HEADER & LIVE PERIOD BADGE
        ========================================================= */}
        <Box
          sx={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: { xs: "flex-start", sm: "center" },
            flexDirection: { xs: "column", sm: "row" },
            flexWrap: "wrap",
            gap: 2,
            mb: 4,
          }}
        >
          <Box>
            <Typography
              variant="h4"
              fontWeight={800}
              color="#111827"
              sx={{ fontSize: { xs: "1.65rem", sm: "2rem", md: "2.125rem" } }}
            >
              Dashboard
            </Typography>
            <Typography color="text.secondary" mt={0.5} fontSize="0.95rem">
              Real-time mill inventory overview, live stock weights, and gunny bag movements.
            </Typography>
          </Box>

          <Stack
            direction="row"
            spacing={1.5}
            alignItems="center"
            flexWrap="wrap"
            justifyContent="flex-end"
          >
            <TextField
              select
              size="small"
              label="Current Period"
              value={selectedPeriod}
              onChange={(e) => setSelectedPeriod(e.target.value)}
              sx={{
                minWidth: 240,
                "& .MuiOutlinedInput-root": {
                  borderRadius: "14px",
                  bgcolor: "#EFF6FF",
                  transition: "background-color 0.2s ease, box-shadow 0.2s ease",
                  "& fieldset": { borderColor: "#BFDBFE" },
                  "&:hover": { bgcolor: "#F5F9FF" },
                  "&:hover fieldset": { borderColor: "#93C5FD" },
                  "&.Mui-focused": {
                    bgcolor: "#FFFFFF",
                    boxShadow: "0 0 0 4px rgba(37, 99, 235, 0.10)",
                  },
                  "&.Mui-focused fieldset": { borderColor: "#2563EB" },
                },
                "& .MuiInputLabel-root": {
                  color: "#1E40AF",
                  fontWeight: 700,
                  bgcolor: "#F9FAFB",
                  px: 0.5,
                },
                "& .MuiInputLabel-root.Mui-focused": {
                  color: "#1E40AF",
                },
                "& .MuiSelect-select": {
                  fontWeight: 700,
                  color: "#1E40AF",
                  py: 1.25,
                },
                "& .MuiSelect-icon": {
                  color: "#1E40AF",
                  transition: "transform 0.2s ease",
                },
                "& .MuiSelect-iconOpen": {
                  transform: "rotate(180deg)",
                },
              }}
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position="start">
                      <CalendarMonthIcon sx={{ fontSize: 20, color: "#1E40AF" }} />
                    </InputAdornment>
                  ),
                },
                select: {
                  MenuProps: {
                    PaperProps: {
                      sx: {
                        mt: 0.75,
                        maxHeight: 360,
                        minWidth: 240,
                        borderRadius: "14px",
                        border: "1px solid #DBEAFE",
                        boxShadow: "0 16px 40px rgba(30, 64, 175, 0.16)",
                        overflow: "hidden",
                        "& .MuiList-root": {
                          py: 0.75,
                          px: 0.75,
                        },
                      },
                    },
                  },
                },
              }}
            >
              {periodOptions.map((option) => (
                <MenuItem
                  key={option.value}
                  value={option.value}
                  sx={{
                    minHeight: 38,
                    mx: 0.5,
                    my: 0.25,
                    px: 1.5,
                    borderRadius: "9px",
                    fontWeight: 600,
                    fontSize: "0.9rem",
                    color: "#334155",
                    transition: "background-color 0.15s ease, color 0.15s ease",
                    "&:hover": {
                      bgcolor: "#EFF6FF",
                      color: "#1E40AF",
                    },
                    "&.Mui-selected": {
                      bgcolor: "#DBEAFE",
                      color: "#1E40AF",
                      fontWeight: 800,
                    },
                    "&.Mui-selected:hover": {
                      bgcolor: "#BFDBFE",
                    },
                  }}
                >
                  {option.label}
                </MenuItem>
              ))}
            </TextField>

            <Button
              onClick={handleLogout}
              startIcon={<LogoutIcon />}
              sx={{
                flexShrink: 0,
                height: 40,
                px: 2,
                borderRadius: "10px",
                textTransform: "none",
                fontSize: "0.9rem",
                fontWeight: 700,
                color: "#B91C1C",
                bgcolor: "rgba(239,68,68,0.1)",
                border: "1px solid rgba(239,68,68,0.25)",
                "&:hover": { bgcolor: "rgba(239,68,68,0.2)" },
              }}
            >
              Logout
            </Button>
          </Stack>
        </Box>

        {/* ========================================================
            1. USER STATS (Compact & Elegant Top Row)
        ========================================================= */}
        <Grid container spacing={2.5} sx={{ mb: 4 }}>
          <Grid size={{ xs: 12, sm: 4 }}>
            <Card
              sx={{
                borderRadius: "16px",
                border: "1px solid #E5E7EB",
                boxShadow: "0px 4px 14px rgba(0,0,0,0.02)",
                bgcolor: "#FFFFFF",
              }}
            >
              <CardContent sx={{ p: 2.5, "&:last-child": { pb: 2.5 } }}>
                <Stack direction="row" justifyContent="space-between" alignItems="center">
                  <Box>
                    <Typography color="text.secondary" fontSize="0.85rem" fontWeight={600}>
                      Total Users
                    </Typography>
                    <Typography variant="h4" fontWeight={800} color="#111827" mt={0.5}>
                      {stats.total}
                    </Typography>
                  </Box>
                  <Box
                    sx={{
                      p: 1.5,
                      borderRadius: "12px",
                      bgcolor: "#F3F4F6",
                      color: "#4B5563",
                    }}
                  >
                    <PeopleIcon fontSize="medium" />
                  </Box>
                </Stack>
              </CardContent>
            </Card>
          </Grid>

          <Grid size={{ xs: 12, sm: 4 }}>
            <Card
              sx={{
                borderRadius: "16px",
                border: "1px solid #E5E7EB",
                boxShadow: "0px 4px 14px rgba(0,0,0,0.02)",
                bgcolor: "#FFFFFF",
              }}
            >
              <CardContent sx={{ p: 2.5, "&:last-child": { pb: 2.5 } }}>
                <Stack direction="row" justifyContent="space-between" alignItems="center">
                  <Box>
                    <Typography color="#166534" fontSize="0.85rem" fontWeight={600}>
                      Active Users
                    </Typography>
                    <Typography variant="h4" fontWeight={800} color="#166534" mt={0.5}>
                      {stats.active}
                    </Typography>
                  </Box>
                  <Box
                    sx={{
                      p: 1.5,
                      borderRadius: "12px",
                      bgcolor: "#F0FDF4",
                      color: "#16A34A",
                    }}
                  >
                    <CheckCircleIcon fontSize="medium" />
                  </Box>
                </Stack>
              </CardContent>
            </Card>
          </Grid>

          <Grid size={{ xs: 12, sm: 4 }}>
            <Card
              sx={{
                borderRadius: "16px",
                border: "1px solid #E5E7EB",
                boxShadow: "0px 4px 14px rgba(0,0,0,0.02)",
                bgcolor: "#FFFFFF",
              }}
            >
              <CardContent sx={{ p: 2.5, "&:last-child": { pb: 2.5 } }}>
                <Stack direction="row" justifyContent="space-between" alignItems="center">
                  <Box>
                    <Typography color="#DC2626" fontSize="0.85rem" fontWeight={600}>
                      Inactive Users
                    </Typography>
                    <Typography variant="h4" fontWeight={800} color="#DC2626" mt={0.5}>
                      {stats.inactive}
                    </Typography>
                  </Box>
                  <Box
                    sx={{
                      p: 1.5,
                      borderRadius: "12px",
                      bgcolor: "#FEF2F2",
                      color: "#EF4444",
                    }}
                  >
                    <CancelIcon fontSize="medium" />
                  </Box>
                </Stack>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        {/* Loading state for inventory */}
        {loadingReport && (
          <Box sx={{ display: "flex", justifyContent: "center", py: 8 }}>
            <CircularProgress sx={{ color: "#111827" }} />
          </Box>
        )}

        {!loadingReport && (
          <>
            {/* ========================================================
                2. OVERALL STOCK MOVEMENT (4 CARDS - EXACTLY LIKE IMAGE 1)
            ========================================================= */}
            <Box sx={{ mb: 3 }}>
              <Typography variant="h5" fontWeight={800} color="#111827">
                Overall Stock Movement
              </Typography>
              <Typography color="text.secondary" fontSize="0.9rem" mt={0.3}>
                Month-to-date summary of opening, inward received, outward dispatched, and closing balances.
              </Typography>
            </Box>

            <Grid container spacing={3} sx={{ mb: 5 }}>
              {/* Card 1: Opening Balance */}
              <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                <Card
                  sx={{
                    borderRadius: "20px",
                    boxShadow: "0px 8px 24px rgba(0,0,0,0.04)",
                    border: "1px solid #E5E7EB",
                    bgcolor: "#FFFFFF",
                    height: "100%",
                  }}
                >
                  <CardContent sx={{ p: 3 }}>
                    <Stack direction="row" justifyContent="space-between" alignItems="center">
                      <Typography color="text.secondary" fontWeight={600} fontSize="0.95rem">
                        Opening Balance
                      </Typography>
                      <AccountBalanceIcon sx={{ color: "#6B7280", fontSize: 24 }} />
                    </Stack>

                    <Typography
                      variant="h4"
                      fontWeight={700}
                      mt={2}
                      color="#111827"
                      sx={{ fontSize: "1.25rem" }}
                    >
                      {kpis.openingWeight.toLocaleString()}
                      <Typography component="span" variant="body2" color="text.secondary" ml={0.75} fontWeight={600}>
                        Kg
                      </Typography>
                    </Typography>

                    <Typography color="text.secondary" mt={0.5} fontWeight={600} fontSize="0.9rem">
                      {kpis.openingBags.toLocaleString()} Bags
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>

              {/* Card 2: Total Inward Stock */}
              <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                <Card
                  sx={{
                    borderRadius: "20px",
                    boxShadow: "0px 8px 24px rgba(0,0,0,0.04)",
                    border: "1px solid #BBF7D0",
                    bgcolor: "#F0FDF4",
                    height: "100%",
                  }}
                >
                  <CardContent sx={{ p: 3 }}>
                    <Stack direction="row" justifyContent="space-between" alignItems="center">
                      <Typography color="#166534" fontWeight={700} fontSize="0.95rem">
                        Total Inward Stock
                      </Typography>
                      <ArrowDownwardIcon sx={{ color: "#16A34A", fontSize: 24 }} />
                    </Stack>

                    <Typography
                      variant="h4"
                      fontWeight={700}
                      mt={2}
                      color="#166534"
                      sx={{ fontSize: "1.25rem" }}
                    >
                      +{kpis.inwardWeight.toLocaleString()}
                      <Typography component="span" variant="body2" color="#166534" ml={0.75} fontWeight={700}>
                        Kg
                      </Typography>
                    </Typography>

                    <Stack direction="row" justifyContent="space-between" alignItems="center" mt={0.5}>
                      <Typography color="#166534" fontWeight={700} fontSize="0.95rem">
                        +{kpis.inwardBags.toLocaleString()} Bags
                      </Typography>
                      <Chip
                        label={`${kpis.inwardCount} Inward${kpis.inwardCount === 1 ? "" : "s"}`}
                        size="small"
                        sx={{
                          bgcolor: "#DCFCE7",
                          color: "#166534",
                          fontWeight: 700,
                          height: 22,
                          border: "1px solid #86EFAC",
                        }}
                      />
                    </Stack>
                  </CardContent>
                </Card>
              </Grid>

              {/* Card 3: Total Outward Stock */}
              <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                <Card
                  sx={{
                    borderRadius: "20px",
                    boxShadow: "0px 8px 24px rgba(0,0,0,0.04)",
                    border: "1px solid #BFDBFE",
                    bgcolor: "#EFF6FF",
                    height: "100%",
                  }}
                >
                  <CardContent sx={{ p: 3 }}>
                    <Stack direction="row" justifyContent="space-between" alignItems="center">
                      <Typography color="#1E40AF" fontWeight={700} fontSize="0.95rem">
                        Total Outward Stock
                      </Typography>
                      <ArrowUpwardIcon sx={{ color: "#2563EB", fontSize: 24 }} />
                    </Stack>

                    <Typography
                      variant="h4"
                      fontWeight={700}
                      mt={2}
                      color="#1E40AF"
                      sx={{ fontSize: "1.25rem" }}
                    >
                      -{kpis.outwardWeight.toLocaleString()}
                      <Typography component="span" variant="body2" color="#1E40AF" ml={0.75} fontWeight={700}>
                        Kg
                      </Typography>
                    </Typography>

                    <Typography
                      color="#1E40AF"
                      mt={0.25}
                      fontWeight={600}
                      sx={{ fontSize: "0.72rem", opacity: 0.8 }}
                    >
                      rice / Paddy Deduction · {kpis.paddyDeduction.toLocaleString()} Kg
                    </Typography>

                    <Stack direction="row" justifyContent="space-between" alignItems="center" mt={0.5}>
                      <Typography color="#1E40AF" fontWeight={700} fontSize="0.95rem">
                        -{kpis.outwardBags.toLocaleString()} Bags
                      </Typography>
                      <Chip
                        label={`${kpis.outwardCount} Outward${kpis.outwardCount === 1 ? "" : "s"}`}
                        size="small"
                        sx={{
                          bgcolor: "#DBEAFE",
                          color: "#1E40AF",
                          fontWeight: 700,
                          height: 22,
                          border: "1px solid #93C5FD",
                        }}
                      />
                    </Stack>
                  </CardContent>
                </Card>
              </Grid>

              {/* Card 4: Closing Balance */}
              <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                <Card
                  sx={{
                    borderRadius: "20px",
                    boxShadow: "0px 10px 30px rgba(0,0,0,0.12)",
                    bgcolor: "#111827",
                    color: "#FFFFFF",
                    height: "100%",
                  }}
                >
                  <CardContent sx={{ p: 3 }}>
                    <Stack direction="row" justifyContent="space-between" alignItems="center">
                      <Typography color="#9CA3AF" fontWeight={600} fontSize="0.95rem">
                        Closing Balance
                      </Typography>
                      <InventoryIcon sx={{ color: "#10B981", fontSize: 24 }} />
                    </Stack>

                    <Typography
                      variant="h4"
                      fontWeight={700}
                      mt={2}
                      color="#FFFFFF"
                      sx={{ fontSize: "1.25rem" }}
                    >
                      {kpis.closingWeight.toLocaleString()}
                      <Typography component="span" variant="body2" color="#9CA3AF" ml={0.75} fontWeight={600}>
                        Kg
                      </Typography>
                    </Typography>

                    <Typography color="#10B981" mt={0.5} fontWeight={700} fontSize="0.9rem">
                      {kpis.closingBags.toLocaleString()} Bags
                    </Typography>

                    <Box
                      sx={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "baseline",
                        gap: 1,
                        mt: 0.5,
                        pt: 0.75,
                        borderTop: "1px solid rgba(255,255,255,0.12)",
                      }}
                    >
                      <Typography
                        color="#9CA3AF"
                        fontWeight={600}
                        sx={{ fontSize: "0.68rem", lineHeight: 1.2 }}
                      >
                        Rice Due = Closing × 68 ÷ 100
                      </Typography>
                      <Typography
                        color="#FBBF24"
                        fontWeight={800}
                        sx={{ fontSize: "0.9rem", whiteSpace: "nowrap" }}
                      >
                        {closingRiceDue.toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}{" "}
                        Kg
                      </Typography>
                    </Box>
                  </CardContent>
                </Card>
              </Grid>
            </Grid>

            {report && (
              <>
                {/* ========================================================
                    3. ITEM & VARIETY STOCK TABLE (WITH SEPARATE KG & BAG COUNTS)
                    User Request: item name variety then kg and each bag count and total bag count
                ========================================================= */}
            <Paper
              sx={{
                mb: 5,
                borderRadius: "20px",
                border: "1px solid #E5E7EB",
                boxShadow: "0px 6px 24px rgba(0,0,0,0.03)",
                overflow: "hidden",
              }}
            >
              <Box
                sx={{
                  p: 2.5,
                  px: 3,
                  bgcolor: "#FFFFFF",
                  borderBottom: "1px solid #E5E7EB",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: 1.5,
                }}
              >
                <Box>
                  <Stack direction="row" spacing={1.5} alignItems="center">
                    <InventoryIcon sx={{ color: "#111827", fontSize: 24 }} />
                    <Typography variant="h6" fontWeight={800} color="#111827">
                      Live Stock Balance by Item, Variety & Bags
                    </Typography>
                  </Stack>
                  <Typography color="text.secondary" fontSize="0.85rem" mt={0.3}>
                    Item name, variety, net available weight (Kg), individual gunny bag counts, and total bag count.
                  </Typography>
                </Box>

                <Chip
                  label="Live Inventory Balance"
                  size="small"
                  sx={{
                    fontWeight: 700,
                    bgcolor: "#F3F4F6",
                    color: "#374151",
                    border: "1px solid #E5E7EB",
                  }}
                />
              </Box>

              <TableContainer sx={{ width: "100%", overflowX: "auto" }}>
                <Table sx={{ minWidth: 960 }}>
                  <TableHead sx={{ bgcolor: "#F8FAFC" }}>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 800, color: "#374151", py: 2 }}>
                        Item Name
                      </TableCell>
                      <TableCell sx={{ fontWeight: 800, color: "#374151" }}>
                        Variety
                      </TableCell>
                      <TableCell align="right" sx={{ fontWeight: 800, color: "#15803D", whiteSpace: "nowrap" }}>
                        Inward Weight (Kg)
                      </TableCell>
                      <TableCell align="right" sx={{ fontWeight: 800, color: "#1D4ED8", whiteSpace: "nowrap" }}>
                        Outward Weight (Kg)
                      </TableCell>
                      <TableCell align="right" sx={{ fontWeight: 800, color: "#111827", whiteSpace: "nowrap" }}>
                        Net Weight (Kg)
                      </TableCell>
                      <TableCell align="center" sx={{ fontWeight: 700, color: "#4B5563" }}>
                        NBG
                      </TableCell>
                      <TableCell align="center" sx={{ fontWeight: 700, color: "#4B5563" }}>
                        ONB / ONBG
                      </TableCell>
                      <TableCell align="center" sx={{ fontWeight: 700, color: "#4B5563" }}>
                        SSG
                      </TableCell>
                      <TableCell align="center" sx={{ fontWeight: 700, color: "#4B5563" }}>
                        SWP
                      </TableCell>
                      <TableCell align="center" sx={{ fontWeight: 700, color: "#4B5563" }}>
                        USB
                      </TableCell>
                      <TableCell align="right" sx={{ fontWeight: 800, color: "#166534" }}>
                        Total Bag Count
                      </TableCell>
                    </TableRow>
                  </TableHead>

                  <TableBody>
                    {breakdownRows.length > 0 ? (
                      breakdownRows.map((row) => (
                        <TableRow
                          key={`${row.item}__${row.variety}`}
                          hover
                          sx={{
                            "&:hover": { bgcolor: "#F8FAFC" },
                            transition: "background-color 0.15s ease",
                          }}
                        >
                          {/* Item Name */}
                          <TableCell sx={{ fontWeight: 700, color: "#111827", py: 2 }}>
                            {row.item}
                          </TableCell>

                          {/* Variety */}
                          <TableCell>
                            <Chip
                              label={row.variety === "A" ? "Grade A" : "Common"}
                              size="small"
                              sx={{
                                fontWeight: 700,
                                fontSize: "0.78rem",
                                bgcolor: row.variety === "A" ? "#EFF6FF" : "#F5F3FF",
                                color: row.variety === "A" ? "#1D4ED8" : "#6D28D9",
                                border: `1px solid ${
                                  row.variety === "A" ? "#BFDBFE" : "#DDD6FE"
                                }`,
                              }}
                            />
                          </TableCell>

                          {/* Inward Weight (Kg) */}
                          <TableCell
                            align="right"
                            sx={{
                              fontWeight: 700,
                              color: "#15803D",
                              fontSize: "0.92rem",
                              whiteSpace: "nowrap",
                            }}
                          >
                            {(row.inwardWeight || 0).toLocaleString(undefined, {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })}{" "}
                            <Typography
                              component="span"
                              variant="caption"
                              color="text.secondary"
                              fontWeight={600}
                            >
                              Kg
                            </Typography>
                          </TableCell>

                          {/* Outward Weight (Kg) - actual entered weight */}
                          <TableCell
                            align="right"
                            sx={{
                              fontWeight: 700,
                              color: "#1D4ED8",
                              fontSize: "0.92rem",
                              whiteSpace: "nowrap",
                            }}
                          >
                            {(row.rawOutwardWeight ?? row.outwardWeight ?? 0).toLocaleString(undefined, {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })}{" "}
                            <Typography
                              component="span"
                              variant="caption"
                              color="text.secondary"
                              fontWeight={600}
                            >
                              Kg
                            </Typography>
                          </TableCell>

                          {/* Net Weight (Kg) */}
                          <TableCell
                            align="right"
                            sx={{
                              fontWeight: 800,
                              color: row.displayNetWeight >= 0 ? "#111827" : "#DC2626",
                              fontSize: "0.95rem",
                              whiteSpace: "nowrap",
                            }}
                          >
                            {(row.displayNetWeight || 0).toLocaleString(undefined, {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })}{" "}
                            <Typography
                              component="span"
                              variant="caption"
                              color="text.secondary"
                              fontWeight={600}
                            >
                              Kg
                            </Typography>
                          </TableCell>

                          {/* NBG */}
                          <TableCell align="center" sx={{ fontWeight: 600, color: "#374151" }}>
                            {(row.nbg || 0).toLocaleString()}
                          </TableCell>

                          {/* ONB / ONBG */}
                          <TableCell align="center" sx={{ fontWeight: 600, color: "#374151" }}>
                            {(row.onb || 0).toLocaleString()}
                          </TableCell>

                          {/* SSG */}
                          <TableCell align="center" sx={{ fontWeight: 600, color: "#374151" }}>
                            {(row.ssg || 0).toLocaleString()}
                          </TableCell>

                          {/* SWP */}
                          <TableCell align="center" sx={{ fontWeight: 600, color: "#374151" }}>
                            {(row.swp || 0).toLocaleString()}
                          </TableCell>

                          {/* USB */}
                          <TableCell align="center" sx={{ fontWeight: 600, color: "#374151" }}>
                            {(row.usb || 0).toLocaleString()}
                          </TableCell>

                          {/* Total Bag Count */}
                          <TableCell
                            align="right"
                            sx={{
                              fontWeight: 800,
                              color:
                                (row.totalBags ?? row.closingBags) >= 0
                                  ? "#166534"
                                  : "#DC2626",
                              fontSize: "1rem",
                            }}
                          >
                            {(row.totalBags ?? row.closingBags ?? 0).toLocaleString()}{" "}
                            <Typography
                              component="span"
                              variant="caption"
                              fontWeight={600}
                              color="inherit"
                            >
                              Bags
                            </Typography>
                          </TableCell>
                        </TableRow>
                      ))
                    ) : (
                      <TableRow>
                        <TableCell colSpan={11} align="center" sx={{ py: 4 }}>
                          <Typography color="text.secondary">
                            No inventory items found.
                          </Typography>
                        </TableCell>
                      </TableRow>
                    )}

                    {/* TOTAL ROW */}
                    {report.breakdown && report.breakdown.length > 0 && (
                      <TableRow
                        sx={{
                          bgcolor: "#F8FAFC",
                          borderTop: "2px solid #E2E8F0",
                        }}
                      >
                        <TableCell sx={{ fontWeight: 900, color: "#111827", py: 2.2 }}>
                          TOTAL
                        </TableCell>
                        <TableCell sx={{ color: "text.secondary", fontWeight: 700 }}>
                          -
                        </TableCell>
                        <TableCell
                          align="right"
                          sx={{
                            fontWeight: 900,
                            color: "#15803D",
                            fontSize: "1rem",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {tableTotals.inwardWeight.toLocaleString(undefined, {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}{" "}
                          <Typography component="span" variant="caption" fontWeight={700}>
                            Kg
                          </Typography>
                        </TableCell>
                        <TableCell
                          align="right"
                          sx={{
                            fontWeight: 900,
                            color: "#1D4ED8",
                            fontSize: "1rem",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {tableTotals.outwardWeight.toLocaleString(undefined, {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}{" "}
                          <Typography component="span" variant="caption" fontWeight={700}>
                            Kg
                          </Typography>
                        </TableCell>
                        <TableCell
                          align="right"
                          sx={{
                            fontWeight: 900,
                            color: tableTotals.closingWeight >= 0 ? "#111827" : "#DC2626",
                            fontSize: "1.05rem",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {tableTotals.closingWeight.toLocaleString(undefined, {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}{" "}
                          <Typography component="span" variant="caption" fontWeight={700}>
                            Kg
                          </Typography>
                        </TableCell>

                        <TableCell align="center" sx={{ fontWeight: 800, color: "#111827" }}>
                          {tableTotals.nbg.toLocaleString()}
                        </TableCell>

                        <TableCell align="center" sx={{ fontWeight: 800, color: "#111827" }}>
                          {tableTotals.onb.toLocaleString()}
                        </TableCell>

                        <TableCell align="center" sx={{ fontWeight: 800, color: "#111827" }}>
                          {tableTotals.ssg.toLocaleString()}
                        </TableCell>

                        <TableCell align="center" sx={{ fontWeight: 800, color: "#111827" }}>
                          {tableTotals.swp.toLocaleString()}
                        </TableCell>

                        <TableCell align="center" sx={{ fontWeight: 800, color: "#111827" }}>
                          {tableTotals.usb.toLocaleString()}
                        </TableCell>

                        <TableCell
                          align="right"
                          sx={{
                            fontWeight: 900,
                            color: tableTotals.totalBags >= 0 ? "#166534" : "#DC2626",
                            fontSize: "1.05rem",
                          }}
                        >
                          {tableTotals.totalBags.toLocaleString()}{" "}
                          <Typography component="span" variant="caption" fontWeight={800} color="inherit">
                            Bags
                          </Typography>
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </TableContainer>
            </Paper>

            {/* ========================================================
                4. GUNNY BAGS QUICK GLANCE SUMMARY SECTION
            ========================================================= */}
            <Box
              sx={{
                mb: 2.5,
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: 1.5,
              }}
            >
              <Box>
                <Stack direction="row" alignItems="center" spacing={1.5}>
                  <ShoppingBagIcon sx={{ color: "#111827", fontSize: 24 }} />
                  <Typography variant="h6" fontWeight={800} color="#111827">
                    Gunny Bags Inventory Overview
                  </Typography>
                </Stack>
                <Typography color="text.secondary" fontSize="0.85rem" mt={0.3}>
                  Detailed bag movement (inward received, outward issued, and net balance) by gunny type.
                </Typography>
              </Box>
            </Box>

            <Grid container spacing={2} sx={{ mb: 2 }}>
              {report.bagSummary &&
                Object.entries(report.bagSummary).map(([key, bag]) => {
                  const isTotal = key === "total";
                  return (
                    <Grid
                      size={{ xs: 12, sm: 6, md: 4, lg: 2 }}
                      key={key}
                    >
                      <Card
                        sx={{
                          borderRadius: "16px",
                          border: isTotal ? "1.5px solid #111827" : "1px solid #E2E8F0",
                          bgcolor: isTotal ? "#111827" : "#FFFFFF",
                          color: isTotal ? "#FFFFFF" : "inherit",
                          boxShadow: "0px 4px 16px rgba(0,0,0,0.03)",
                          height: "100%",
                          display: "flex",
                          flexDirection: "column",
                          justifyContent: "space-between",
                        }}
                      >
                        <CardContent sx={{ p: 2, "&:last-child": { pb: 2 } }}>
                          {/* Header: Icon + Code */}
                          <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 0.5 }}>
                            <Stack direction="row" spacing={0.8} alignItems="center">
                              <Box
                                sx={{
                                  width: 26,
                                  height: 26,
                                  borderRadius: "6px",
                                  bgcolor: isTotal ? "rgba(255,255,255,0.12)" : "#F1F5F9",
                                  color: isTotal ? "#34D399" : "#475569",
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                }}
                              >
                                <ShoppingBagIcon sx={{ fontSize: 16 }} />
                              </Box>
                              <Typography
                                variant="subtitle2"
                                fontWeight={800}
                                color={isTotal ? "#FFFFFF" : "#111827"}
                                sx={{ fontSize: "0.92rem" }}
                              >
                                {isTotal ? "TOTAL BAGS" : bag.name}
                              </Typography>
                            </Stack>
                          </Box>

                          {/* Subtitle Label */}
                          <Typography
                            variant="caption"
                            sx={{ color: isTotal ? "#9CA3AF" : "text.secondary", fontSize: "0.72rem", display: "block", minHeight: 18 }}
                          >
                            {bag.label}
                          </Typography>

                          {/* Net Available Bags (Primary Metric) */}
                          <Box sx={{ my: 1.2 }}>
                            <Typography
                              variant="caption"
                              sx={{
                                color: isTotal ? "#9CA3AF" : "text.secondary",
                                fontWeight: 700,
                                fontSize: "0.68rem",
                                letterSpacing: "0.4px",
                                display: "block",
                              }}
                            >
                              NET BALANCE
                            </Typography>
                            <Typography
                              variant="h5"
                              fontWeight={800}
                              sx={{
                                color: isTotal
                                  ? "#34D399"
                                  : bag.net > 0
                                  ? "#166534"
                                  : bag.net < 0
                                  ? "#DC2626"
                                  : "#475569",
                                fontSize: "1.3rem",
                                lineHeight: 1.2,
                              }}
                            >
                              {bag.net > 0 ? `+${bag.net}` : bag.net}
                              <Typography component="span" variant="caption" fontWeight={700} ml={0.5} sx={{ color: isTotal ? "#A7F3D0" : "text.secondary" }}>
                                Bags
                              </Typography>
                            </Typography>
                          </Box>

                          {/* In / Out Spaced Strip */}
                          <Box
                            sx={{
                              p: 0.8,
                              px: 1,
                              borderRadius: "8px",
                              bgcolor: isTotal ? "rgba(255,255,255,0.08)" : "#F8FAFC",
                              border: isTotal ? "1px solid rgba(255,255,255,0.12)" : "1px solid #E2E8F0",
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "center",
                            }}
                          >
                            <Typography variant="caption" sx={{ color: isTotal ? "#86EFAC" : "#166534", fontWeight: 700, fontSize: "0.74rem" }}>
                              In: +{bag.inward}
                            </Typography>
                            <Typography variant="caption" sx={{ color: isTotal ? "rgba(255,255,255,0.25)" : "#CBD5E1", fontWeight: 700 }}>
                              |
                            </Typography>
                            <Typography variant="caption" sx={{ color: isTotal ? "#93C5FD" : "#1E40AF", fontWeight: 700, fontSize: "0.74rem" }}>
                              Out: -{bag.outward}
                            </Typography>
                          </Box>
                        </CardContent>
                      </Card>
                    </Grid>
                  );
                })}
            </Grid>
              </>
            )}
          </>
        )}
      </Box>
    </Box>
  );
}
