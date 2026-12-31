
import { useMemo, useState } from "react";

import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  IconButton,
  MenuItem,
  Paper,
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
  CancelOutlined,
  CheckCircle,
  Refresh,
  Search,
  VisibilityOutlined,
} from "@mui/icons-material";

import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import {
  confirmAdminOrder,
  getAdminOrderById,
  getAdminOrders,
  getAdminOrderEvents,
  rejectAdminOrder,
} from "../../services/order.service";

import OrderStatusChip from "../../components/admin/orders/OrderStatusChip";

const STATUS_OPTIONS = [
  { value: "all", label: "All statuses" },
  {
    value: "pending_confirmation",
    label: "Pending Confirmation",
  },
  { value: "paid", label: "Paid" },
  { value: "rejected", label: "Rejected" },
  { value: "cancelled", label: "Cancelled" },
  { value: "refunded", label: "Refunded" },
];

const formatDate = (value) => {
  if (!value) return "—";

  let date;

  if (typeof value?.toDate === "function") {
    date = value.toDate();
  } else if (typeof value?.seconds === "number") {
    date = new Date(value.seconds * 1000);
  } else if (typeof value?._seconds === "number") {
    date = new Date(value._seconds * 1000);
  } else {
    date = new Date(value);
  }

  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
};

const formatMoney = (amount, currency = "USD") => {
  if (typeof amount !== "number") return "—";

  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
  }).format(amount / 100);
};

const getPlanName = (order) => {
  return (
    order.planSnapshot?.name ||
    order.targetPlanId ||
    "Unknown plan"
  );
};

const getEventPresentation = (event) => {
  const metadata = event.metadata || {};

  switch (event.eventType) {
    case "order_created":
      return {
        title: "Order Created",
        description: "Order đã được tạo thành công.",
      };

    case "payment_confirmed":
      return {
        title: "Payment Confirmed",
        description: `Thanh toán đã được xác nhận bằng phương thức ${
          metadata.confirmationMethod || "manual"
        }.`,
      };

    case "order_rejected":
      return {
        title: "Order Rejected",
        description:
          metadata.rejectionReason || "Order đã bị từ chối.",
      };

    case "entitlement_granted":
      return {
        title: "Entitlement Granted",
        description:
          Array.isArray(metadata.courseIds) &&
          metadata.courseIds.length > 0
            ? `Đã cấp quyền truy cập ${metadata.courseIds.length} khóa học: ${metadata.courseIds.join(", ")}`
            : "Hệ thống đã xử lý cấp quyền truy cập.",
      };

    default:
      return {
        title: event.eventType || "Unknown Event",
        description: "Một hoạt động đã được ghi nhận.",
      };
  }
};

const getActorLabel = (event) => {
  switch (event.actorType) {
    case "admin":
      return "Admin";
    case "system":
      return "System";
    case "user":
      return "User";
    default:
      return event.actorType || "Unknown";
  }
};

