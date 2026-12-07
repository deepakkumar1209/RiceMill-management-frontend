import {
  useState,
  useEffect,
  useMemo,
  useCallback,
} from "react";

import {
  Box,
  Paper,
  Typography,
  Button,
  IconButton,
  Snackbar,
  Alert,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TableSortLabel,
  TextField,
  InputAdornment,
  MenuItem,
  Chip,
  CircularProgress,
  Tooltip,
} from "@mui/material";

import SearchIcon from "@mui/icons-material/Search";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import CalendarMonthIcon from "@mui/icons-material/CalendarMonth";
import RefreshIcon from "@mui/icons-material/Refresh";
import PrintIcon from "@mui/icons-material/Print";
import DownloadIcon from "@mui/icons-material/Download";

import Sidebar from "../components/Sidebar";
import { useNavigate } from "react-router-dom";
import { printTable } from "../utils/printTable";
import { exportTableToExcel, formatExcelDate } from "../utils/exportExcel";
import {
  getInwards,
  deleteInward,
} from "../services/inwardService";

const headerCellSx = {
  fontWeight: 700,
  textAlign: "center",
  whiteSpace: "nowrap",
};

const columns = [
  { id: "issueDate", label: "Issue Date", getValue: (r) => r.issueDate ? new Date(r.issueDate).getTime() : null },
  { id: "acknowledgeDate", label: "Ack Date", getValue: (r) => r.acknowledgeDate ? new Date(r.acknowledgeDate).getTime() : null },
  { id: "acknowledgeNumber", label: "Ack No", getValue: (r) => r.acknowledgeNumber ?? "" },
  { id: "issueMemoNo", label: "Issue Memo", getValue: (r) => r.issueMemoNo ?? "" },
  { id: "item", label: "Item", getValue: (r) => r.item ?? "" },
  { id: "dpcFrom", label: "Godown", getValue: (r) => r.dpcFrom ?? "" },
  { id: "warehouse", label: "Warehouse", getValue: (r) => r.warehouse ?? "" },
  { id: "lorryNo", label: "Lorry No", getValue: (r) => r.lorryNo ?? "" },
  { id: "variety", label: "Variety", getValue: (r) => (r.variety === "B" ? "Common" : "Grade A") },
  { id: "totalNetWeight", label: "Total Net Weight", getValue: (r) => Number(r.totalNetWeight) || 0 },
  { id: "nbg", label: "NBG", getValue: (r) => Number(r.nbg) || 0 },
  { id: "onb", label: "ONB", getValue: (r) => Number(r.onb) || 0 },
  { id: "ssg", label: "SSG", getValue: (r) => Number(r.ssg) || 0 },
  { id: "swp", label: "SWP", getValue: (r) => Number(r.swp) || 0 },
  { id: "usb", label: "USB", getValue: (r) => Number(r.usb) || 0 },
  { id: "totalNoOfBags", label: "Total Bags", getValue: (r) => Number(r.totalNoOfBags) || 0 },
  { id: "riceOutturn", label: "Rice Outturn", getValue: (r) => Number(String(r.riceOutturn ?? "").replace("%", "")) || 0 },
  { id: "totalRiceDue", label: "Rice Due", getValue: (r) => Number(r.totalRiceDue) || 0 },
];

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

// Formats a Date as YYYY-MM-DD for the native date inputs.
const formatDateInput = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

// Default From/To range: the current month.
const getCurrentMonthRange = () => {
  const now = new Date();
  return {
    from: formatDateInput(new Date(now.getFullYear(), now.getMonth(), 1)),
    to: formatDateInput(new Date(now.getFullYear(), now.getMonth() + 1, 0)),
  };
};

const filterFieldSx = {
  minWidth: 150,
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
    bgcolor: "#F8FAFC",
    px: 0.5,
  },
  "& .MuiInputLabel-root.Mui-focused": {
    color: "#1E40AF",
  },
  "& .MuiInputBase-input": {
    fontWeight: 700,
    color: "#1E40AF",
    py: 1.25,
  },
  "& input[type='date']::-webkit-calendar-picker-indicator": {
    marginLeft: 0,
    padding: 0,
  },
};

