
import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";

import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Grid,
  Paper,
  Stack,
  Typography,
} from "@mui/material";

import {
  MenuBookOutlined,
  RefreshOutlined,
  SchoolOutlined,
} from "@mui/icons-material";

import { getStudentCourses } from "../../services/student/student-course.service";
import CourseCard from "../../components/student/CourseCard";

export default function MyLearningPage() {
  const navigate = useNavigate();

  const {
    data: courses = [],
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ["student-courses"],
    queryFn: getStudentCourses,
    staleTime: 60 * 1000,
    refetchOnWindowFocus: false,
  });

  const statistics = useMemo(() => {
    const enrolled = courses.filter(
      (course) => course.hasAccess === true
    ).length;

    return {
      total: courses.length,
      enrolled,
      available: courses.length - enrolled,
    };
  }, [courses]);

  const handleCourseClick = (course) => {
    navigate(`/learning/courses/${course.id}`);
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
      <Stack
        direction={{ xs: "column", sm: "row" }}
        justifyContent="space-between"
        alignItems={{ xs: "stretch", sm: "center" }}
        spacing={2}
        sx={{ mb: 3 }}
      >
        <Box>
          <Typography variant="h5" fontWeight={700}>
            My Learning
          </Typography>

          <Typography color="text.secondary" sx={{ mt: 0.5 }}>
            Khám phá khóa học và tiếp tục hành trình học tập của bạn.
          </Typography>
        </Box>

        <Button
          variant="outlined"
          startIcon={<RefreshOutlined />}
          onClick={() => refetch()}
          disabled={isFetching}
        >
          Refresh
        </Button>
      </Stack>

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
          {error?.message || "Unable to load your courses."}
        </Alert>
      )}

      {!isError && (
        <Grid container spacing={2} sx={{ mb: 4 }}>
          <Grid item xs={12} sm={4}>
            <Paper variant="outlined" sx={{ p: 2.5 }}>
              <Stack direction="row" spacing={2} alignItems="center">
                <MenuBookOutlined
                  color="primary"
                  sx={{ fontSize: 32 }}
                />

                <Box>
                  <Typography variant="body2" color="text.secondary">
                    Available courses
                  </Typography>

                  <Typography variant="h5" fontWeight={700}>
                    {statistics.total}
                  </Typography>
                </Box>
              </Stack>
            </Paper>
          </Grid>

          <Grid item xs={12} sm={4}>
            <Paper variant="outlined" sx={{ p: 2.5 }}>
              <Stack direction="row" spacing={2} alignItems="center">
                <SchoolOutlined
                  color="success"
                  sx={{ fontSize: 32 }}
                />

                <Box>
                  <Typography variant="body2" color="text.secondary">
                    My enrolled courses
                  </Typography>

                  <Typography variant="h5" fontWeight={700}>
                    {statistics.enrolled}
                  </Typography>
                </Box>
              </Stack>
            </Paper>
          </Grid>

          <Grid item xs={12} sm={4}>
            <Paper variant="outlined" sx={{ p: 2.5 }}>
              <Stack direction="row" spacing={2} alignItems="center">
                <MenuBookOutlined
                  color="action"
                  sx={{ fontSize: 32 }}
                />

                <Box>
                  <Typography variant="body2" color="text.secondary">
                    Not enrolled
                  </Typography>

                  <Typography variant="h5" fontWeight={700}>
                    {statistics.available}
                  </Typography>
                </Box>
              </Stack>
            </Paper>
          </Grid>
        </Grid>
      )}

      <Box sx={{ mb: 2 }}>
        <Typography variant="h6" fontWeight={700}>
          All Courses
        </Typography>

        <Typography variant="body2" color="text.secondary">
          Các khóa học hiện đang được cung cấp trên nền tảng.
        </Typography>
      </Box>

      {!isError && courses.length === 0 && (
        <Paper
          variant="outlined"
          sx={{
            py: 7,
            px: 2,
            textAlign: "center",
          }}
        >
          <MenuBookOutlined
            sx={{
              fontSize: 56,
              color: "text.secondary",
              mb: 1,
            }}
          />

          <Typography variant="h6" fontWeight={600}>
            No courses available
          </Typography>

          <Typography color="text.secondary" sx={{ mt: 1 }}>
            Hiện chưa có khóa học nào được xuất bản.
          </Typography>
        </Paper>
      )}

      {!isError && courses.length > 0 && (
        <Grid container spacing={3}>
          {courses.map((course) => (
            <Grid item xs={12} sm={6} lg={4} key={course.id}>
              <CourseCard
                course={course}
                onClick={handleCourseClick}
              />
            </Grid>
          ))}
        </Grid>
      )}

      {isFetching && !isLoading && (
        <Typography
          variant="caption"
          color="text.secondary"
          sx={{ display: "block", mt: 2 }}
        >
          Updating course list...
        </Typography>
      )}
    </Box>
  );
}
