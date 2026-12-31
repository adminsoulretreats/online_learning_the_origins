
import { useMemo, useState } from "react";

import {
  Alert,
  Avatar,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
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
  Person,
  Refresh,
  Visibility,
  ManageAccounts,
} from "@mui/icons-material";

import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import {
  getAdminUsers,
  getAdminUserById,
  updateAdminUserStatus,
} from "../../services/user.service";

const STATUS_OPTIONS = [
  { value: "", label: "Tất cả trạng thái" },
  { value: "active", label: "Đang hoạt động" },
  { value: "suspended", label: "Tạm khóa" },
  { value: "disabled", label: "Đã vô hiệu hóa" },
];

const getStatusLabel = (status) => {
  const labels = {
    active: "Đang hoạt động",
    suspended: "Tạm khóa",
    disabled: "Đã vô hiệu hóa",
  };

  return labels[status] || status || "Không xác định";
};

const getStatusColor = (status) => {
  const colors = {
    active: "success",
    suspended: "warning",
    disabled: "error",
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
  } else if (
    typeof value === "string" ||
    typeof value === "number"
  ) {
    date = new Date(value);
  } else if (
    typeof value === "object" &&
    typeof value._seconds === "number"
  ) {
    date = new Date(value._seconds * 1000);
  } else if (
    typeof value === "object" &&
    typeof value.seconds === "number"
  ) {
    date = new Date(value.seconds * 1000);
  }

  if (!date || Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("vi-VN", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(date);
};

const formatAmount = (amount, currency = "VND") => {
  if (amount === undefined || amount === null) return "—";

  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
};

const getOrderStatusLabel = (status) => {
  const labels = {
    pending_confirmation: "Chờ xác nhận",
    paid: "Đã thanh toán",
    rejected: "Đã từ chối",
    cancelled: "Đã hủy",
    refunded: "Đã hoàn tiền",
  };

  return labels[status] || status || "Không xác định";
};

const getOrderStatusColor = (status) => {
  const colors = {
    pending_confirmation: "warning",
    paid: "success",
    rejected: "error",
    cancelled: "default",
    refunded: "info",
  };

  return colors[status] || "default";
};

const UserManagementPage = () => {
  const queryClient = useQueryClient();

  const [filters, setFilters] = useState({
    userId: "",
    email: "",
    accountStatus: "",
  });

  const [appliedFilters, setAppliedFilters] = useState({
    userId: "",
    email: "",
    accountStatus: "",
  });

  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  const [selectedUserId, setSelectedUserId] = useState(null);
  const [detailDialogOpen, setDetailDialogOpen] = useState(false);

  const [statusDialogOpen, setStatusDialogOpen] = useState(false);
  const [statusUser, setStatusUser] = useState(null);
  const [newAccountStatus, setNewAccountStatus] = useState("");

  const [successMessage, setSuccessMessage] = useState("");
  const [actionError, setActionError] = useState("");

  // User list query
  const userQuery = useQuery({
    queryKey: ["admin-users", appliedFilters],
    queryFn: () =>
      getAdminUsers({
        ...appliedFilters,
        limit: 100,
      }),
  });

  const users = userQuery.data || [];

  // User detail query
  const userDetailQuery = useQuery({
    queryKey: ["admin-user-detail", selectedUserId],
    queryFn: () => getAdminUserById(selectedUserId),
    enabled: Boolean(selectedUserId) && detailDialogOpen,
  });

  const selectedUser = userDetailQuery.data;

  // Update account status mutation
  const statusMutation = useMutation({
    mutationFn: ({ userId, accountStatus }) =>
      updateAdminUserStatus(userId, accountStatus),

    onSuccess: (result) => {
      queryClient.invalidateQueries({
        queryKey: ["admin-users"],
      });

      queryClient.invalidateQueries({
        queryKey: ["admin-user-detail", statusUser?.uid],
      });

      setStatusDialogOpen(false);
      setStatusUser(null);
      setNewAccountStatus("");
      setActionError("");

      setSuccessMessage(
        result.updated
          ? "Đã cập nhật trạng thái tài khoản thành công."
          : "Trạng thái tài khoản không thay đổi."
      );
    },

    onError: (error) => {
      setActionError(
        error.message || "Không thể cập nhật trạng thái tài khoản."
      );
    },
  });

  const visibleUsers = useMemo(() => {
    const start = page * rowsPerPage;

    return users.slice(start, start + rowsPerPage);
  }, [users, page, rowsPerPage]);

  const handleApplyFilters = () => {
    setPage(0);

    setAppliedFilters({
      userId: filters.userId.trim(),
      email: filters.email.trim(),
      accountStatus: filters.accountStatus,
    });

    setSuccessMessage("");
    setActionError("");
  };

  const handleResetFilters = () => {
    const emptyFilters = {
      userId: "",
      email: "",
      accountStatus: "",
    };

    setFilters(emptyFilters);
    setAppliedFilters(emptyFilters);
    setPage(0);
    setSuccessMessage("");
    setActionError("");
  };

  const handleRefresh = () => {
    userQuery.refetch();

    if (selectedUserId && detailDialogOpen) {
      userDetailQuery.refetch();
    }
  };

  const openDetailDialog = (user) => {
    setSelectedUserId(user.uid);
    setDetailDialogOpen(true);
    setActionError("");
  };

  const closeDetailDialog = () => {
    setDetailDialogOpen(false);
    setSelectedUserId(null);
  };

  const openStatusDialog = (user) => {
    setStatusUser(user);
    setNewAccountStatus(user.accountStatus);
    setActionError("");
    setSuccessMessage("");
    setStatusDialogOpen(true);
  };

  const closeStatusDialog = () => {
    if (statusMutation.isPending) return;

    setStatusDialogOpen(false);
    setStatusUser(null);
    setNewAccountStatus("");
  };

  const handleUpdateStatus = (event) => {
    event.preventDefault();

    if (!statusUser || !newAccountStatus) return;

    setActionError("");
    setSuccessMessage("");

    statusMutation.mutate({
      userId: statusUser.uid,
      accountStatus: newAccountStatus,
    });
  };

  const orders = selectedUser?.orders || [];
  const entitlements = selectedUser?.entitlements || [];

  return (
    <Box>
      {/* Page header */}
      <Stack
        direction={{ xs: "column", sm: "row" }}
        justifyContent="space-between"
        alignItems={{ xs: "stretch", sm: "center" }}
        spacing={2}
        sx={{ mb: 3 }}
      >
        <Box>
          <Typography variant="h5" fontWeight={700}>
            Quản lý người dùng
          </Typography>

          <Typography color="text.secondary" sx={{ mt: 0.5 }}>
            Quản lý tài khoản và trạng thái hoạt động của học viên.
          </Typography>
        </Box>

        <Button
          variant="outlined"
          startIcon={<Refresh />}
          onClick={handleRefresh}
          disabled={userQuery.isFetching}
        >
          Làm mới
        </Button>
      </Stack>

      {/* Notifications */}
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

      {/* Filters */}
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
            label="Email"
            type="email"
            value={filters.email}
            onChange={(event) =>
              setFilters((prev) => ({
                ...prev,
                email: event.target.value,
              }))
            }
          />

          <FormControl fullWidth size="small">
            <InputLabel>Trạng thái</InputLabel>

            <Select
              value={filters.accountStatus}
              label="Trạng thái"
              onChange={(event) =>
                setFilters((prev) => ({
                  ...prev,
                  accountStatus: event.target.value,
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

      {/* User table */}
      <Paper>
        <Box sx={{ p: 2 }}>
          <Typography fontWeight={600}>
            Danh sách học viên ({users.length})
          </Typography>
        </Box>

        {userQuery.isLoading ? (
          <Box
            display="flex"
            justifyContent="center"
            alignItems="center"
            minHeight={220}
          >
            <CircularProgress />
          </Box>
        ) : userQuery.isError ? (
          <Alert severity="error" sx={{ m: 2 }}>
            {userQuery.error?.message ||
              "Không thể tải danh sách người dùng."}
          </Alert>
        ) : (
          <>
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Học viên</TableCell>
                    <TableCell>User ID</TableCell>
                    <TableCell>Ngày đăng ký</TableCell>
                    <TableCell>Trạng thái</TableCell>
                    <TableCell align="right">Thao tác</TableCell>
                  </TableRow>
                </TableHead>

                <TableBody>
                  {visibleUsers.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} align="center">
                        <Typography
                          color="text.secondary"
                          sx={{ py: 4 }}
                        >
                          Không tìm thấy học viên nào.
                        </Typography>
                      </TableCell>
                    </TableRow>
                  ) : (
                    visibleUsers.map((user) => (
                      <TableRow key={user.uid} hover>
                        <TableCell>
                          <Stack
                            direction="row"
                            spacing={1.5}
                            alignItems="center"
                          >
                            <Avatar
                              src={user.photoURL || undefined}
                              alt={user.displayName || user.email || ""}
                              sx={{ width: 36, height: 36 }}
                            >
                              <Person />
                            </Avatar>

                            <Box sx={{ minWidth: 0 }}>
                              <Typography
                                variant="body2"
                                fontWeight={600}
                              >
                                {user.displayName || "Chưa cập nhật tên"}
                              </Typography>

                              <Typography
                                variant="caption"
                                color="text.secondary"
                                sx={{ overflowWrap: "anywhere" }}
                              >
                                {user.email || "Chưa có email"}
                              </Typography>
                            </Box>
                          </Stack>
                        </TableCell>

                        <TableCell>
                          <Typography
                            variant="body2"
                            sx={{
                              maxWidth: 180,
                              overflowWrap: "anywhere",
                            }}
                          >
                            {user.uid}
                          </Typography>
                        </TableCell>

                        <TableCell>
                          {formatDate(user.createdAt)}
                        </TableCell>

                        <TableCell>
                          <Chip
                            size="small"
                            color={getStatusColor(user.accountStatus)}
                            label={getStatusLabel(user.accountStatus)}
                          />
                        </TableCell>

                        <TableCell align="right">
                          <Stack
                            direction="row"
                            spacing={0.5}
                            justifyContent="flex-end"
                          >
                            <Button
                              size="small"
                              startIcon={<Visibility />}
                              onClick={() => openDetailDialog(user)}
                            >
                              Chi tiết
                            </Button>

                            <Button
                              size="small"
                              color="primary"
                              startIcon={<ManageAccounts />}
                              onClick={() => openStatusDialog(user)}
                            >
                              Trạng thái
                            </Button>
                          </Stack>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </TableContainer>

            <TablePagination
              component="div"
              count={users.length}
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

      {/* User detail dialog */}
      <Dialog
        open={detailDialogOpen}
        onClose={closeDetailDialog}
        fullWidth
        maxWidth="lg"
      >
        <DialogTitle>Chi tiết người dùng</DialogTitle>

        <DialogContent dividers>
          {userDetailQuery.isLoading ? (
            <Box
              display="flex"
              justifyContent="center"
              alignItems="center"
              minHeight={220}
            >
              <CircularProgress />
            </Box>
          ) : userDetailQuery.isError ? (
            <Alert severity="error">
              {userDetailQuery.error?.message ||
                "Không thể tải thông tin người dùng."}
            </Alert>
          ) : selectedUser ? (
            <Stack spacing={3}>
              {/* Profile */}
              <Box>
                <Typography fontWeight={700} sx={{ mb: 2 }}>
                  Thông tin tài khoản
                </Typography>

                <Stack
                  direction={{ xs: "column", sm: "row" }}
                  spacing={2}
                  alignItems={{ xs: "flex-start", sm: "center" }}
                >
                  <Avatar
                    src={selectedUser.photoURL || undefined}
                    alt={selectedUser.displayName || ""}
                    sx={{ width: 64, height: 64 }}
                  >
                    <Person />
                  </Avatar>

                  <Box>
                    <Typography variant="h6" fontWeight={600}>
                      {selectedUser.displayName || "Chưa cập nhật tên"}
                    </Typography>

                    <Typography color="text.secondary">
                      {selectedUser.email || "Chưa có email"}
                    </Typography>

                    <Chip
                      size="small"
                      sx={{ mt: 1 }}
                      color={getStatusColor(selectedUser.accountStatus)}
                      label={getStatusLabel(selectedUser.accountStatus)}
                    />
                  </Box>
                </Stack>

                <Divider sx={{ my: 2 }} />

                <Stack spacing={1}>
                  <Typography variant="body2">
                    <strong>User ID:</strong> {selectedUser.uid}
                  </Typography>

                  <Typography variant="body2">
                    <strong>Role:</strong> {selectedUser.role}
                  </Typography>

                  <Typography variant="body2">
                    <strong>Ngày đăng ký:</strong>{" "}
                    {formatDate(selectedUser.createdAt)}
                  </Typography>

                  <Typography variant="body2">
                    <strong>Cập nhật lần cuối:</strong>{" "}
                    {formatDate(selectedUser.updatedAt)}
                  </Typography>
                </Stack>

                <Box sx={{ mt: 2 }}>
                  <Button
                    variant="outlined"
                    size="small"
                    startIcon={<ManageAccounts />}
                    onClick={() => openStatusDialog(selectedUser)}
                  >
                    Thay đổi trạng thái
                  </Button>
                </Box>
              </Box>

              <Divider />

              {/* Orders */}
              <Box>
                <Typography fontWeight={700} sx={{ mb: 2 }}>
                  Lịch sử đơn hàng ({orders.length})
                </Typography>

                {orders.length === 0 ? (
                  <Typography
                    color="text.secondary"
                    variant="body2"
                  >
                    Người dùng chưa có đơn hàng.
                  </Typography>
                ) : (
                  <TableContainer component={Paper} variant="outlined">
                    <Table size="small">
                      <TableHead>
                        <TableRow>
                          <TableCell>Order ID</TableCell>
                          <TableCell>Gói</TableCell>
                          <TableCell>Số tiền</TableCell>
                          <TableCell>Trạng thái</TableCell>
                          <TableCell>Ngày tạo</TableCell>
                        </TableRow>
                      </TableHead>

                      <TableBody>
                        {orders.map((order) => (
                          <TableRow
                            key={order.id}
                            hover
                          >
                            <TableCell>
                              <Typography
                                variant="body2"
                                sx={{ overflowWrap: "anywhere" }}
                              >
                                {order.id}
                              </Typography>
                            </TableCell>

                            <TableCell>
                              {order.planId || "—"}
                            </TableCell>

                            <TableCell>
                              {formatAmount(
                                order.amount,
                                order.currency || "VND"
                              )}
                            </TableCell>

                            <TableCell>
                              <Chip
                                size="small"
                                color={getOrderStatusColor(order.status)}
                                label={getOrderStatusLabel(order.status)}
                              />
                            </TableCell>

                            <TableCell>
                              {formatDate(order.createdAt)}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </TableContainer>
                )}
              </Box>

              <Divider />

              {/* Entitlements */}
              <Box>
                <Typography fontWeight={700} sx={{ mb: 2 }}>
                  Quyền truy cập khóa học ({entitlements.length})
                </Typography>

                {entitlements.length === 0 ? (
                  <Typography
                    color="text.secondary"
                    variant="body2"
                  >
                    Người dùng chưa có quyền truy cập khóa học.
                  </Typography>
                ) : (
                  <TableContainer component={Paper} variant="outlined">
                    <Table size="small">
                      <TableHead>
                        <TableRow>
                          <TableCell>Course ID</TableCell>
                          <TableCell>Nguồn cấp</TableCell>
                          <TableCell>Trạng thái</TableCell>
                          <TableCell>Ngày cấp</TableCell>
                          <TableCell>Ngày hết hạn</TableCell>
                        </TableRow>
                      </TableHead>

                      <TableBody>
                        {entitlements.map((entitlement) => (
                          <TableRow
                            key={entitlement.id}
                            hover
                          >
                            <TableCell>
                              <Typography
                                variant="body2"
                                sx={{ overflowWrap: "anywhere" }}
                              >
                                {entitlement.courseId}
                              </Typography>
                            </TableCell>

                            <TableCell>
                              {entitlement.source || "—"}
                            </TableCell>

                            <TableCell>
                              <Chip
                                size="small"
                                color={getStatusColor(entitlement.status)}
                                label={getStatusLabel(entitlement.status)}
                              />
                            </TableCell>

                            <TableCell>
                              {formatDate(entitlement.grantedAt)}
                            </TableCell>

                            <TableCell>
                              {entitlement.expiresAt
                                ? formatDate(entitlement.expiresAt)
                                : "Không thời hạn"}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </TableContainer>
                )}
              </Box>
            </Stack>
          ) : (
            <Alert severity="info">
              Không có dữ liệu người dùng.
            </Alert>
          )}
        </DialogContent>

        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={closeDetailDialog}>
            Đóng
          </Button>
        </DialogActions>
      </Dialog>

      {/* Update account status dialog */}
      <Dialog
        open={statusDialogOpen}
        onClose={closeStatusDialog}
        fullWidth
        maxWidth="sm"
      >
        <Box component="form" onSubmit={handleUpdateStatus}>
          <DialogTitle>Thay đổi trạng thái tài khoản</DialogTitle>

          <DialogContent>
            <Stack spacing={2} sx={{ pt: 1 }}>
              {statusUser && (
                <Box>
                  <Typography variant="body2" color="text.secondary">
                    Người dùng
                  </Typography>

                  <Typography fontWeight={600}>
                    {statusUser.displayName || statusUser.email || statusUser.uid}
                  </Typography>

                  <Typography
                    variant="caption"
                    color="text.secondary"
                    sx={{ overflowWrap: "anywhere" }}
                  >
                    {statusUser.uid}
                  </Typography>
                </Box>
              )}

              <Alert severity="warning">
                Thay đổi trạng thái sẽ ảnh hưởng đến khả năng sử dụng
                các chức năng yêu cầu tài khoản đang hoạt động.
              </Alert>

              <FormControl fullWidth>
                <InputLabel>Trạng thái mới</InputLabel>

                <Select
                  value={newAccountStatus}
                  label="Trạng thái mới"
                  onChange={(event) =>
                    setNewAccountStatus(event.target.value)
                  }
                >
                  {STATUS_OPTIONS.filter((option) => option.value).map(
                    (option) => (
                      <MenuItem
                        key={option.value}
                        value={option.value}
                      >
                        {option.label}
                      </MenuItem>
                    )
                  )}
                </Select>
              </FormControl>
            </Stack>
          </DialogContent>

          <DialogActions sx={{ px: 3, pb: 2 }}>
            <Button
              onClick={closeStatusDialog}
              disabled={statusMutation.isPending}
            >
              Hủy
            </Button>

            <Button
              type="submit"
              variant="contained"
              disabled={
                statusMutation.isPending ||
                !statusUser ||
                !newAccountStatus ||
                newAccountStatus === statusUser.accountStatus
              }
            >
              {statusMutation.isPending
                ? "Đang xử lý..."
                : "Xác nhận thay đổi"}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>
    </Box>
  );
};

export default UserManagementPage;