const getVarietyInfo = (variety) =>
  variety === "B"
    ? {
        label: "Common",
        bg: "#F5F3FF",
        color: "#6D28D9",
        border: "#DDD6FE",
        badgeClass: "badge-common-b",
      }
    : {
        label: "Grade A",
        bg: "#EFF6FF",
        color: "#1D4ED8",
        border: "#BFDBFE",
        badgeClass: "badge-grade-a",
      };

export default function InwardListPage() {

const navigate = useNavigate();

const [rows, setRows] = useState([]);

const [search, setSearch] = useState("");

// Selected period in YYYY-MM format (defaults to the current month)
const [selectedPeriod, setSelectedPeriod] = useState(() => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
});

const periodOptions = useMemo(() => buildPeriodOptions(), []);

// From/To date range (defaults to the current month, like the old Current Period)
const [fromDate, setFromDate] = useState(() => getCurrentMonthRange().from);
const [toDate, setToDate] = useState(() => getCurrentMonthRange().to);

const [deleteSuccess, setDeleteSuccess] =
  useState(false);

const [refreshing, setRefreshing] = useState(false);

const [order, setOrder] = useState("asc");
const [orderBy, setOrderBy] = useState("issueDate");

const loadData = useCallback(async () => {
  try {
    const data = await getInwards();

    setRows(data);
  } catch (error) {
    console.log(error);
  }
}, []);

const handleRefresh = async () => {
  setRefreshing(true);

  await loadData();

  setRefreshing(false);
};

useEffect(() => {
  loadData();
}, [loadData]);

const handleDelete = async (id) => {
  const ok = window.confirm(
    "Delete this record?"
  );

  if (!ok) return;

  try {
    await deleteInward(id);

    setDeleteSuccess(true);

    loadData();
  } catch (error) {
    console.log(error);
  }
};

const handleEdit = (id) => {
  navigate(`/inwards?id=${id}`);
};

// Selecting a month updates the From/To range to that month's first and last day.
const handlePeriodChange = (period) => {
  setSelectedPeriod(period);

  const [year, month] = period.split("-").map(Number);
  const lastDay = new Date(year, month, 0).getDate();

  setFromDate(`${period}-01`);
  setToDate(`${period}-${String(lastDay).padStart(2, "0")}`);
};

const fromTime = fromDate ? new Date(`${fromDate}T00:00:00`).getTime() : null;
const toTime = toDate ? new Date(`${toDate}T23:59:59.999`).getTime() : null;

const filteredRows = rows.filter((row) => {

  const issueDate = row.issueDate ? new Date(row.issueDate) : null;

  const issueTime =
    issueDate && !Number.isNaN(issueDate.getTime())
      ? issueDate.getTime()
      : null;

  if ((fromTime != null || toTime != null) && issueTime == null) return false;

  if (fromTime != null && issueTime < fromTime) return false;

  if (toTime != null && issueTime > toTime) return false;

  const searchText = search.toLowerCase();

  return (

    row.acknowledgeNumber?.toLowerCase().includes(searchText) ||

    row.issueMemoNo?.toLowerCase().includes(searchText) ||

    row.item?.toLowerCase().includes(searchText) ||

    row.dpcFrom?.toLowerCase().includes(searchText) ||

    row.warehouse?.toLowerCase().includes(searchText) ||

    row.lorryNo?.toLowerCase().includes(searchText)

  );

});

const handleSort = (property) => {
  const isAsc = orderBy === property && order === "asc";
  setOrder(isAsc ? "desc" : "asc");
  setOrderBy(property);
};

const sortedRows = useMemo(() => {
  const column = columns.find((col) => col.id === orderBy);
  if (!column) return filteredRows;

  const sorted = [...filteredRows].sort((a, b) => {
    const aValue = column.getValue(a);
    const bValue = column.getValue(b);

    if (aValue == null && bValue == null) return 0;
    if (aValue == null) return 1;
    if (bValue == null) return -1;

    if (typeof aValue === "number" && typeof bValue === "number") {
      return order === "asc" ? aValue - bValue : bValue - aValue;
    }

    const comparison = String(aValue).localeCompare(String(bValue), undefined, {
      numeric: true,
      sensitivity: "base",
    });
    return order === "asc" ? comparison : -comparison;
  });

  return sorted;
}, [filteredRows, order, orderBy]);

