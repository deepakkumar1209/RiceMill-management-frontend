import React, {
  useState,
  useEffect,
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
  Chip,
} from "@mui/material";

import SearchIcon from "@mui/icons-material/Search";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";

import Sidebar from "../components/Sidebar";
import { useNavigate } from "react-router-dom";
import { printTable } from "../utils/printTable";
import {
  getInwards,
  deleteInward,
} from "../services/inwardService";

const headerCellSx = {
  fontWeight: 700,
  textAlign: "center",
  whiteSpace: "nowrap",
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

const [deleteSuccess, setDeleteSuccess] =
  useState(false);

  useEffect(() => {
  loadData();
}, []);

const loadData = async () => {
  try {
    const data = await getInwards();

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

const filteredRows = rows.filter((row) => {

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
    rows: filteredRows,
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
    flexWrap: "nowrap",
    gap: 2,
  }}
>
  <Typography
    variant="h6"
    fontWeight={600}
  >
    Inward Records
  </Typography>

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
      onClick={handlePrintInwards}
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

    <TableCell sx={headerCellSx}>Issue Date</TableCell>

    <TableCell sx={headerCellSx}>Ack Date</TableCell>

    <TableCell sx={headerCellSx}>Ack No</TableCell>

    <TableCell sx={headerCellSx}>Issue Memo</TableCell>

    <TableCell sx={headerCellSx}>Item</TableCell>

    <TableCell sx={headerCellSx}>Godown</TableCell>

    <TableCell sx={headerCellSx}>Warehouse</TableCell>

    <TableCell sx={headerCellSx}>Lorry No</TableCell>

    <TableCell sx={headerCellSx}>Variety</TableCell>

    <TableCell sx={headerCellSx}>Total Net Weight</TableCell>

    <TableCell sx={headerCellSx}>NBG</TableCell>

    <TableCell sx={headerCellSx}>ONB</TableCell>

    <TableCell sx={headerCellSx}>SSG</TableCell>

    <TableCell sx={headerCellSx}>SWP</TableCell>

    <TableCell sx={headerCellSx}>USB</TableCell>

    <TableCell sx={headerCellSx}>Total Bags</TableCell>

    <TableCell sx={headerCellSx}>Rice Outturn</TableCell>

    <TableCell sx={headerCellSx}>Rice Due</TableCell>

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