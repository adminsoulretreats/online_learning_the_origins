import { useMemo, useState } from "react";

import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Divider,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  Tab,
  Tabs,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";

import {
  AddOutlined,
  Delete,
  MenuBookOutlined,
  WorkspacePremiumOutlined,
} from "@mui/icons-material";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  getPlans,
  getPlanCourses,
  assignCourseToPlan,
  unassignCourseFromPlan,
} from "../../services/plan.service";

import { getCourses } from "../../services/course.service";

const PLAN_CONFIG = {
  basic_5: {
    label: "Thấu hiểu bản thân",
    color: "primary",
    description: "Basic learning access",
  },
  premium_10: {
    label: "Nâng tầm tư duy",
    color: "secondary",
    description: "Full learning access",
  },
};

const formatPrice = (price, currency) => {
  const amount = Number(price || 0) / 100;

  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency || "USD",
  }).format(amount);
};

export default function PlanManagementPage() {
  const queryClient = useQueryClient();

  const [selectedPlan, setSelectedPlan] = useState("basic_5");

  const [addDialogOpen, setAddDialogOpen] = useState(false);

  const [removeTarget, setRemoveTarget] = useState(null);

  const [selectedCourseId, setSelectedCourseId] = useState("");

  const [actionError, setActionError] = useState("");

  // Fetch plans.
  const plansQuery = useQuery({
    queryKey: ["admin", "plans"],
    queryFn: getPlans,
  });

  // Fetch all courses.
  const coursesQuery = useQuery({
    queryKey: ["admin", "courses"],
    queryFn: getCourses,
  });

  // Fetch courses assigned to selected plan.
  const planCoursesQuery = useQuery({
    queryKey: ["admin", "plans", selectedPlan, "courses"],
    queryFn: () => getPlanCourses(selectedPlan),
    enabled: Boolean(selectedPlan),
  });

  const basicCoursesQuery = useQuery({
    queryKey: ["admin", "plans", "basic_5", "courses"],
    queryFn: () => getPlanCourses("basic_5"),
    enabled: selectedPlan === "premium_10",
  });

  const basicCourseIds = useMemo(
    () => new Set((basicCoursesQuery.data || []).map((item) => item.courseId)),
    [basicCoursesQuery.data],
  );

  const plans = plansQuery.data || [];
  const allCourses = coursesQuery.data || [];
  const assignedCourses = planCoursesQuery.data || [];

  const currentPlan = plans.find((plan) => plan.id === selectedPlan);

  // Course IDs already assigned to the selected plan.
  const assignedCourseIds = useMemo(
    () => new Set(assignedCourses.map((item) => item.courseId)),
    [assignedCourses],
  );

  // Courses available for assignment.
  const availableCourses = useMemo(
    () =>
      allCourses.filter(
        (course) =>
          course.status === "published" && !assignedCourseIds.has(course.id),
      ),
    [allCourses, assignedCourseIds],
  );

  // Assign course mutation.
  const assignMutation = useMutation({
    mutationFn: assignCourseToPlan,

    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["admin", "plans"],
      });

      setAddDialogOpen(false);
      setSelectedCourseId("");
      setActionError("");
    },

    onError: (error) => {
      setActionError(error.message);
    },
  });

  // Remove course mutation.
  const removeMutation = useMutation({
    mutationFn: unassignCourseFromPlan,

    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["admin", "plans"],
      });

      setRemoveTarget(null);
      setActionError("");
    },

    onError: (error) => {
      setActionError(error.message);
    },
  });

  const handleAssignCourse = () => {
    if (!selectedCourseId) return;

    setActionError("");

    assignMutation.mutate({
      planId: selectedPlan,
      courseId: selectedCourseId,
    });
  };

  const handleRemoveCourse = () => {
    if (!removeTarget) return;

    setActionError("");

    removeMutation.mutate({
      planId: selectedPlan,
      courseId: removeTarget.courseId,
    });
  };

  const handleOpenAddDialog = () => {
    setSelectedCourseId("");
    setActionError("");
    setAddDialogOpen(true);
  };

  const handleOpenRemoveDialog = (course) => {
    setActionError("");
    setRemoveTarget(course);
  };

  const handleCloseAddDialog = () => {
    if (assignMutation.isPending) return;

    setAddDialogOpen(false);
    setSelectedCourseId("");
    setActionError("");
  };

  const handleCloseRemoveDialog = () => {
    if (removeMutation.isPending) return;

    setRemoveTarget(null);
    setActionError("");
  };

  // Loading state.
  if (plansQuery.isLoading || coursesQuery.isLoading) {
    return (
      <Box
        sx={{
          minHeight: 300,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <CircularProgress />
      </Box>
    );
  }

  // Error state.
  if (plansQuery.isError || coursesQuery.isError) {
    return (
      <Alert severity="error">
        Unable to load plan management data.{" "}
        {plansQuery.error?.message || coursesQuery.error?.message}
      </Alert>
    );
  }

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
          <Typography variant="h4" fontWeight={700}>
            Plan Management
          </Typography>

          <Typography color="text.secondary">
            Manage course access for each subscription plan.
          </Typography>
        </Box>

        <Button
          variant="contained"
          startIcon={<AddOutlined />}
          onClick={handleOpenAddDialog}
          disabled={availableCourses.length === 0 || planCoursesQuery.isLoading}
        >
          Assign Course
        </Button>
      </Stack>

      {/* Plan cards */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "1fr",
            md: "repeat(2, 1fr)",
          },
          gap: 2,
          mb: 3,
        }}
      >
        {plans.map((plan) => {
          const config = PLAN_CONFIG[plan.id] || {
            label: plan.name,
            color: "default",
            description: "",
          };

          const isSelected = selectedPlan === plan.id;

          return (
            <Card
              key={plan.id}
              variant="outlined"
              onClick={() => {
                setSelectedPlan(plan.id);
                setActionError("");
              }}
              sx={{
                cursor: "pointer",
                borderWidth: isSelected ? 2 : 1,
                borderColor: isSelected ? `${config.color}.main` : "divider",
                transition: "all 0.2s",
                "&:hover": {
                  borderColor: `${config.color}.main`,
                },
              }}
            >
              <CardContent>
                <Stack
                  direction="row"
                  alignItems="center"
                  justifyContent="space-between"
                >
                  <Box>
                    <Typography variant="h5" fontWeight={700}>
                      {config.label}
                    </Typography>

                    <Typography variant="body2" color="text.secondary">
                      {config.description}
                    </Typography>
                  </Box>

                  <WorkspacePremiumOutlined
                    color={config.color}
                    sx={{ fontSize: 38 }}
                  />
                </Stack>

                <Typography variant="h4" fontWeight={700} sx={{ mt: 2 }}>
                  {formatPrice(plan.price, plan.currency)}
                </Typography>

                <Chip
                  size="small"
                  label={plan.status === "active" ? "Active" : "Inactive"}
                  color={plan.status === "active" ? "success" : "default"}
                  sx={{ mt: 1 }}
                />
              </CardContent>
            </Card>
          );
        })}
      </Box>

      {/* Selected plan content */}
      <Card variant="outlined">
        <CardContent>
          <Stack
            direction={{ xs: "column", sm: "row" }}
            justifyContent="space-between"
            alignItems={{ xs: "stretch", sm: "center" }}
            spacing={2}
            sx={{ mb: 2 }}
          >
            <Box>
              <Typography variant="h6" fontWeight={700}>
                {currentPlan?.name || selectedPlan}
              </Typography>

              <Typography variant="body2" color="text.secondary">
                Manage courses assigned to this plan.
              </Typography>
            </Box>

            <Chip
              icon={<MenuBookOutlined />}
              label={`${assignedCourses.length} courses`}
              color="primary"
              variant="outlined"
            />
          </Stack>

          <Divider sx={{ mb: 2 }} />

          <Tabs
            value={selectedPlan}
            onChange={(_, value) => {
              setSelectedPlan(value);
              setActionError("");
            }}
            sx={{ mb: 2 }}
          >
            {plans.map((plan) => (
              <Tab
                key={plan.id}
                value={plan.id}
                label={PLAN_CONFIG[plan.id]?.label || plan.name}
              />
            ))}
          </Tabs>

          {actionError && (
            <Alert
              severity="error"
              sx={{ mb: 2 }}
              onClose={() => setActionError("")}
            >
              {actionError}
            </Alert>
          )}

          {planCoursesQuery.isLoading ? (
            <Box sx={{ py: 5, textAlign: "center" }}>
              <CircularProgress />
            </Box>
          ) : planCoursesQuery.isError ? (
            <Alert severity="error">
              Unable to load assigned courses. {planCoursesQuery.error?.message}
            </Alert>
          ) : assignedCourses.length === 0 ? (
            <Alert severity="info">
              No courses have been assigned to this plan.
            </Alert>
          ) : (
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Course</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell>Slug</TableCell>
                    <TableCell align="right">Actions</TableCell>
                  </TableRow>
                </TableHead>

                <TableBody>
                  {assignedCourses.map((item) => {
                    const course = item.course;

                    if (!course) return null;

                    const inherited =
                      selectedPlan === "premium_10" &&
                      basicCourseIds.has(item.courseId);

                    return (
                      <TableRow key={item.id} hover>
                        <TableCell>
                          <Typography fontWeight={600}>
                            {course.title}
                          </Typography>

                          <Typography variant="caption" color="text.secondary">
                            {course.id}
                          </Typography>
                        </TableCell>

                        <TableCell>
                          <Chip
                            size="small"
                            label={course.status}
                            color={
                              course.status === "published"
                                ? "success"
                                : "default"
                            }
                          />
                        </TableCell>

                        <TableCell>{course.slug}</TableCell>

                        <TableCell align="right">
                          {inherited ? (
                            <Chip
                              label="Inherited from Basic"
                              size="small"
                              color="info"
                              variant="outlined"
                            />
                          ) : (
                            <Button
                              color="error"
                              size="small"
                              startIcon={<Delete />}
                              onClick={() => handleOpenRemoveDialog(item)}
                            >
                              Remove
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </CardContent>
      </Card>

      {/* Assign course dialog */}
      <Dialog
        open={addDialogOpen}
        onClose={handleCloseAddDialog}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle>Assign Course</DialogTitle>

        <DialogContent>
          <DialogContentText sx={{ mb: 2 }}>
            Select a published course to assign to{" "}
            <strong>{currentPlan?.name}</strong>.
          </DialogContentText>

          <FormControl fullWidth>
            <InputLabel id="course-select-label">Course</InputLabel>

            <Select
              labelId="course-select-label"
              value={selectedCourseId}
              label="Course"
              onChange={(event) => setSelectedCourseId(event.target.value)}
            >
              {availableCourses.map((course) => (
                <MenuItem key={course.id} value={course.id}>
                  {course.title}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          {selectedPlan === "basic_5" && (
            <Alert severity="info" sx={{ mt: 2 }}>
              Assigning a course to Basic will automatically make it available
              to Premium.
            </Alert>
          )}
        </DialogContent>

        <DialogActions>
          <Button
            onClick={handleCloseAddDialog}
            disabled={assignMutation.isPending}
          >
            Cancel
          </Button>

          <Button
            variant="contained"
            onClick={handleAssignCourse}
            disabled={!selectedCourseId || assignMutation.isPending}
          >
            {assignMutation.isPending ? "Assigning..." : "Confirm"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Remove course dialog */}
      <Dialog
        open={Boolean(removeTarget)}
        onClose={handleCloseRemoveDialog}
        fullWidth
        maxWidth="xs"
      >
        <DialogTitle>Remove Course Access</DialogTitle>

        <DialogContent>
          <DialogContentText>
            Are you sure you want to remove{" "}
            <strong>{removeTarget?.course?.title}</strong> from{" "}
            <strong>{currentPlan?.name}</strong>?
          </DialogContentText>
        </DialogContent>

        <DialogActions>
          <Button
            onClick={handleCloseRemoveDialog}
            disabled={removeMutation.isPending}
          >
            Cancel
          </Button>

          <Button
            color="error"
            variant="contained"
            onClick={handleRemoveCourse}
            disabled={removeMutation.isPending}
          >
            {removeMutation.isPending ? "Removing..." : "Remove"}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