const handleExportInwards = () => {
  const sumField = (getter) =>
    sortedRows.reduce((sum, r) => sum + (Number(getter(r)) || 0), 0);

  const exportCols = [
    { label: "Issue Date", value: (r) => formatExcelDate(r.issueDate) },
    { label: "Ack Date", value: (r) => formatExcelDate(r.acknowledgeDate) },
    { label: "Ack No", key: "acknowledgeNumber" },
    { label: "Issue Memo", key: "issueMemoNo" },
    { label: "Item", key: "item" },
    { label: "Godown", key: "dpcFrom" },
    { label: "Warehouse", key: "warehouse" },
    { label: "Lorry No", key: "lorryNo" },
    { label: "Variety", value: (r) => getVarietyInfo(r.variety).label },
    { label: "Total Net Weight (Kg)", value: (r) => Number(r.totalNetWeight || 0) },
    { label: "NBG", value: (r) => Number(r.nbg || 0) },
    { label: "ONB", value: (r) => Number(r.onb || 0) },
    { label: "SSG", value: (r) => Number(r.ssg || 0) },
    { label: "SWP", value: (r) => Number(r.swp || 0) },
    { label: "USB", value: (r) => Number(r.usb || 0) },
    { label: "Total Bags", value: (r) => Number(r.totalNoOfBags || 0) },
    {
      label: "Rice Outturn (%)",
      value: (r) => (r.riceOutturn != null ? `${String(r.riceOutturn).replace("%", "")}%` : "-"),
    },
    { label: "Rice Due (Kg)", value: (r) => Number(r.totalRiceDue || 0) },
  ];

  const rangeLabel = fromDate || toDate ? `${fromDate || "Start"} to ${toDate || "End"}` : "All Dates";

  exportTableToExcel({
    fileName: `Inward_Records_${fromDate || "all"}_to_${toDate || "all"}.xlsx`,
    sheetName: "Inward Records",
    title: "RICE MILL MANAGEMENT - INWARD RECORDS",
    subtitle: `Period: ${rangeLabel} | Total Entries: ${sortedRows.length}${search ? ` | Search: "${search}"` : ""}`,
    columns: exportCols,
    rows: sortedRows,
    footerRow: [
      "TOTAL",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      sumField((r) => r.totalNetWeight),
      sumField((r) => r.nbg),
      sumField((r) => r.onb),
      sumField((r) => r.ssg),
      sumField((r) => r.swp),
      sumField((r) => r.usb),
      sumField((r) => r.totalNoOfBags),
      "",
      sumField((r) => r.totalRiceDue),
    ],
  });
};

