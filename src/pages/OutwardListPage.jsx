import React, {
  useState,
  useEffect,
  useMemo,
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
  TextField,
  InputAdornment,
  MenuItem,
  Chip,
} from "@mui/material";

import SearchIcon from "@mui/icons-material/Search";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import CalendarMonthIcon from "@mui/icons-material/CalendarMonth";

import Sidebar from "../components/Sidebar";
import { useNavigate } from "react-router-dom";
import { printTable } from "../utils/printTable";
import {
  getOutwards,
  deleteOutward,
} from "../services/outwardService";

const headerCellSx = {
  fontWeight: 700,
  textAlign: "center",
  whiteSpace: "nowrap",
};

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

export default function OutwardListPage() {

const navigate = useNavigate();

const [rows, setRows] = useState([]);

const [search, setSearch] = useState("");

// Selected period in YYYY-MM format (defaults to the current month)
const [selectedPeriod, setSelectedPeriod] = useState(() => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
});

const periodOptions = useMemo(() => buildPeriodOptions(), []);

const [deleteSuccess, setDeleteSuccess] =
  useState(false);

  useEffect(() => {
  loadData();
}, []);

const loadData = async () => {
  try {
    const data = await getOutwards();

    setRows(data);
  } catch (error) {
    console.log(error);
  }
};

const handleDelete = async (id) => {
  const ok = window.confirm(
    "Delete this record?"
  );

  if (!ok) return;

  try {
   await deleteOutward(id);

    setDeleteSuccess(true);

    loadData();
  } catch (error) {
    console.log(error);
  }
};

const handleEdit = (id) => {
 navigate(`/outwards?id=${id}`);
};

const filteredRows = rows.filter((row) => {

  const issueDate = row.issueDate ? new Date(row.issueDate) : null;

  const recordPeriod =
    issueDate && !Number.isNaN(issueDate.getTime())
      ? `${issueDate.getFullYear()}-${String(issueDate.getMonth() + 1).padStart(2, "0")}`
      : "";

  if (recordPeriod !== selectedPeriod) return false;

  const searchText = search.toLowerCase();

  return (

    row.issueNumber?.toLowerCase().includes(searchText) ||

    row.acknowledgeNumber?.toLowerCase().includes(searchText) ||

    row.item?.toLowerCase().includes(searchText) ||

    row.variety?.toLowerCase().includes(searchText) ||

    row.placeOfDeposit?.toLowerCase().includes(searchText) ||

    row.lorryNo?.toLowerCase().includes(searchText)

  );

});

