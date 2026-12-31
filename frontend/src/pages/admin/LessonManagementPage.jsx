
import { useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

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
  ArrowBack,
  EditOutlined,
  PlayCircle,
  VideoLibraryOutlined,
} from "@mui/icons-material";

import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { getCourseById } from "../../services/course.service";

import {
  archiveLesson,
  createLesson,
  getLessons,
  updateLesson,
} from "../../services/lesson.service";

import LessonVideoUpload from "../../components/admin/LessonVideoUpload";

const INITIAL_FORM = {
  title: "",
  description: "",
  order: 1,
  duration: 0,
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

const formatDuration = (seconds) => {
  const totalSeconds = Number(seconds) || 0;

  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const remainingSeconds = totalSeconds % 60;

  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }

  if (minutes > 0) {
    return `${minutes}m ${remainingSeconds}s`;
  }

  return `${remainingSeconds}s`;
};

export default function LessonManagementPage() {
  const { courseId } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingLesson, setEditingLesson] = useState(null);
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [formError, setFormError] = useState("");

  const [archiveTarget, setArchiveTarget] = useState(null);
  const [videoTarget, setVideoTarget] = useState(null);

  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [statusFilter, setStatusFilter] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");

  const courseQuery = useQuery({
    queryKey: ["admin-course", courseId],
    queryFn: () => getCourseById(courseId),
    enabled: Boolean(courseId),
    staleTime: 60 * 1000,
  });

  const lessonsQuery = useQuery({
    queryKey: ["admin-lessons", courseId],
    queryFn: () => getLessons(courseId),
    enabled: Boolean(courseId),
    staleTime: 60 * 1000,
    refetchOnWindowFocus: false,
  });

  const courseData = courseQuery.data;
  const course = courseData?.course || courseData;

  const lessons = lessonsQuery.data || [];

  const invalidateLessons = () =>
    queryClient.invalidateQueries({
      queryKey: ["admin-lessons", courseId],
    });

  const createMutation = useMutation({
    mutationFn: createLesson,
    onSuccess: async () => {
      await invalidateLessons();
      closeDialog();
    },
    onError: (error) => {
      setFormError(error.message);
    },
  });

  const updateMutation = useMutation({
    mutationFn: updateLesson,
    onSuccess: async () => {
      await invalidateLessons();
      closeDialog();
    },
    onError: (error) => {
      setFormError(error.message);
    },
  });

  const archiveMutation = useMutation({
    mutationFn: archiveLesson,
    onSuccess: async () => {
      await invalidateLessons();
      setArchiveTarget(null);
    },
  });

  const filteredLessons = useMemo(() => {
    const normalizedSearch = searchTerm.trim().toLowerCase();

    return lessons.filter((lesson) => {
      const matchesSearch =
        !normalizedSearch ||
        lesson.title?.toLowerCase().includes(normalizedSearch) ||
        lesson.videoId?.toLowerCase().includes(normalizedSearch);

      const matchesStatus =
        statusFilter === "all" ||
        lesson.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [lessons, searchTerm, statusFilter]);

  const sortedLessons = useMemo(() => {
    return [...filteredLessons].sort(
      (a, b) => Number(a.order || 0) - Number(b.order || 0)
    );
  }, [filteredLessons]);

  const paginatedLessons = sortedLessons.slice(
    page * rowsPerPage,
    page * rowsPerPage + rowsPerPage
  );

  function openCreateDialog() {
    setEditingLesson(null);

    setFormData({
      ...INITIAL_FORM,
      order: lessons.length + 1,
    });

    setFormError("");
    setDialogOpen(true);
  }

  function openEditDialog(lesson) {
    setEditingLesson(lesson);

    setFormData({
      title: lesson.title || "",
      description: lesson.description || "",
      order: lesson.order ?? 1,
      duration: lesson.duration ?? 0,
      status: lesson.status || "draft",
    });

    setFormError("");
    setDialogOpen(true);
  }

  function closeDialog() {
    setDialogOpen(false);
    setEditingLesson(null);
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
      description: formData.description.trim(),
      order: Number(formData.order),
      duration: Number(formData.duration),
      status: formData.status,
    };

    if (!payload.title) {
      setFormError("Vui lòng nhập tên bài học.");
      return;
    }

    if (
      !Number.isInteger(payload.order) ||
      payload.order < 1
    ) {
      setFormError("Thứ tự bài học phải là số nguyên lớn hơn 0.");
      return;
    }

    if (
      !Number.isInteger(payload.duration) ||
      payload.duration < 0
    ) {
      setFormError("Thời lượng phải là số nguyên không âm.");
      return;
    }

    if (editingLesson) {
      updateMutation.mutate({
        courseId,
        lessonId: editingLesson.id,
        lessonData: payload,
      });
    } else {
      createMutation.mutate({
        courseId,
        lessonData: payload,
      });
    }
  }

  const isSaving =
    createMutation.isPending ||
    updateMutation.isPending;

  if (courseQuery.isLoading || lessonsQuery.isLoading) {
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

  if (courseQuery.isError) {
    return (
      <Box>
        <Alert severity="error" sx={{ mb: 2 }}>
          {courseQuery.error?.message ||
            "Unable to load course information."}
        </Alert>

        <Button
          startIcon={<ArrowBack />}
          onClick={() => navigate("/admin/courses")}
        >
          Back to Courses
        </Button>
      </Box>
    );
  }

  return (
    <Box>
      <Button
        startIcon={<ArrowBack />}
        onClick={() => navigate("/admin/courses")}
        sx={{ mb: 2 }}
      >
        Back to Courses
      </Button>

      <Stack
        direction={{ xs: "column", sm: "row" }}
        justifyContent="space-between"
        alignItems={{ xs: "stretch", sm: "center" }}
        spacing={2}
        sx={{ mb: 3 }}
      >
        <Box>
          <Typography variant="h5" fontWeight={700}>
            Lesson Management
          </Typography>

          <Typography color="text.secondary" sx={{ mt: 0.5 }}>
            Course: {course?.title || courseId}
          </Typography>
        </Box>

        <Button
          variant="contained"
          startIcon={<Add />}
          onClick={openCreateDialog}
          disabled={course?.status === "archived"}
        >
          Add Lesson
        </Button>
      </Stack>

      {course?.status === "archived" && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          Khóa học này đã được archive. Không thể tạo bài học mới.
        </Alert>
      )}

      {lessonsQuery.isError && (
        <Alert
          severity="error"
          sx={{ mb: 2 }}
          action={
            <Button
              color="inherit"
              size="small"
              onClick={() => lessonsQuery.refetch()}
            >
              Retry
            </Button>
          }
        >
          {lessonsQuery.error?.message ||
            "Unable to load lessons."}
        </Alert>
      )}

      {archiveMutation.isError && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {archiveMutation.error?.message ||
            "Unable to archive lesson."}
        </Alert>
      )}

      <Paper variant="outlined" sx={{ p: 2, mb: 3 }}>
        <Stack
          direction={{ xs: "column", md: "row" }}
          spacing={2}
        >
          <TextField
            fullWidth
            size="small"
            label="Search lessons"
            placeholder="Search by title or video ID..."
            value={searchTerm}
            onChange={(event) => {
              setSearchTerm(event.target.value);
              setPage(0);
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
              <MenuItem
                key={option.value}
                value={option.value}
              >
                {option.label}
              </MenuItem>
            ))}
          </TextField>
        </Stack>
      </Paper>

      <TableContainer component={Paper} variant="outlined">
        <Table>
          <TableHead>
            <TableRow>
              <TableCell width={80}>Order</TableCell>
              <TableCell>Lesson</TableCell>
              <TableCell>Duration</TableCell>
              <TableCell>Video ID</TableCell>
              <TableCell>Status</TableCell>
              <TableCell align="right">Actions</TableCell>
            </TableRow>
          </TableHead>

          <TableBody>
            {paginatedLessons.map((lesson) => (
              <TableRow key={lesson.id} hover>
                <TableCell>
                  <Typography fontWeight={700}>
                    {lesson.order}
                  </Typography>
                </TableCell>

                <TableCell>
                  <Stack
                    direction="row"
                    spacing={1.5}
                    alignItems="center"
                  >
                    <PlayCircle color="action" />

                    <Box>
                      <Typography fontWeight={600}>
                        {lesson.title}
                      </Typography>

                      <Typography
                        variant="caption"
                        color="text.secondary"
                      >
                        {lesson.description || "No description"}
                      </Typography>
                    </Box>
                  </Stack>
                </TableCell>

                <TableCell>
                  {formatDuration(lesson.duration)}
                </TableCell>

                <TableCell>
                  <Typography
                    variant="body2"
                    sx={{
                      maxWidth: 150,
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {lesson.videoId || "Not assigned"}
                  </Typography>
                </TableCell>

                <TableCell>
                  <Chip
                    size="small"
                    label={lesson.status}
                    color={
                      STATUS_COLORS[lesson.status] || "default"
                    }
                  />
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
                      title="Manage video"
                      onClick={() => setVideoTarget(lesson)}
                      disabled={lesson.status === "archived"}
                    >
                      <VideoLibraryOutlined fontSize="small" />
                    </IconButton>

                    <IconButton
                      size="small"
                      color="primary"
                      title="Edit lesson"
                      onClick={() => openEditDialog(lesson)}
                    >
                      <EditOutlined fontSize="small" />
                    </IconButton>

                    {lesson.status !== "archived" && (
                      <IconButton
                        size="small"
                        color="warning"
                        title="Archive lesson"
                        onClick={() => setArchiveTarget(lesson)}
                      >
                        <ArchiveOutlined fontSize="small" />
                      </IconButton>
                    )}
                  </Stack>
                </TableCell>
              </TableRow>
            ))}

            {sortedLessons.length === 0 && (
              <TableRow>
                <TableCell colSpan={6}>
                  <Box sx={{ py: 5, textAlign: "center" }}>
                    <Typography color="text.secondary">
                      No lessons found.
                    </Typography>
                  </Box>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>

        <TablePagination
          component="div"
          count={sortedLessons.length}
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

      {/* Create / Edit Dialog */}
      <Dialog
        open={dialogOpen}
        onClose={closeDialog}
        fullWidth
        maxWidth="sm"
      >
        <Box component="form" onSubmit={handleSubmit}>
          <DialogTitle>
            {editingLesson ? "Edit Lesson" : "Create Lesson"}
          </DialogTitle>

          <DialogContent>
            <Stack spacing={2.5} sx={{ pt: 1 }}>
              {formError && (
                <Alert severity="error">
                  {formError}
                </Alert>
              )}

              <TextField
                required
                fullWidth
                label="Lesson Title"
                name="title"
                value={formData.title}
                onChange={handleFormChange}
              />

              <TextField
                fullWidth
                multiline
                minRows={3}
                label="Description"
                name="description"
                value={formData.description}
                onChange={handleFormChange}
              />

              <Stack
                direction={{ xs: "column", sm: "row" }}
                spacing={2}
              >
                <TextField
                  required
                  fullWidth
                  type="number"
                  label="Order"
                  name="order"
                  value={formData.order}
                  onChange={handleFormChange}
                  slotProps={{
                    htmlInput: { min: 1, step: 1 },
                  }}
                />

                <TextField
                  fullWidth
                  type="number"
                  label="Duration (seconds)"
                  name="duration"
                  value={formData.duration}
                  onChange={handleFormChange}
                  slotProps={{
                    htmlInput: { min: 0, step: 1 },
                  }}
                />
              </Stack>

              <TextField
                select
                fullWidth
                label="Status"
                name="status"
                value={formData.status}
                onChange={handleFormChange}
              >
                {STATUS_OPTIONS.map((option) => (
                  <MenuItem
                    key={option.value}
                    value={option.value}
                  >
                    {option.label}
                  </MenuItem>
                ))}
              </TextField>
            </Stack>
          </DialogContent>

          <DialogActions sx={{ px: 3, pb: 2 }}>
            <Button
              onClick={closeDialog}
              disabled={isSaving}
            >
              Cancel
            </Button>

            <Button
              type="submit"
              variant="contained"
              disabled={isSaving}
            >
              {isSaving
                ? "Saving..."
                : editingLesson
                  ? "Save Changes"
                  : "Create Lesson"}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>

      {/* Video Upload Dialog */}
      <LessonVideoUpload
        open={Boolean(videoTarget)}
        onClose={() => setVideoTarget(null)}
        courseId={courseId}
        lesson={videoTarget}
      />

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
        <DialogTitle>Archive Lesson</DialogTitle>

        <DialogContent>
          <Typography>
            Bạn có chắc chắn muốn archive bài học{" "}
            <strong>{archiveTarget?.title}</strong> không?
          </Typography>

          <Typography
            variant="body2"
            color="text.secondary"
            sx={{ mt: 1 }}
          >
            Bài học sẽ chuyển sang trạng thái Archived.
            Dữ liệu không bị xóa khỏi Firestore.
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
            onClick={() =>
              archiveMutation.mutate({
                courseId,
                lessonId: archiveTarget.id,
              })
            }
          >
            {archiveMutation.isPending
              ? "Archiving..."
              : "Confirm Archive"}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