const handlePrintInwards = () => {
  printTable({
    title: "RICE MILL MANAGEMENT - INWARD TRANSACTIONS REGISTER",
    subtitle: `Total Inward Entries: ${filteredRows.length}${search ? ` | Search: "${search}"` : ""}`,
    summary: [
      { label: "Total Entries", value: `${filteredRows.length}` },
      {
        label: "Total Net Wt",
        value: `${filteredRows.reduce((sum, r) => sum + (Number(r.totalNetWeight) || 0), 0).toLocaleString()} Kg`,
      },
      {
        label: "Total Bags",
        value: `${filteredRows.reduce((sum, r) => sum + (Number(r.totalNoOfBags) || 0), 0).toLocaleString()} Bags`,
      },
      {
        label: "Total Rice Due",
        value: `${filteredRows.reduce((sum, r) => sum + (Number(r.totalRiceDue) || 0), 0).toLocaleString()} Kg`,
      },
    ],
    columns: [
      {
        label: "Issue Date",
        align: "center",
        render: (r) => (r.issueDate ? new Date(r.issueDate).toLocaleDateString("en-GB").replace(/\//g, "-") : "-"),
      },
      {
        label: "Ack Date",
        align: "center",
        render: (r) => (r.acknowledgeDate ? new Date(r.acknowledgeDate).toLocaleDateString("en-GB").replace(/\//g, "-") : "-"),
      },
      { label: "Ack No", key: "acknowledgeNumber" },
      { label: "Issue Memo", key: "issueMemoNo" },
      { label: "Item", key: "item" },
      { label: "Godown", key: "dpcFrom" },
      { label: "Warehouse", key: "warehouse" },
      { label: "Lorry No", key: "lorryNo" },
      {
        label: "Variety",
        align: "center",
        render: (r) => {
          const variety = getVarietyInfo(r.variety);
          return `<span class="badge ${variety.badgeClass}">${variety.label}</span>`;
        },
      },
      {
        label: "Net Wt (Kg)",
        align: "right",
        render: (r) => Number(r.totalNetWeight || 0).toLocaleString(),
      },
      { label: "NBG", align: "center", render: (r) => r.nbg ?? "-" },
      { label: "ONB", align: "center", render: (r) => r.onb ?? "-" },
      { label: "SSG", align: "center", render: (r) => r.ssg ?? "-" },
      { label: "SWP", align: "center", render: (r) => r.swp ?? "-" },
      { label: "USB", align: "center", render: (r) => r.usb ?? "-" },
      {
        label: "Total Bags",
        align: "center",
        render: (r) => Number(r.totalNoOfBags || 0).toLocaleString(),
      },
      {
        label: "Outturn %",
        align: "center",
        render: (r) => (r.riceOutturn ? `${r.riceOutturn}%` : "-"),
      },
      {
        label: "Rice Due (Kg)",
        align: "right",
        render: (r) => Number(r.totalRiceDue || 0).toLocaleString(),
      },
    ],
    rows: sortedRows,
    footer: [
      { content: "TOTAL", colSpan: 9, align: "left" },
      {
        content: `${filteredRows.reduce((sum, r) => sum + (Number(r.totalNetWeight) || 0), 0).toLocaleString()} Kg`,
        align: "right",
      },
      { content: `${filteredRows.reduce((sum, r) => sum + (Number(r.nbg) || 0), 0).toLocaleString()}`, align: "center" },
      { content: `${filteredRows.reduce((sum, r) => sum + (Number(r.onb) || 0), 0).toLocaleString()}`, align: "center" },
      { content: `${filteredRows.reduce((sum, r) => sum + (Number(r.ssg) || 0), 0).toLocaleString()}`, align: "center" },
      { content: `${filteredRows.reduce((sum, r) => sum + (Number(r.swp) || 0), 0).toLocaleString()}`, align: "center" },
      { content: `${filteredRows.reduce((sum, r) => sum + (Number(r.usb) || 0), 0).toLocaleString()}`, align: "center" },
      { content: `${filteredRows.reduce((sum, r) => sum + (Number(r.totalNoOfBags) || 0), 0).toLocaleString()} Bags`, align: "center" },
      { content: "-", align: "center" },
      {
        content: `${filteredRows.reduce((sum, r) => sum + (Number(r.totalRiceDue) || 0), 0).toLocaleString()} Kg`,
        align: "right",
      },
    ],
  });
};

return (
<Box sx={{ display: "flex", flexDirection: { xs: "column", md: "row" }, minHeight: "100vh" }}>

<Sidebar />

<Box
  sx={{
    flex: 1,
    minWidth: 0,
    width: "100%",
    py: { xs: 2, sm: 3, md: 4 },
    pr: { xs: 2, sm: 3, md: 4 },
    pl: { xs: 1.5, sm: 2, md: 2.5 },
    bgcolor: "#F8FAFC",
    minHeight: "100vh",
    boxSizing: "border-box",
  }}
>
<Box
  sx={{
    mb: 3,
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "nowrap",
    gap: 2,
    overflowX: "auto",
    scrollbarWidth: "none",
    msOverflowStyle: "none",
    "&::-webkit-scrollbar": { display: "none" },
  }}
>
  <Box
    sx={{
      display: "flex",
      alignItems: "center",
      flexWrap: "nowrap",
      flexShrink: 0,
      gap: 2,
    }}
  >
    <Typography
      variant="h6"
      fontWeight={600}
    >
      Inward Records
    </Typography>

    <TextField
      size="small"
      type="date"
      label="From"
      value={fromDate}
      onChange={(e) => setFromDate(e.target.value)}
      sx={filterFieldSx}
      slotProps={{
        inputLabel: { shrink: true },
        htmlInput: { max: toDate || undefined },
      }}
    />

    <TextField
      size="small"
      type="date"
      label="To"
      value={toDate}
      onChange={(e) => setToDate(e.target.value)}
      sx={{ ...filterFieldSx, maxWidth: 150 }}
      slotProps={{
        inputLabel: { shrink: true },
        htmlInput: { min: fromDate || undefined },
      }}
    />
  </Box>

  <TextField
    select
    size="small"
    label="Current Period"
    value={selectedPeriod}
    onChange={(e) => handlePeriodChange(e.target.value)}
    sx={{
      minWidth: 200,
      flexShrink: 0,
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
        bgcolor: "#F8FAFC",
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

  <Paper
    sx={{
      p: 1,
      flex: 1,
      minWidth: 180,
      borderRadius: "14px",
    }}
  >
    <TextField
      fullWidth
      size="small"
      placeholder="Search by Ack No, Item or Received From"
      value={search}
      onChange={(e) => setSearch(e.target.value)}
      slotProps={{
        input: {
          startAdornment: (
            <InputAdornment position="start">
              <SearchIcon />
            </InputAdornment>
          ),
        },
      }}
    />
  </Paper>

  <Box
    sx={{
      display: "flex",
      flexShrink: 0,
      gap: 1,
    }}
  >
    <Tooltip title="Refresh">
      <span>
        <Button
          variant="outlined"
          onClick={handleRefresh}
          disabled={refreshing}
          aria-label="Refresh"
          sx={{
            textTransform: "none",
            borderRadius: "10px",
            minWidth: 0,
            px: 1.5,
          }}
        >
          {refreshing ? <CircularProgress size={20} color="inherit" /> : <RefreshIcon />}
        </Button>
      </span>
    </Tooltip>

    <Tooltip title="Export">
      <Button
        variant="outlined"
        onClick={handleExportInwards}
        aria-label="Export Excel"
        sx={{
          textTransform: "none",
          borderRadius: "10px",
          minWidth: 0,
          px: 1.5,
        }}
      >
        <DownloadIcon />
      </Button>
    </Tooltip>

    <Tooltip title="Print">
      <Button
        variant="outlined"
        onClick={handlePrintInwards}
        aria-label="Print"
        sx={{
          textTransform: "none",
          borderRadius: "10px",
          minWidth: 0,
          px: 1.5,
        }}
      >
        <PrintIcon />
      </Button>
    </Tooltip>
  </Box>
</Box>
<Paper
  sx={{
    mt: 3,
    width: "100%",
    borderRadius: "20px",
    border: "1px solid #E5E7EB",
    boxShadow: "0 8px 30px rgba(0,0,0,0.05)",
    overflow: "hidden",
  }}
>
  <TableContainer
  sx={{
    width: "100%",
    overflowX: "auto",
    overflowY: "visible",
    scrollbarWidth: "none",
    msOverflowStyle: "none",
    "&::-webkit-scrollbar": { display: "none" },
  }}
>
  <Table
  stickyHeader
  sx={{
    minWidth: 1900,
    tableLayout: "auto",
  }}
>
    <TableHead>
  <TableRow>
    {columns.map((column) => (
      <TableCell key={column.id} sx={headerCellSx}>
        <TableSortLabel
          active={orderBy === column.id}
          direction={orderBy === column.id ? order : "asc"}
          onClick={() => handleSort(column.id)}
          sx={{ "& .MuiTableSortLabel-icon": { opacity: orderBy === column.id ? 1 : 0.4 } }}
        >
          {column.label}
        </TableSortLabel>
      </TableCell>
    ))}

    <TableCell
      align="center"
      sx={headerCellSx}
    >
      Actions
    </TableCell>
  </TableRow>
</TableHead>

<TableBody>

{sortedRows.map((row)=>(

<TableRow key={row._id} hover>

  {/* Issue Date */}
  <TableCell sx={{ whiteSpace: "nowrap" }}>
    {row.issueDate
      ? new Date(row.issueDate)
          .toLocaleDateString("en-GB")
          .replace(/\//g, "-")
      : "-"}
  </TableCell>

  {/* Ack Date */}
  <TableCell sx={{ whiteSpace: "nowrap" }}>
    {row.acknowledgeDate
      ? new Date(row.acknowledgeDate)
          .toLocaleDateString("en-GB")
          .replace(/\//g, "-")
      : "-"}
  </TableCell>

  {/* Ack No */}
  <TableCell>
    {row.acknowledgeNumber || "-"}
  </TableCell>

  {/* Issue Memo */}
  <TableCell>
    {row.issueMemoNo || "-"}
  </TableCell>

  {/* Item */}
  <TableCell>
    {row.item || "-"}
  </TableCell>

  {/* DPC */}
  <TableCell>
    {row.dpcFrom || "-"}
  </TableCell>

  {/* Warehouse */}
  <TableCell>
    {row.warehouse || "-"}
  </TableCell>

  {/* Lorry */}
  <TableCell>
    {row.lorryNo || "-"}
  </TableCell>

  {/* Variety */}
  <TableCell>
    <Chip
      label={getVarietyInfo(row.variety).label}
      size="small"
      sx={{
        fontWeight: 700,
        fontSize: "0.78rem",
        bgcolor: getVarietyInfo(row.variety).bg,
        color: getVarietyInfo(row.variety).color,
        border: `1px solid ${getVarietyInfo(row.variety).border}`,
      }}
    />
  </TableCell>

  {/* Total Net Weight */}
  <TableCell>
    {row.totalNetWeight ?? "-"}
  </TableCell>

  {/* NBG */}
  <TableCell>
    {row.nbg ?? "-"}
  </TableCell>

  {/* ONB */}
  <TableCell>
    {row.onb ?? "-"}
  </TableCell>

  {/* SSG */}
  <TableCell>
    {row.ssg ?? "-"}
  </TableCell>

  {/* SWP */}
  <TableCell>
    {row.swp ?? "-"}
  </TableCell>

  {/* USB */}
  <TableCell>
    {row.usb ?? "-"}
  </TableCell>

  {/* Total Bags */}
  <TableCell>
    {row.totalNoOfBags ?? "-"}
  </TableCell>

  {/* Rice Outturn */}
  <TableCell>
    {row.riceOutturn != null ? `${String(row.riceOutturn).replace("%", "")}%` : "-"}
  </TableCell>

  {/* Rice Due */}
  <TableCell>
    {row.totalRiceDue != null ? Number(row.totalRiceDue).toLocaleString() : "-"}
  </TableCell>

  {/* Actions */}
  <TableCell align="center">

    <IconButton
      color="primary"
      onClick={() => handleEdit(row._id)}
    >
      <EditIcon />
    </IconButton>

    <IconButton
      color="error"
      onClick={() => handleDelete(row._id)}
    >
      <DeleteIcon />

    </IconButton>

  </TableCell>

</TableRow>

))}

</TableBody>
</Table>

</TableContainer>

</Paper>
<Snackbar
  open={deleteSuccess}
  autoHideDuration={5000}
  onClose={() =>
    setDeleteSuccess(false)
  }
  anchorOrigin={{
    vertical: "top",
    horizontal: "right",
  }}
>
  <Alert
    severity="success"
    variant="filled"
    onClose={() =>
      setDeleteSuccess(false)
    }
    sx={{
      width: "100%",
    }}
  >
    Inward Deleted Successfully
  </Alert>
</Snackbar>
</Box>
</Box>
);
}
