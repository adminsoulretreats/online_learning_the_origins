
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Divider,
  Grid,
  Stack,
  Typography,
} from "@mui/material";

import {
  PeopleAltOutlined,
  MenuBookOutlined,
  VideoLibraryOutlined,
  ShoppingCartOutlined,
  RefreshOutlined,
  VerifiedUserOutlined,
} from "@mui/icons-material";

import { useQuery } from "@tanstack/react-query";

import { getAdminDashboard } from "../../services/admin.service";

const formatCurrency = (amount, currency = "USD") => {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
  }).format((amount || 0) / 100);
};

const formatDate = (date) => {
  if (!date) return "Unknown";

  return new Date(date).toLocaleString();
};

const getStatusColor = (status) => {
  const colors = {
    draft: "default",
    published: "success",
    archived: "warning",
    pending: "warning",
    paid: "success",
    failed: "error",
    cancelled: "default",
    refunded: "info",
  };

  return colors[status] || "default";
};

const StatCard = ({ title, value, subtitle, icon, color }) => (
  <Card variant="outlined" sx={{ height: "100%" }}>
    <CardContent>
      <Stack
        direction="row"
        justifyContent="space-between"
        alignItems="center"
      >
        <Box minWidth={0}>
          <Typography color="text.secondary" variant="body2">
            {title}
          </Typography>

          <Typography variant="h4" fontWeight={700} mt={1}>
            {value ?? 0}
          </Typography>

          {subtitle && (
            <Typography
              variant="caption"
              color="text.secondary"
              display="block"
              mt={0.5}
            >
              {subtitle}
            </Typography>
          )}
        </Box>

        <Box
          sx={{
            width: 48,
            height: 48,
            flexShrink: 0,
            borderRadius: 2,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            bgcolor: `${color}.light`,
            color: `${color}.main`,
          }}
        >
          {icon}
        </Box>
      </Stack>
    </CardContent>
  </Card>
);

const StatisticsPanel = ({ title, items }) => (
  <Card variant="outlined" sx={{ height: "100%" }}>
    <CardContent>
      <Typography variant="h6" fontWeight={600} mb={2}>
        {title}
      </Typography>

      <Stack divider={<Divider flexItem />}>
        {items.map((item) => (
          <Stack
            key={item.label}
            direction="row"
            justifyContent="space-between"
            alignItems="center"
            py={1.2}
          >
            <Typography variant="body2" color="text.secondary">
              {item.label}
            </Typography>

            <Typography variant="body2" fontWeight={600}>
              {item.value ?? 0}
            </Typography>
          </Stack>
        ))}
      </Stack>
    </CardContent>
  </Card>
);