const handlePrintOutwards = () => {
  printTable({
    title: "RICE MILL MANAGEMENT - OUTWARD TRANSACTIONS REGISTER",
    subtitle: `Total Outward Entries: ${filteredRows.length}${search ? ` | Search: "${search}"` : ""}`,
    summary: [
      { label: "Total Outward Entries", value: `${filteredRows.length}` },
      {
        label: "Total Net Weight",
        value: `${filteredRows.reduce((sum, r) => sum + (Number(r.totalNetWeight || r.netWeight) || 0), 0).toLocaleString()} Kg`,
      },
      {
        label: "Total Bags",
        value: `${filteredRows.reduce((sum, r) => sum + (Number(r.totalNoOfBags) || 0), 0).toLocaleString()} Bags`,
      },
      {
        label: "Balance Rice Due",
        value: `${filteredRows.reduce((sum, r) => sum + (Number(r.balanceRiceDue) || 0), 0).toLocaleString()} Kg`,
      },
    ],
    columns: [
      {
        label: "Issue Date",
        align: "center",
        render: (r) => (r.issueDate ? new Date(r.issueDate).toLocaleDateString("en-GB") : "-"),
      },
      { label: "Issue No", key: "issueNumber" },
      {
        label: "Ack Date",
        align: "center",
        render: (r) => (r.acknowledgeDate ? new Date(r.acknowledgeDate).toLocaleDateString("en-GB") : "-"),
      },
      { label: "Ack No", key: "acknowledgeNumber" },
      { label: "Item", key: "item" },
      { label: "Lorry No", key: "lorryNo" },
      { label: "Place of Deposit", key: "placeOfDeposit" },
      { label: "Sample No", key: "sampleNo" },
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
        render: (r) => Number(r.totalNetWeight || r.netWeight || 0).toLocaleString(),
      },
      {
        label: "Rice Due (Kg)",
        align: "right",
        render: (r) => Number(r.balanceRiceDue || 0).toLocaleString(),
      },
      { label: "ONBG", align: "center", render: (r) => r.onbg ?? "-" },
      { label: "SSG", align: "center", render: (r) => r.ssg ?? "-" },
      { label: "SWP", align: "center", render: (r) => r.swp ?? "-" },
      { label: "USB", align: "center", render: (r) => r.usb ?? "-" },
      {
        label: "Total Bags",
        align: "center",
        render: (r) => Number(r.totalNoOfBags || 0).toLocaleString(),
      },
    ],
    rows: filteredRows,
    footer: [
      { content: "TOTAL", colSpan: 9, align: "left" },
      {
        content: `${filteredRows.reduce((sum, r) => sum + (Number(r.totalNetWeight || r.netWeight) || 0), 0).toLocaleString()} Kg`,
        align: "right",
      },
      {
        content: `${filteredRows.reduce((sum, r) => sum + (Number(r.balanceRiceDue) || 0), 0).toLocaleString()} Kg`,
        align: "right",
      },
      { content: `${filteredRows.reduce((sum, r) => sum + (Number(r.onbg) || 0), 0).toLocaleString()}`, align: "center" },
      { content: `${filteredRows.reduce((sum, r) => sum + (Number(r.ssg) || 0), 0).toLocaleString()}`, align: "center" },
      { content: `${filteredRows.reduce((sum, r) => sum + (Number(r.swp) || 0), 0).toLocaleString()}`, align: "center" },
      { content: `${filteredRows.reduce((sum, r) => sum + (Number(r.usb) || 0), 0).toLocaleString()}`, align: "center" },
      { content: `${filteredRows.reduce((sum, r) => sum + (Number(r.totalNoOfBags) || 0), 0).toLocaleString()} Bags`, align: "center" },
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
    p: { xs: 2, sm: 3, md: 4 },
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
    flexWrap: "wrap",
    gap: 2,
  }}
>
  <Box
    sx={{
      display: "flex",
      alignItems: "center",
      flexWrap: "wrap",
      gap: 2,
    }}
  >
    <Typography
      variant="h6"
      fontWeight={600}
    >
      Outward Records
    </Typography>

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
  </Box>

  <Paper
    sx={{
      p: 3,
      mb: 3,
      width: "420px",
      borderRadius: "20px",
    }}
  >
  <TextField

fullWidth

placeholder="Search by Ack No, Item or Received From"

value={search}

onChange={(e)=>

setSearch(e.target.value)

}

InputProps={{

startAdornment:(

<InputAdornment position="start">

<SearchIcon/>

</InputAdornment>

)

}}

>

</TextField>
  </Paper>

  <Box
    sx={{
      display: "flex",
      gap: 2,
    }}
  >
    <Button
      variant="outlined"
      onClick={loadData}
      sx={{
        textTransform: "none",
        borderRadius: "10px", 
      }}
    >
      Refresh
    </Button>

    <Button
      variant="outlined"
      sx={{
        textTransform: "none",
        borderRadius: "10px",
      }}
    >
      Export Excel
    </Button>

    <Button
      variant="contained"
      onClick={handlePrintOutwards}
      sx={{
        bgcolor: "#111827",
        textTransform: "none",
        borderRadius: "10px",
      }}
    >
      Print
    </Button>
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
    overflowY: "auto",
    maxHeight: 600,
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

<TableCell sx={headerCellSx}>
Issue Date
</TableCell>

<TableCell sx={headerCellSx}>
Issue No
</TableCell>

<TableCell sx={headerCellSx}>
Ack Date
</TableCell>

<TableCell sx={headerCellSx}>
Ack No
</TableCell>

<TableCell sx={headerCellSx}>
Item
</TableCell>

<TableCell sx={headerCellSx}>
Lorry No
</TableCell>

<TableCell sx={headerCellSx}>
Place Of Deposit
</TableCell>

<TableCell sx={headerCellSx}>
Sample No
</TableCell>

<TableCell sx={headerCellSx}>
Variety
</TableCell>

<TableCell sx={headerCellSx}>
Total Net Weight
</TableCell>

<TableCell sx={headerCellSx}>
Balance Rice Due
</TableCell>

<TableCell sx={headerCellSx}>
ONBG
</TableCell>

<TableCell sx={headerCellSx}>
SSG
</TableCell>

<TableCell sx={headerCellSx}>
SWP
</TableCell>

<TableCell sx={headerCellSx}>
USB
</TableCell>

<TableCell sx={headerCellSx}>
No Of Bags
</TableCell>

<TableCell sx={headerCellSx}>
Total Bags
</TableCell>

<TableCell sx={headerCellSx}>
Balance Bags
</TableCell>

    <TableCell
      align="center"
      sx={headerCellSx}
    >
      Actions
    </TableCell>

</TableRow>

</TableHead>

<TableBody>

{filteredRows.map((row,index)=>(

<TableRow key={row._id} hover>

<TableCell sx={{ whiteSpace: "nowrap" }}>
{row.issueDate
? new Date(row.issueDate).toLocaleDateString("en-GB")
: "-"}
</TableCell>

<TableCell>
{row.issueNumber}
</TableCell>

<TableCell sx={{ whiteSpace: "nowrap" }}>
{row.acknowledgeDate
? new Date(row.acknowledgeDate).toLocaleDateString("en-GB")
: "-"}
</TableCell>

<TableCell>
{row.acknowledgeNumber}
</TableCell>

<TableCell>
{row.item}
</TableCell>

<TableCell>
{row.lorryNo}
</TableCell>

<TableCell>
{row.placeOfDeposit}
</TableCell>

<TableCell>
{row.sampleNo}
</TableCell>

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

<TableCell>
{row.totalNetWeight ?? row.netWeight ?? "-"}
</TableCell>

<TableCell>
{row.balanceRiceDue != null ? Number(row.balanceRiceDue).toLocaleString() : "-"}
</TableCell>

<TableCell>
{row.onbg ?? "-"}
</TableCell>

<TableCell>
{row.ssg ?? "-"}
</TableCell>

<TableCell>
{row.swp ?? "-"}
</TableCell>

<TableCell>
{row.usb ?? "-"}
</TableCell>

<TableCell>
{row.noOfBags}
</TableCell>

<TableCell>
{row.totalNoOfBags}
</TableCell>

<TableCell>
{row.balanceNoOfBags}
</TableCell>

<TableCell align="center">

<IconButton
color="primary"
onClick={()=>handleEdit(row._id)}
>

<EditIcon />

</IconButton>

<IconButton
color="error"
onClick={()=>handleDelete(row._id)}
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
    Outward Deleted Successfully
  </Alert>
</Snackbar>
</Box>
</Box>
);
}