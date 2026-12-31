import { useNavigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";

import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Paper,
  Stack,
  Typography,
} from "@mui/material";

import { ArrowBack, LockOutlined, PlayArrow } from "@mui/icons-material";

import { getStudentCourse } from "../../services/student/student-course.service";

export default function CourseOverviewPage() {
  const { courseId } = useParams();
  const navigate = useNavigate();

  const {
    data: course,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ["student-course", courseId],
    queryFn: () => getStudentCourse(courseId),
    enabled: Boolean(courseId),
    staleTime: 60 * 1000,
    refetchOnWindowFocus: false,
  });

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

  if (isError) {
    return (
      <Box>
        <Button
          startIcon={<ArrowBack />}
          onClick={() => navigate("/learning")}
          sx={{ mb: 2 }}
        >
          Back to My Learning
        </Button>

        <Alert
          severity="error"
          action={
            <Button color="inherit" size="small" onClick={() => refetch()}>
              Retry
            </Button>
          }
        >
          {error?.message || "Unable to load course information."}
        </Alert>
      </Box>
    );
  }

  const hasAccess = course?.hasAccess === true;

  return (
    <Box>
      <Button
        startIcon={<ArrowBack />}
        onClick={() => navigate("/learning")}
        sx={{ mb: 3 }}
      >
        Back to My Learning
      </Button>

      <Paper variant="outlined" sx={{ overflow: "hidden" }}>
        {course.thumbnail && (
          <Box
            component="img"
            src={course.thumbnail}
            alt={course.title}
            sx={{
              width: "100%",
              maxHeight: 360,
              objectFit: "cover",
              display: "block",
            }}
          />
        )}

        <Box sx={{ p: { xs: 2.5, sm: 4 } }}>
          <Typography variant="h4" fontWeight={700}>
            {course.title}
          </Typography>

          <Typography
            color="text.secondary"
            sx={{
              mt: 2,
              whiteSpace: "pre-line",
              lineHeight: 1.8,
            }}
          >
            {course.description || "No description available."}
          </Typography>

          <Stack
            direction={{ xs: "column", sm: "row" }}
            spacing={2}
            alignItems={{ xs: "stretch", sm: "center" }}
            sx={{ mt: 4 }}
          >
            {hasAccess ? (
              <Button
                variant="contained"
                onClick={() => navigate(`/learning/courses/${courseId}/learn`)}
              >
                Start Learning
              </Button>
            ) : (
              <Button
                variant="outlined"
                size="large"
                startIcon={<LockOutlined />}
                disabled
              >
                No Course Access
              </Button>
            )}

            <Typography
              variant="body2"
              color={hasAccess ? "success.main" : "text.secondary"}
            >
              {hasAccess
                ? "Bạn đã có quyền truy cập khóa học này."
                : "Bạn chưa có quyền truy cập khóa học này."}
            </Typography>
          </Stack>
        </Box>
      </Paper>
    </Box>
  );
}