const AdminDashboardPage = () => {
  const {
    data,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ["admin-dashboard"],
    queryFn: getAdminDashboard,
    staleTime: 60 * 1000,
    refetchOnWindowFocus: false,
  });

  if (isLoading) {
    return (
      <Box
        display="flex"
        justifyContent="center"
        alignItems="center"
        minHeight="50vh"
      >
        <CircularProgress />
      </Box>
    );
  }

  if (isError && !data) {
    return (
      <Stack spacing={2}>
        <Alert severity="error">
          {error?.message || "Unable to load dashboard data."}
        </Alert>

        <Box>
          <Button
            variant="outlined"
            startIcon={<RefreshOutlined />}
            onClick={() => refetch()}
          >
            Try again
          </Button>
        </Box>
      </Stack>
    );
  }

  const dashboard = data?.dashboard;
  const stats = dashboard?.statistics;

  if (!stats) {
    return (
      <Alert severity="warning">
        Dashboard data is unavailable.
      </Alert>
    );
  }

  return (
    <Stack spacing={3}>
      {/* Header */}
      <Stack
        direction={{ xs: "column", sm: "row" }}
        justifyContent="space-between"
        alignItems={{ xs: "flex-start", sm: "center" }}
        spacing={2}
      >
        <Box>
          <Typography variant="h4" fontWeight={700}>
            Dashboard
          </Typography>

          <Typography color="text.secondary" mt={0.5}>
            Overview of your online learning platform.
          </Typography>
        </Box>

        <Button
          variant="outlined"
          startIcon={
            isFetching
              ? <CircularProgress size={16} />
              : <RefreshOutlined />
          }
          onClick={() => refetch()}
          disabled={isFetching}
        >
          Refresh
        </Button>
      </Stack>

      {isError && (
        <Alert severity="warning">
          Unable to refresh the latest data. Showing previously loaded data.
        </Alert>
      )}

      {/* Main statistics */}
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, sm: 6, lg: 4 }}>
          <StatCard
            title="Total Users"
            value={stats.users.total}
            subtitle={`${stats.users.active} active users`}
            icon={<PeopleAltOutlined />}
            color="primary"
          />
        </Grid>

        <Grid size={{ xs: 12, sm: 6, lg: 4 }}>
          <StatCard
            title="Total Courses"
            value={stats.courses.total}
            subtitle={`${stats.courses.published} published`}
            icon={<MenuBookOutlined />}
            color="success"
          />
        </Grid>

        <Grid size={{ xs: 12, sm: 6, lg: 4 }}>
          <StatCard
            title="Total Lessons"
            value={stats.lessons.total}
            subtitle={`${stats.lessons.published} published`}
            icon={<VideoLibraryOutlined />}
            color="info"
          />
        </Grid>

        <Grid size={{ xs: 12, sm: 6, lg: 4 }}>
          <StatCard
            title="Pending Orders"
            value={stats.orders.pending}
            subtitle={`${stats.orders.total} total orders`}
            icon={<ShoppingCartOutlined />}
            color="warning"
          />
        </Grid>

        <Grid size={{ xs: 12, sm: 6, lg: 4 }}>
          <StatCard
            title="Paid Orders"
            value={stats.orders.paid}
            subtitle="Successfully paid orders"
            icon={<VerifiedUserOutlined />}
            color="success"
          />
        </Grid>

        <Grid size={{ xs: 12, sm: 6, lg: 4 }}>
          <StatCard
            title="Active Entitlements"
            value={stats.entitlements.active}
            subtitle="Active learning permissions"
            icon={<VerifiedUserOutlined />}
            color="info"
          />
        </Grid>
      </Grid>

      {/* Course and lesson statistics */}
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, md: 6 }}>
          <StatisticsPanel
            title="Course Statistics"
            items={[
              { label: "Total", value: stats.courses.total },
              { label: "Draft", value: stats.courses.draft },
              { label: "Published", value: stats.courses.published },
              { label: "Archived", value: stats.courses.archived },
            ]}
          />
        </Grid>

        <Grid size={{ xs: 12, md: 6 }}>
          <StatisticsPanel
            title="Lesson Statistics"
            items={[
              { label: "Total", value: stats.lessons.total },
              { label: "Draft", value: stats.lessons.draft },
              { label: "Published", value: stats.lessons.published },
              { label: "Archived", value: stats.lessons.archived },
            ]}
          />
        </Grid>
      </Grid>

      {/* Order statistics */}
      <StatisticsPanel
        title="Order Statistics"
        items={[
          { label: "Total", value: stats.orders.total },
          { label: "Pending", value: stats.orders.pending },
          { label: "Paid", value: stats.orders.paid },
          { label: "Failed", value: stats.orders.failed },
          { label: "Cancelled", value: stats.orders.cancelled },
          { label: "Refunded", value: stats.orders.refunded },
        ]}
      />

      {/* Recent courses */}
      <Card variant="outlined">
        <CardContent>
          <Typography variant="h6" fontWeight={600} mb={2}>
            Recent Courses
          </Typography>

          {stats.recentCourses.length === 0 ? (
            <Typography color="text.secondary" variant="body2">
              No courses available.
            </Typography>
          ) : (
            <Stack divider={<Divider flexItem />}>
              {stats.recentCourses.map((course) => (
                <Stack
                  key={course.id}
                  direction={{ xs: "column", sm: "row" }}
                  justifyContent="space-between"
                  alignItems={{ xs: "flex-start", sm: "center" }}
                  spacing={1}
                  py={1.5}
                >
                  <Box minWidth={0}>
                    <Typography fontWeight={600}>
                      {course.title}
                    </Typography>

                    <Typography
                      variant="caption"
                      color="text.secondary"
                    >
                      {course.slug}
                    </Typography>

                    <Typography
                      variant="caption"
                      display="block"
                      color="text.secondary"
                    >
                      {formatDate(course.createdAt)}
                    </Typography>
                  </Box>

                  <Chip
                    size="small"
                    label={course.status}
                    color={getStatusColor(course.status)}
                  />
                </Stack>
              ))}
            </Stack>
          )}
        </CardContent>
      </Card>

      {/* Recent orders */}
      <Card variant="outlined">
        <CardContent>
          <Typography variant="h6" fontWeight={600} mb={2}>
            Recent Orders
          </Typography>

          {stats.recentOrders.length === 0 ? (
            <Typography color="text.secondary" variant="body2">
              No orders available.
            </Typography>
          ) : (
            <Stack divider={<Divider flexItem />}>
              {stats.recentOrders.map((order) => (
                <Stack
                  key={order.id}
                  direction={{ xs: "column", sm: "row" }}
                  justifyContent="space-between"
                  alignItems={{ xs: "flex-start", sm: "center" }}
                  spacing={1}
                  py={1.5}
                >
                  <Box minWidth={0}>
                    <Typography fontWeight={600}>
                      {order.targetPlanId}
                    </Typography>

                    <Typography
                      variant="caption"
                      color="text.secondary"
                    >
                      {order.id}
                    </Typography>

                    <Typography
                      variant="caption"
                      display="block"
                      color="text.secondary"
                    >
                      {formatDate(order.createdAt)}
                    </Typography>
                  </Box>

                  <Stack alignItems="flex-start" spacing={0.5}>
                    <Typography fontWeight={600}>
                      {formatCurrency(order.amount, order.currency)}
                    </Typography>

                    <Chip
                      size="small"
                      label={order.status}
                      color={getStatusColor(order.status)}
                    />
                  </Stack>
                </Stack>
              ))}
            </Stack>
          )}
        </CardContent>
      </Card>

      <Typography variant="caption" color="text.secondary">
        Last updated: {formatDate(dashboard.generatedAt)}
      </Typography>
    </Stack>
  );
};

export default AdminDashboardPage;