export default function OrderManagementPage() {
  const queryClient = useQueryClient();

  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  const [selectedOrderId, setSelectedOrderId] = useState(null);
  const [confirmTarget, setConfirmTarget] = useState(null);
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [actionError, setActionError] = useState("");

  const {
    data: orders = [],
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ["admin-orders", statusFilter],
    queryFn: () => getAdminOrders(statusFilter),
    staleTime: 30 * 1000,
    refetchOnWindowFocus: false,
  });

  const {
    data: selectedOrder,
    isLoading: isDetailLoading,
    isError: isDetailError,
    error: detailError,
  } = useQuery({
    queryKey: ["admin-order", selectedOrderId],
    queryFn: () => getAdminOrderById(selectedOrderId),
    enabled: Boolean(selectedOrderId),
    staleTime: 30 * 1000,
  });

  const {
  data: orderEvents = [],
  isLoading: isEventsLoading,
  isError: isEventsError,
  error: eventsError,
  refetch: refetchOrderEvents,
} = useQuery({
  queryKey: ["admin-order-events", selectedOrderId],
  queryFn: () => getAdminOrderEvents(selectedOrderId),
  enabled: Boolean(selectedOrderId),
  staleTime: 30 * 1000,
  refetchOnWindowFocus: false,
});

  const invalidateOrders = async () => {
  await Promise.all([
    queryClient.invalidateQueries({
      queryKey: ["admin-orders"],
    }),
    queryClient.invalidateQueries({
      queryKey: ["admin-order"],
    }),
    queryClient.invalidateQueries({
      queryKey: ["admin-order-events"],
    }),
  ]);
};

  const confirmMutation = useMutation({
    mutationFn: confirmAdminOrder,
    onSuccess: async () => {
      await invalidateOrders();
      setConfirmTarget(null);
      setActionError("");
    },
    onError: (error) => {
      setActionError(error.message || "Unable to confirm order.");
    },
  });

  const rejectMutation = useMutation({
    mutationFn: rejectAdminOrder,
    onSuccess: async () => {
      await invalidateOrders();
      setRejectTarget(null);
      setRejectionReason("");
      setActionError("");
    },
    onError: (error) => {
      setActionError(error.message || "Unable to reject order.");
    },
  });

  const filteredOrders = useMemo(() => {
    const normalizedSearch = searchTerm.trim().toLowerCase();

    return orders.filter((order) => {
      if (!normalizedSearch) return true;

      return (
        order.id?.toLowerCase().includes(normalizedSearch) ||
        order.userId?.toLowerCase().includes(normalizedSearch) ||
        order.targetPlanId?.toLowerCase().includes(normalizedSearch) ||
        order.planSnapshot?.name?.toLowerCase().includes(normalizedSearch)
      );
    });
  }, [orders, searchTerm]);

  const paginatedOrders = filteredOrders.slice(
    page * rowsPerPage,
    page * rowsPerPage + rowsPerPage
  );

  const closeConfirmDialog = () => {
    if (confirmMutation.isPending) return;

    setConfirmTarget(null);
    setActionError("");
  };

  const closeRejectDialog = () => {
    if (rejectMutation.isPending) return;

    setRejectTarget(null);
    setRejectionReason("");
    setActionError("");
  };

  const handleReject = () => {
    const reason = rejectionReason.trim();

    if (!reason) {
      setActionError("Please enter a rejection reason.");
      return;
    }

    rejectMutation.mutate({
      orderId: rejectTarget.id,
      rejectionReason: reason,
    });
  };

  if (isLoading) {
    return (
      <Box
        sx={{
          minHeight: "50vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box>
      {/* Page Header */}
      <Stack
        direction={{ xs: "column", sm: "row" }}
        justifyContent="space-between"
        alignItems={{ xs: "stretch", sm: "center" }}
        spacing={2}
        sx={{ mb: 3 }}
      >
        <Box>
          <Typography variant="h5" fontWeight={700}>
            Order Management
          </Typography>

          <Typography color="text.secondary" sx={{ mt: 0.5 }}>
            Quản lý đơn hàng và xác nhận thanh toán của người dùng.
          </Typography>
        </Box>

        <Button
          variant="outlined"
          startIcon={<Refresh />}
          onClick={() => refetch()}
          disabled={isFetching}
        >
          Refresh
        </Button>
      </Stack>

      {/* Errors */}
      {isError && (
        <Alert
          severity="error"
          sx={{ mb: 3 }}
          action={
            <Button
              color="inherit"
              size="small"
              onClick={() => refetch()}
            >
              Retry
            </Button>
          }
        >
          {error?.message || "Unable to load orders."}
        </Alert>
      )}

      {actionError && !confirmTarget && !rejectTarget && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {actionError}
        </Alert>
      )}

      {/* Filters */}
      <Paper variant="outlined" sx={{ p: 2, mb: 3 }}>
        <Stack
          direction={{ xs: "column", md: "row" }}
          spacing={2}
        >
          <TextField
            fullWidth
            size="small"
            placeholder="Search by order ID, user ID or plan..."
            value={searchTerm}
            onChange={(event) => {
              setSearchTerm(event.target.value);
              setPage(0);
            }}
            slotProps={{
              input: {
                startAdornment: (
                  <Search
                    fontSize="small"
                    sx={{ mr: 1, color: "text.secondary" }}
                  />
                ),
              },
            }}
          />

          <TextField
            select
            size="small"
            label="Order Status"
            value={statusFilter}
            onChange={(event) => {
              setStatusFilter(event.target.value);
              setPage(0);
            }}
            sx={{ minWidth: { xs: "100%", md: 220 } }}
          >
            {STATUS_OPTIONS.map((option) => (
              <MenuItem key={option.value} value={option.value}>
                {option.label}
              </MenuItem>
            ))}
          </TextField>
        </Stack>
      </Paper>

      {/* Order Table */}
      <TableContainer component={Paper} variant="outlined">
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Order ID</TableCell>
              <TableCell>Customer</TableCell>
              <TableCell>Plan</TableCell>
              <TableCell>Order Type</TableCell>
              <TableCell>Amount</TableCell>
              <TableCell>Status</TableCell>
              <TableCell>Created At</TableCell>
              <TableCell align="right">Actions</TableCell>
            </TableRow>
          </TableHead>

          <TableBody>
            {paginatedOrders.map((order) => (
              <TableRow key={order.id} hover>
                <TableCell>
                  <Typography
                    variant="body2"
                    fontWeight={600}
                    sx={{ maxWidth: 150, overflowWrap: "anywhere" }}
                  >
                    {order.id}
                  </Typography>
                </TableCell>

                <TableCell>
                  <Typography
                    variant="body2"
                    sx={{ maxWidth: 140, overflowWrap: "anywhere" }}
                  >
                    {order.userId || "—"}
                  </Typography>
                </TableCell>

                <TableCell>{getPlanName(order)}</TableCell>

                <TableCell>
                  {order.orderType === "upgrade"
                    ? "Upgrade"
                    : "Purchase"}
                </TableCell>

                <TableCell>
                  <Typography fontWeight={600}>
                    {formatMoney(order.amount, order.currency)}
                  </Typography>
                </TableCell>

                <TableCell>
                  <OrderStatusChip status={order.status} />
                </TableCell>

                <TableCell>
                  {formatDate(order.createdAt)}
                </TableCell>

                <TableCell align="right">
                  <Stack
                    direction="row"
                    spacing={0.5}
                    justifyContent="flex-end"
                  >
                    <IconButton
                      size="small"
                      color="primary"
                      title="View order details"
                      onClick={() => {
                        setActionError("");
                        setSelectedOrderId(order.id);
                      }}
                    >
                      <VisibilityOutlined fontSize="small" />
                    </IconButton>

                    {order.status === "pending_confirmation" && (
                      <>
                        <IconButton
                          size="small"
                          color="success"
                          title="Confirm payment"
                          onClick={() => {
                            setActionError("");
                            setConfirmTarget(order);
                          }}
                        >
                          <CheckCircle fontSize="small" />
                        </IconButton>

                        <IconButton
                          size="small"
                          color="error"
                          title="Reject order"
                          onClick={() => {
                            setActionError("");
                            setRejectTarget(order);
                          }}
                        >
                          <CancelOutlined fontSize="small" />
                        </IconButton>
                      </>
                    )}
                  </Stack>
                </TableCell>
              </TableRow>
            ))}

            {filteredOrders.length === 0 && (
              <TableRow>
                <TableCell colSpan={8}>
                  <Box sx={{ py: 5, textAlign: "center" }}>
                    <Typography color="text.secondary">
                      No orders found.
                    </Typography>
                  </Box>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>

        <TablePagination
          component="div"
          count={filteredOrders.length}
          page={page}
          onPageChange={(_, nextPage) => setPage(nextPage)}
          rowsPerPage={rowsPerPage}
          onRowsPerPageChange={(event) => {
            setRowsPerPage(Number(event.target.value));
            setPage(0);
          }}
          rowsPerPageOptions={[5, 10, 25]}
        />
      </TableContainer>

      {isFetching && (
        <Typography
          variant="caption"
          color="text.secondary"
          sx={{ display: "block", mt: 1 }}
        >
          Updating order list...
        </Typography>
      )}

      {/* Order Detail Dialog */}
      <Dialog
        open={Boolean(selectedOrderId)}
        onClose={() => setSelectedOrderId(null)}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle>Order Details</DialogTitle>

        <DialogContent dividers>
          {isDetailLoading ? (
            <Box sx={{ py: 4, display: "flex", justifyContent: "center" }}>
              <CircularProgress />
            </Box>
          ) : isDetailError ? (
            <Alert severity="error">
              {detailError?.message || "Unable to load order details."}
            </Alert>
          ) : selectedOrder ? (
            <Stack spacing={2}>
              <Box>
                <Typography variant="caption" color="text.secondary">
                  Order ID
                </Typography>
                <Typography sx={{ overflowWrap: "anywhere" }}>
                  {selectedOrder.id}
                </Typography>
              </Box>

              <Divider />

              <Box>
                <Typography variant="caption" color="text.secondary">
                  User ID
                </Typography>
                <Typography sx={{ overflowWrap: "anywhere" }}>
                  {selectedOrder.userId}
                </Typography>
              </Box>

              <Box>
                <Typography variant="caption" color="text.secondary">
                  Order Type
                </Typography>
                <Typography>
                  {selectedOrder.orderType === "upgrade"
                    ? "Upgrade"
                    : "Purchase"}
                </Typography>
              </Box>

              <Box>
                <Typography variant="caption" color="text.secondary">
                  Target Plan
                </Typography>
                <Typography>
                  {getPlanName(selectedOrder)}
                </Typography>
              </Box>

              {selectedOrder.previousPlanId && (
                <Box>
                  <Typography variant="caption" color="text.secondary">
                    Previous Plan
                  </Typography>
                  <Typography>
                    {selectedOrder.previousPlanId}
                  </Typography>
                </Box>
              )}

              <Box>
                <Typography variant="caption" color="text.secondary">
                  Amount
                </Typography>
                <Typography fontWeight={700}>
                  {formatMoney(
                    selectedOrder.amount,
                    selectedOrder.currency
                  )}
                </Typography>
              </Box>

              <Box>
                <Typography variant="caption" color="text.secondary">
                  Payment Provider
                </Typography>
                <Typography>
                  {selectedOrder.paymentProvider || "—"}
                </Typography>
              </Box>

              <Box>
                <Typography variant="caption" color="text.secondary">
                  Status
                </Typography>
                <Box sx={{ mt: 0.5 }}>
                  <OrderStatusChip status={selectedOrder.status} />
                </Box>
              </Box>

              <Divider />

              <Box>
                <Typography variant="caption" color="text.secondary">
                  Created At
                </Typography>
                <Typography>
                  {formatDate(selectedOrder.createdAt)}
                </Typography>
              </Box>

              {selectedOrder.confirmedAt && (
                <Box>
                  <Typography variant="caption" color="text.secondary">
                    Confirmed At
                  </Typography>
                  <Typography>
                    {formatDate(selectedOrder.confirmedAt)}
                  </Typography>
                </Box>
              )}

              {selectedOrder.confirmedBy && (
                <Box>
                  <Typography variant="caption" color="text.secondary">
                    Confirmed By
                  </Typography>
                  <Typography sx={{ overflowWrap: "anywhere" }}>
                    {selectedOrder.confirmedBy}
                  </Typography>
                </Box>
              )}

              {selectedOrder.rejectionReason && (
                <Alert severity="error">
                  <Typography fontWeight={600}>
                    Rejection Reason
                  </Typography>
                  {selectedOrder.rejectionReason}
                </Alert>
              )}
            </Stack>

            
          ) : null}

          <Divider sx={{ my: 1 }} />

<Box>
  <Stack
    direction="row"
    alignItems="center"
    justifyContent="space-between"
    sx={{ mb: 2 }}
  >
    <Typography variant="h6" fontWeight={700}>
      Order History
    </Typography>

    <Button
      size="small"
      startIcon={<Refresh />}
      onClick={() => refetchOrderEvents()}
      disabled={isEventsLoading}
    >
      Refresh
    </Button>
  </Stack>

  {isEventsLoading ? (
    <Box
      sx={{
        py: 3,
        display: "flex",
        justifyContent: "center",
      }}
    >
      <CircularProgress size={28} />
    </Box>
  ) : isEventsError ? (
    <Alert
      severity="error"
      action={
        <Button
          color="inherit"
          size="small"
          onClick={() => refetchOrderEvents()}
        >
          Retry
        </Button>
      }
    >
      {eventsError?.message ||
        "Unable to load order history."}
    </Alert>
  ) : orderEvents.length === 0 ? (
    <Alert severity="info">
      Chưa có lịch sử hoạt động cho Order này.
    </Alert>
  ) : (
    <Stack spacing={0}>
      {orderEvents.map((event, index) => {
        const presentation = getEventPresentation(event);
        const isLast = index === orderEvents.length - 1;

        return (
          <Stack
            key={event.id}
            direction="row"
            spacing={2}
            sx={{ minHeight: 85 }}
          >
            {/* Timeline Indicator */}
            <Box
              sx={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                width: 14,
                flexShrink: 0,
              }}
            >
              <Box
                sx={{
                  width: 12,
                  height: 12,
                  borderRadius: "50%",
                  bgcolor: "primary.main",
                  mt: 0.6,
                  flexShrink: 0,
                }}
              />

              {!isLast && (
                <Box
                  sx={{
                    width: 2,
                    flex: 1,
                    bgcolor: "divider",
                    minHeight: 45,
                  }}
                />
              )}
            </Box>

            {/* Event Content */}
            <Box sx={{ flex: 1, minWidth: 0, pb: 2 }}>
              <Typography
                variant="subtitle2"
                fontWeight={700}
              >
                {presentation.title}
              </Typography>

              <Typography
                variant="body2"
                color="text.secondary"
                sx={{
                  mt: 0.5,
                  overflowWrap: "anywhere",
                }}
              >
                {presentation.description}
              </Typography>

              <Typography
                variant="caption"
                color="text.secondary"
                sx={{ display: "block", mt: 0.8 }}
              >
                {getActorLabel(event)}
                {event.actorId ? ` · ${event.actorId}` : ""}
              </Typography>

              <Typography
                variant="caption"
                color="text.disabled"
              >
                {formatDate(event.createdAt)}
              </Typography>
            </Box>
          </Stack>
        );
      })}
    </Stack>
  )}
</Box>
        </DialogContent>

        <DialogActions>
          <Button onClick={() => setSelectedOrderId(null)}>
            Close
          </Button>
        </DialogActions>
      </Dialog>

      {/* Confirm Order Dialog */}
      <Dialog
        open={Boolean(confirmTarget)}
        onClose={closeConfirmDialog}
        fullWidth
        maxWidth="xs"
      >
        <DialogTitle>Confirm Payment</DialogTitle>

        <DialogContent>
          {actionError && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {actionError}
            </Alert>
          )}

          <Typography>
            Bạn có chắc chắn muốn xác nhận thanh toán cho Order này?
          </Typography>

          <Box sx={{ mt: 2 }}>
            <Typography variant="body2" color="text.secondary">
              Order ID
            </Typography>
            <Typography fontWeight={600} sx={{ overflowWrap: "anywhere" }}>
              {confirmTarget?.id}
            </Typography>
          </Box>

          <Box sx={{ mt: 1 }}>
            <Typography variant="body2" color="text.secondary">
              Amount
            </Typography>
            <Typography fontWeight={700}>
              {confirmTarget &&
                formatMoney(
                  confirmTarget.amount,
                  confirmTarget.currency
                )}
            </Typography>
          </Box>

          <Alert severity="info" sx={{ mt: 2 }}>
            Sau khi xác nhận, Backend sẽ tự động cấp quyền học cho người dùng.
          </Alert>
        </DialogContent>

        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button
            onClick={closeConfirmDialog}
            disabled={confirmMutation.isPending}
          >
            Cancel
          </Button>

          <Button
            variant="contained"
            color="success"
            disabled={confirmMutation.isPending}
            onClick={() => confirmMutation.mutate(confirmTarget.id)}
          >
            {confirmMutation.isPending ? "Processing..." : "Confirm Payment"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Reject Order Dialog */}
      <Dialog
        open={Boolean(rejectTarget)}
        onClose={closeRejectDialog}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle>Reject Order</DialogTitle>

        <DialogContent>
          {actionError && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {actionError}
            </Alert>
          )}

          <Typography sx={{ mb: 2 }}>
            Vui lòng nhập lý do từ chối Order này.
          </Typography>

          <TextField
            fullWidth
            multiline
            minRows={3}
            label="Rejection Reason"
            placeholder="Nhập lý do từ chối..."
            value={rejectionReason}
            onChange={(event) => {
              setRejectionReason(event.target.value);
              setActionError("");
            }}
            inputProps={{ maxLength: 1000 }}
            helperText={`${rejectionReason.length}/1000`}
          />
        </DialogContent>

        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button
            onClick={closeRejectDialog}
            disabled={rejectMutation.isPending}
          >
            Cancel
          </Button>

          <Button
            variant="contained"
            color="error"
            disabled={
              rejectMutation.isPending ||
              !rejectionReason.trim()
            }
            onClick={handleReject}
          >
            {rejectMutation.isPending ? "Processing..." : "Reject Order"}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
