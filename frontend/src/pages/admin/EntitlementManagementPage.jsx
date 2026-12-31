
import { useMemo, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";

import {
  Add,
  Refresh,
  Block,
} from "@mui/icons-material";

import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import {
  getAdminEntitlements,
  grantAdminEntitlement,
  revokeAdminEntitlement,
} from "../../services/entitlement.service";

const STATUS_OPTIONS = [
  { value: "", label: "Tất cả trạng thái" },
  { value: "active", label: "Đang hoạt động" },
  { value: "revoked", label: "Đã thu hồi" },
  { value: "expired", label: "Đã hết hạn" },
];

const getStatusLabel = (status) => {
  const labels = {
    active: "Đang hoạt động",
    revoked: "Đã thu hồi",
    expired: "Đã hết hạn",
  };

  return labels[status] || status || "Không xác định";
};

const getStatusColor = (status) => {
  const colors = {
    active: "success",
    revoked: "error",
    expired: "warning",
  };

  return colors[status] || "default";
};

const formatDate = (value) => {
  if (!value) return "—";

  let date;

  if (value instanceof Date) {
    date = value;
  } else if (typeof value?.toDate === "function") {
    date = value.toDate();
  } else if (typeof value === "string" || typeof value === "number") {
    date = new Date(value);
  } else if (typeof value === "object" && value._seconds) {
    date = new Date(value._seconds * 1000);
  } else if (typeof value === "object" && value.seconds) {
    date = new Date(value.seconds * 1000);
  }

  if (!date || Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("vi-VN", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(date);
};

const EntitlementManagementPage = () => {
  const queryClient = useQueryClient();

  const [filters, setFilters] = useState({
    userId: "",
    courseId: "",
    status: "",
  });

  const [appliedFilters, setAppliedFilters] = useState({
    userId: "",
    courseId: "",
    status: "",
  });

  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  const [grantDialogOpen, setGrantDialogOpen] = useState(false);
  const [revokeDialogOpen, setRevokeDialogOpen] = useState(false);

  const [grantForm, setGrantForm] = useState({
    userId: "",
    courseId: "",
    expiresAt: "",
  });

  const [selectedEntitlement, setSelectedEntitlement] = useState(null);
  const [revokeReason, setRevokeReason] = useState("");

  const [successMessage, setSuccessMessage] = useState("");
  const [actionError, setActionError] = useState("");

  const entitlementQuery = useQuery({
    queryKey: ["admin-entitlements", appliedFilters],
    queryFn: () =>
      getAdminEntitlements({
        ...appliedFilters,
        limit: 100,
      }),
  });

  const entitlements = entitlementQuery.data || [];

  const grantMutation = useMutation({
    mutationFn: grantAdminEntitlement,
    onSuccess: (result) => {
      queryClient.invalidateQueries({
        queryKey: ["admin-entitlements"],
      });

      setGrantDialogOpen(false);
      setGrantForm({
        userId: "",
        courseId: "",
        expiresAt: "",
      });

      setActionError("");

      setSuccessMessage(
        result.created
          ? "Đã cấp quyền truy cập thành công."
          : "Học viên đã có quyền truy cập khóa học này."
      );
    },
    onError: (error) => {
      setActionError(error.message || "Không thể cấp quyền.");
    },
  });

  const revokeMutation = useMutation({
    mutationFn: ({ entitlementId, reason }) =>
      revokeAdminEntitlement(entitlementId, reason),
    onSuccess: (result) => {
      queryClient.invalidateQueries({
        queryKey: ["admin-entitlements"],
      });

      setRevokeDialogOpen(false);
      setSelectedEntitlement(null);
      setRevokeReason("");
      setActionError("");

      setSuccessMessage(
        result.revoked
          ? "Đã thu hồi quyền truy cập."
          : "Quyền truy cập này đã được thu hồi trước đó."
      );
    },
    onError: (error) => {
      setActionError(error.message || "Không thể thu hồi quyền.");
    },
  });

  const visibleEntitlements = useMemo(() => {
    const start = page * rowsPerPage;

    return entitlements.slice(start, start + rowsPerPage);
  }, [entitlements, page, rowsPerPage]);

  const handleApplyFilters = () => {
    setPage(0);
    setAppliedFilters({
      userId: filters.userId.trim(),
      courseId: filters.courseId.trim(),
      status: filters.status,
    });
    setSuccessMessage("");
    setActionError("");
  };

  const handleResetFilters = () => {
    const emptyFilters = {
      userId: "",
      courseId: "",
      status: "",
    };

    setFilters(emptyFilters);
    setAppliedFilters(emptyFilters);
    setPage(0);
  };

  const handleGrant = (event) => {
    event.preventDefault();

    setActionError("");
    setSuccessMessage("");

    const payload = {
      userId: grantForm.userId.trim(),
      courseId: grantForm.courseId.trim(),
      expiresAt: grantForm.expiresAt
        ? new Date(grantForm.expiresAt).toISOString()
        : null,
    };

    grantMutation.mutate(payload);
  };

  const handleRevoke = (event) => {
    event.preventDefault();

    if (!selectedEntitlement) return;

    setActionError("");
    setSuccessMessage("");

    revokeMutation.mutate({
      entitlementId: selectedEntitlement.id,
      reason: revokeReason.trim(),
    });
  };

  const openRevokeDialog = (entitlement) => {
    setSelectedEntitlement(entitlement);
    setRevokeReason("");
    setActionError("");
    setRevokeDialogOpen(true);
  };

  const openGrantDialog = () => {
    setActionError("");
    setSuccessMessage("");
    setGrantDialogOpen(true);
  };

  const handleRefresh = () => {
    entitlementQuery.refetch();
  };

  return (
    <Box>
      <Stack
        direction={{ xs: "column", sm: "row" }}
        justifyContent="space-between"
        alignItems={{ xs: "stretch", sm: "center" }}
        spacing={2}
        sx={{ mb: 3 }}
      >
        <Box>
          <Typography variant="h5" fontWeight={700}>
            Quản lý quyền truy cập
          </Typography>

          <Typography color="text.secondary" sx={{ mt: 0.5 }}>
            Quản lý quyền học viên truy cập các khóa học.
          </Typography>
        </Box>

        <Stack direction="row" spacing={1}>
          <Button
            variant="outlined"
            startIcon={<Refresh />}
            onClick={handleRefresh}
            disabled={entitlementQuery.isFetching}
          >
            Làm mới
          </Button>

          <Button
            variant="contained"
            startIcon={<Add />}
            onClick={openGrantDialog}
          >
            Cấp quyền
          </Button>
        </Stack>
      </Stack>

      {successMessage && (
        <Alert
          severity="success"
          sx={{ mb: 2 }}
          onClose={() => setSuccessMessage("")}
        >
          {successMessage}
        </Alert>
      )}

      {actionError && (
        <Alert
          severity="error"
          sx={{ mb: 2 }}
          onClose={() => setActionError("")}
        >
          {actionError}
        </Alert>
      )}

      <Paper sx={{ p: 2, mb: 3 }}>
        <Typography fontWeight={600} sx={{ mb: 2 }}>
          Bộ lọc
        </Typography>

        <Stack
          direction={{ xs: "column", md: "row" }}
          spacing={2}
        >
          <TextField
            fullWidth
            size="small"
            label="User ID"
            value={filters.userId}
            onChange={(event) =>
              setFilters((prev) => ({
                ...prev,
                userId: event.target.value,
              }))
            }
          />

          <TextField
            fullWidth
            size="small"
            label="Course ID"
            value={filters.courseId}
            onChange={(event) =>
              setFilters((prev) => ({
                ...prev,
                courseId: event.target.value,
              }))
            }
          />

          <FormControl fullWidth size="small">
            <InputLabel>Trạng thái</InputLabel>

            <Select
              value={filters.status}
              label="Trạng thái"
              onChange={(event) =>
                setFilters((prev) => ({
                  ...prev,
                  status: event.target.value,
                }))
              }
            >
              {STATUS_OPTIONS.map((option) => (
                <MenuItem
                  key={option.value}
                  value={option.value}
                >
                  {option.label}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <Stack direction="row" spacing={1}>
            <Button
              variant="contained"
              onClick={handleApplyFilters}
            >
              Lọc
            </Button>

            <Button
              variant="outlined"
              onClick={handleResetFilters}
            >
              Đặt lại
            </Button>
          </Stack>
        </Stack>
      </Paper>

      <Paper>
        <Box sx={{ p: 2 }}>
          <Typography fontWeight={600}>
            Danh sách quyền truy cập ({entitlements.length})
          </Typography>
        </Box>

        {entitlementQuery.isLoading ? (
          <Box
            display="flex"
            justifyContent="center"
            alignItems="center"
            minHeight={220}
          >
            <CircularProgress />
          </Box>
        ) : entitlementQuery.isError ? (
          <Alert severity="error" sx={{ m: 2 }}>
            {entitlementQuery.error?.message ||
              "Không thể tải danh sách quyền truy cập."}
          </Alert>
        ) : (
          <>
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Học viên</TableCell>
                    <TableCell>Khóa học</TableCell>
                    <TableCell>Nguồn cấp</TableCell>
                    <TableCell>Trạng thái</TableCell>
                    <TableCell>Ngày cấp</TableCell>
                    <TableCell>Ngày hết hạn</TableCell>
                    <TableCell align="right">Thao tác</TableCell>
                  </TableRow>
                </TableHead>

                <TableBody>
                  {visibleEntitlements.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} align="center">
                        <Typography
                          color="text.secondary"
                          sx={{ py: 4 }}
                        >
                          Không tìm thấy quyền truy cập nào.
                        </Typography>
                      </TableCell>
                    </TableRow>
                  ) : (
                    visibleEntitlements.map((item) => (
                      <TableRow key={item.id} hover>
                        <TableCell>
                          <Typography
                            variant="body2"
                            sx={{
                              maxWidth: 170,
                              overflowWrap: "anywhere",
                            }}
                          >
                            {item.userId}
                          </Typography>
                        </TableCell>

                        <TableCell>
                          <Typography
                            variant="body2"
                            sx={{
                              maxWidth: 170,
                              overflowWrap: "anywhere",
                            }}
                          >
                            {item.courseId}
                          </Typography>
                        </TableCell>

                        <TableCell>
                          <Chip
                            size="small"
                            variant="outlined"
                            label={item.source}
                          />
                        </TableCell>

                        <TableCell>
                          <Chip
                            size="small"
                            color={getStatusColor(item.status)}
                            label={getStatusLabel(item.status)}
                          />
                        </TableCell>

                        <TableCell>
                          {formatDate(item.grantedAt)}
                        </TableCell>

                        <TableCell>
                          {item.expiresAt
                            ? formatDate(item.expiresAt)
                            : "Không thời hạn"}
                        </TableCell>

                        <TableCell align="right">
                          {item.status === "active" && (
                            <Button
                              size="small"
                              color="error"
                              startIcon={<Block />}
                              onClick={() =>
                                openRevokeDialog(item)
                              }
                            >
                              Thu hồi
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </TableContainer>

            <TablePagination
              component="div"
              count={entitlements.length}
              page={page}
              onPageChange={(_, nextPage) => setPage(nextPage)}
              rowsPerPage={rowsPerPage}
              onRowsPerPageChange={(event) => {
                setRowsPerPage(Number(event.target.value));
                setPage(0);
              }}
              rowsPerPageOptions={[10, 25, 50]}
              labelRowsPerPage="Số dòng:"
              labelDisplayedRows={({ from, to, count }) =>
                `${from}–${to} / ${count}`
              }
            />
          </>
        )}
      </Paper>

      {/* Grant entitlement dialog */}
      <Dialog
        open={grantDialogOpen}
        onClose={() => {
          if (!grantMutation.isPending) {
            setGrantDialogOpen(false);
          }
        }}
        fullWidth
        maxWidth="sm"
      >
        <Box component="form" onSubmit={handleGrant}>
          <DialogTitle>Cấp quyền truy cập</DialogTitle>

          <DialogContent>
            <Stack spacing={2} sx={{ pt: 1 }}>
              <TextField
                required
                fullWidth
                label="User ID"
                value={grantForm.userId}
                onChange={(event) =>
                  setGrantForm((prev) => ({
                    ...prev,
                    userId: event.target.value,
                  }))
                }
              />

              <TextField
                required
                fullWidth
                label="Course ID"
                value={grantForm.courseId}
                onChange={(event) =>
                  setGrantForm((prev) => ({
                    ...prev,
                    courseId: event.target.value,
                  }))
                }
              />

              <TextField
                fullWidth
                type="datetime-local"
                label="Ngày hết hạn"
                value={grantForm.expiresAt}
                onChange={(event) =>
                  setGrantForm((prev) => ({
                    ...prev,
                    expiresAt: event.target.value,
                  }))
                }
                slotProps={{
                  inputLabel: { shrink: true },
                }}
                helperText="Để trống nếu muốn cấp quyền không thời hạn."
              />
            </Stack>
          </DialogContent>

          <DialogActions sx={{ px: 3, pb: 2 }}>
            <Button
              onClick={() => setGrantDialogOpen(false)}
              disabled={grantMutation.isPending}
            >
              Hủy
            </Button>

            <Button
              type="submit"
              variant="contained"
              disabled={
                grantMutation.isPending ||
                !grantForm.userId.trim() ||
                !grantForm.courseId.trim()
              }
            >
              {grantMutation.isPending
                ? "Đang xử lý..."
                : "Xác nhận cấp quyền"}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>

      {/* Revoke entitlement dialog */}
      <Dialog
        open={revokeDialogOpen}
        onClose={() => {
          if (!revokeMutation.isPending) {
            setRevokeDialogOpen(false);
          }
        }}
        fullWidth
        maxWidth="sm"
      >
        <Box component="form" onSubmit={handleRevoke}>
          <DialogTitle>Thu hồi quyền truy cập</DialogTitle>

          <DialogContent>
            <Stack spacing={2} sx={{ pt: 1 }}>
              <Alert severity="warning">
                Bạn đang chuẩn bị thu hồi quyền truy cập khóa học
                của học viên.
              </Alert>

              {selectedEntitlement && (
                <Box>
                  <Typography variant="body2" color="text.secondary">
                    User ID
                  </Typography>

                  <Typography
                    variant="body2"
                    sx={{ overflowWrap: "anywhere" }}
                  >
                    {selectedEntitlement.userId}
                  </Typography>

                  <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{ mt: 1 }}
                  >
                    Course ID
                  </Typography>

                  <Typography
                    variant="body2"
                    sx={{ overflowWrap: "anywhere" }}
                  >
                    {selectedEntitlement.courseId}
                  </Typography>
                </Box>
              )}

              <TextField
                required
                fullWidth
                multiline
                minRows={3}
                label="Lý do thu hồi"
                value={revokeReason}
                onChange={(event) =>
                  setRevokeReason(event.target.value)
                }
                inputProps={{ maxLength: 1000 }}
                helperText={`${revokeReason.length}/1000 ký tự`}
              />
            </Stack>
          </DialogContent>

          <DialogActions sx={{ px: 3, pb: 2 }}>
            <Button
              onClick={() => setRevokeDialogOpen(false)}
              disabled={revokeMutation.isPending}
            >
              Hủy
            </Button>

            <Button
              type="submit"
              color="error"
              variant="contained"
              disabled={
                revokeMutation.isPending ||
                !revokeReason.trim()
              }
            >
              {revokeMutation.isPending
                ? "Đang xử lý..."
                : "Xác nhận thu hồi"}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>
    </Box>
  );
};

export default EntitlementManagementPage;
