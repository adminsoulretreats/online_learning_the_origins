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
  Add,
  ArchiveOutlined,
  EditOutlined,
  MenuBookOutlined,
  Search,
  VideoLibraryOutlined,
} from "@mui/icons-material";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  archiveCourse,
  createCourse,
  getCourses,
  updateCourse,
} from "../../services/course.service";

import { useNavigate } from "react-router-dom";

const INITIAL_FORM = {
  title: "",
  slug: "",
  description: "",
  thumbnail: "",
  status: "draft",
};

const STATUS_OPTIONS = [
  { value: "draft", label: "Draft" },
  { value: "published", label: "Published" },
  { value: "archived", label: "Archived" },
];

const STATUS_COLORS = {
  draft: "default",
  published: "success",
  archived: "warning",
};

const formatDate = (value) => {
  if (!value) return "—";

  const date = value?.toDate ? value.toDate() : new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(date);
};

export default function CourseManagementPage() {
  const queryClient = useQueryClient();

  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState(null);
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [formError, setFormError] = useState("");

  const [archiveTarget, setArchiveTarget] = useState(null);
  const navigate = useNavigate();
  const {
    data: courses = [],
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ["admin-courses"],
    queryFn: getCourses,
    staleTime: 60 * 1000,
    refetchOnWindowFocus: false,
  });

  const invalidateCourses = () =>
    queryClient.invalidateQueries({
      queryKey: ["admin-courses"],
    });

  const createMutation = useMutation({
    mutationFn: createCourse,
    onSuccess: async () => {
      await invalidateCourses();
      closeDialog();
    },
    onError: (error) => {
      setFormError(error.message);
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ courseId, courseData }) =>
      updateCourse(courseId, courseData),
    onSuccess: async () => {
      await invalidateCourses();
      closeDialog();
    },
    onError: (error) => {
      setFormError(error.message);
    },
  });

  const archiveMutation = useMutation({
    mutationFn: archiveCourse,
    onSuccess: async () => {
      await invalidateCourses();
      setArchiveTarget(null);
    },
  });

  const filteredCourses = useMemo(() => {
    const normalizedSearch = searchTerm.trim().toLowerCase();

    return courses.filter((course) => {
      const matchesSearch =
        !normalizedSearch ||
        course.title?.toLowerCase().includes(normalizedSearch) ||
        course.slug?.toLowerCase().includes(normalizedSearch);

      const matchesStatus =
        statusFilter === "all" || course.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [courses, searchTerm, statusFilter]);

  const paginatedCourses = filteredCourses.slice(
    page * rowsPerPage,
    page * rowsPerPage + rowsPerPage,
  );

  function openCreateDialog() {
    setEditingCourse(null);
    setFormData(INITIAL_FORM);
    setFormError("");
    setDialogOpen(true);
  }

  function openEditDialog(course) {
    setEditingCourse(course);

    setFormData({
      title: course.title || "",
      slug: course.slug || "",
      description: course.description || "",
      thumbnail: course.thumbnail || "",
      status: course.status || "draft",
    });

    setFormError("");
    setDialogOpen(true);
  }

  function closeDialog() {
    setDialogOpen(false);
    setEditingCourse(null);
    setFormData(INITIAL_FORM);
    setFormError("");
  }

  function handleFormChange(event) {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  function handleSubmit(event) {
    event.preventDefault();
    setFormError("");

    const payload = {
      title: formData.title.trim(),
      slug: formData.slug.trim(),
      description: formData.description.trim(),
      thumbnail: formData.thumbnail.trim(),
      status: formData.status,
    };

    if (!payload.title || !payload.slug || !payload.description) {
      setFormError("Vui lòng nhập đầy đủ tên, slug và mô tả khóa học.");
      return;
    }

    if (editingCourse) {
      updateMutation.mutate({
        courseId: editingCourse.id,
        courseData: payload,
      });
    } else {
      createMutation.mutate(payload);
    }
  }

  const isSaving = createMutation.isPending || updateMutation.isPending;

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
            Course Management
          </Typography>

          <Typography color="text.secondary" sx={{ mt: 0.5 }}>
            Quản lý danh sách và thông tin các khóa học.
          </Typography>
        </Box>

        <Button
          variant="contained"
          startIcon={<Add />}
          onClick={openCreateDialog}
        >
          Add Course
        </Button>
      </Stack>

      {/* Error */}
      {isError && (
        <Alert
          severity="error"
          sx={{ mb: 3 }}
          action={
            <Button color="inherit" size="small" onClick={() => refetch()}>
              Retry
            </Button>
          }
        >
          {error?.message || "Unable to load courses."}
        </Alert>
      )}

      {archiveMutation.isError && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {archiveMutation.error?.message || "Unable to archive course."}
        </Alert>
      )}

      {/* Filters */}
      <Paper sx={{ p: 2, mb: 3 }} variant="outlined">
        <Stack direction={{ xs: "column", md: "row" }} spacing={2}>
          <TextField
            fullWidth
            size="small"
            placeholder="Search by course title or slug..."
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
            label="Status"
            value={statusFilter}
            onChange={(event) => {
              setStatusFilter(event.target.value);
              setPage(0);
            }}
            sx={{ minWidth: { xs: "100%", md: 180 } }}
          >
            <MenuItem value="all">All statuses</MenuItem>

            {STATUS_OPTIONS.map((option) => (
              <MenuItem key={option.value} value={option.value}>
                {option.label}
              </MenuItem>
            ))}
          </TextField>
        </Stack>
      </Paper>

      {/* Course Table */}
      <TableContainer component={Paper} variant="outlined">
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Course</TableCell>
              <TableCell>Slug</TableCell>
              <TableCell>Status</TableCell>
              <TableCell>Created At</TableCell>
              <TableCell align="right">Actions</TableCell>
            </TableRow>
          </TableHead>

          <TableBody>
            {paginatedCourses.map((course) => (
              <TableRow key={course.id} hover>
                <TableCell>
                  <Stack direction="row" spacing={1.5} alignItems="center">
                    <Box
                      sx={{
                        width: 42,
                        height: 42,
                        borderRadius: 1,
                        bgcolor: "action.hover",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        overflow: "hidden",
                        flexShrink: 0,
                      }}
                    >
                      {course.thumbnail ? (
                        <Box
                          component="img"
                          src={course.thumbnail}
                          alt={course.title}
                          sx={{
                            width: "100%",
                            height: "100%",
                            objectFit: "cover",
                          }}
                        />
                      ) : (
                        <MenuBookOutlined color="action" />
                      )}
                    </Box>

                    <Box>
                      <Typography fontWeight={600}>{course.title}</Typography>

                      <Typography variant="caption" color="text.secondary">
                        ID: {course.id}
                      </Typography>
                    </Box>
                  </Stack>
                </TableCell>

                <TableCell>{course.slug || "—"}</TableCell>

                <TableCell>
                  <Chip
                    size="small"
                    label={course.status}
                    color={STATUS_COLORS[course.status] || "default"}
                  />
                </TableCell>

                <TableCell>{formatDate(course.createdAt)}</TableCell>

                <TableCell align="right">
                  <Stack
                    direction="row"
                    spacing={0.5}
                    justifyContent="flex-end"
                  >
                    <IconButton
                      size="small"
                      color="primary"
                      title="Edit course"
                      onClick={() => openEditDialog(course)}
                    >
                      <EditOutlined fontSize="small" />
                    </IconButton>

                    {course.status !== "archived" && (
                      <IconButton
                        size="small"
                        color="warning"
                        title="Archive course"
                        onClick={() => setArchiveTarget(course)}
                      >
                        <ArchiveOutlined fontSize="small" />
                      </IconButton>
                    )}

                    <IconButton
                      size="small"
                      color="secondary"
                      title="Manage lessons"
                      onClick={() =>
                        navigate(`/admin/courses/${course.id}/lessons`)
                      }
                    >
                      <VideoLibraryOutlined fontSize="small" />
                    </IconButton>
                  </Stack>
                </TableCell>
              </TableRow>
            ))}

            {filteredCourses.length === 0 && (
              <TableRow>
                <TableCell colSpan={5}>
                  <Box sx={{ py: 5, textAlign: "center" }}>
                    <Typography color="text.secondary">
                      No courses found.
                    </Typography>
                  </Box>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>

        <TablePagination
          component="div"
          count={filteredCourses.length}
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
          Updating course list...
        </Typography>
      )}

      {/* Create / Edit Dialog */}
      <Dialog open={dialogOpen} onClose={closeDialog} fullWidth maxWidth="sm">
        <Box component="form" onSubmit={handleSubmit}>
          <DialogTitle>
            {editingCourse ? "Edit Course" : "Create Course"}
          </DialogTitle>

          <DialogContent>
            <Stack spacing={2.5} sx={{ pt: 1 }}>
              {formError && <Alert severity="error">{formError}</Alert>}

              <TextField
                required
                fullWidth
                label="Course Title"
                name="title"
                value={formData.title}
                onChange={handleFormChange}
              />

              <TextField
                required
                fullWidth
                label="Slug"
                name="slug"
                value={formData.slug}
                onChange={handleFormChange}
                helperText="Example: personal-development"
              />

              <TextField
                required
                fullWidth
                multiline
                minRows={3}
                label="Description"
                name="description"
                value={formData.description}
                onChange={handleFormChange}
              />

              <TextField
                fullWidth
                label="Thumbnail URL"
                name="thumbnail"
                value={formData.thumbnail}
                onChange={handleFormChange}
              />

              <TextField
                select
                fullWidth
                label="Status"
                name="status"
                value={formData.status}
                onChange={handleFormChange}
              >
                {STATUS_OPTIONS.map((option) => (
                  <MenuItem key={option.value} value={option.value}>
                    {option.label}
                  </MenuItem>
                ))}
              </TextField>
            </Stack>
          </DialogContent>

          <DialogActions sx={{ px: 3, pb: 2 }}>
            <Button onClick={closeDialog} disabled={isSaving}>
              Cancel
            </Button>

            <Button type="submit" variant="contained" disabled={isSaving}>
              {isSaving
                ? "Saving..."
                : editingCourse
                  ? "Save Changes"
                  : "Create Course"}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>

      {/* Archive Confirmation */}
      <Dialog
        open={Boolean(archiveTarget)}
        onClose={() => {
          if (!archiveMutation.isPending) {
            setArchiveTarget(null);
          }
        }}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle>Archive Course</DialogTitle>

        <DialogContent>
          <Typography>
            Bạn có chắc chắn muốn archive khóa học{" "}
            <strong>{archiveTarget?.title}</strong> không?
          </Typography>

          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            Khóa học sẽ chuyển sang trạng thái Archived. Dữ liệu không bị xóa
            khỏi Firestore.
          </Typography>
        </DialogContent>

        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button
            onClick={() => setArchiveTarget(null)}
            disabled={archiveMutation.isPending}
          >
            Cancel
          </Button>

          <Button
            color="warning"
            variant="contained"
            disabled={archiveMutation.isPending}
            onClick={() => archiveMutation.mutate(archiveTarget.id)}
          >
            {archiveMutation.isPending ? "Archiving..." : "Confirm Archive"}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
