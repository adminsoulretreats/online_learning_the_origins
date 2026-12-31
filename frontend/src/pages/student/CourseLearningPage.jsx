
import { useEffect, useMemo } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";

import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Container,
  Divider,
  Paper,
  Stack,
  Typography,
} from "@mui/material";

import {
  ArrowBack,
  ArrowBackIosNew,
  ArrowForwardIos,
} from "@mui/icons-material";

import {
  getStudentCourse,
  getStudentLessons,
  getStudentLessonPlayback,
} from "../../services/student/student-course.service";

import LessonList from "../../components/student/LessonList";
import BunnyVideoPlayer from "../../components/student/BunnyVideoPlayer";

export default function CourseLearningPage() {
  const { courseId, lessonId } = useParams();
  const navigate = useNavigate();

  // Course information
  const {
    data: course,
    isLoading: courseLoading,
    isError: courseError,
    error: courseErrorMessage,
    refetch: refetchCourse,
  } = useQuery({
    queryKey: ["student-course", courseId],
    queryFn: () => getStudentCourse(courseId),
    enabled: Boolean(courseId),
    staleTime: 60 * 1000,
    refetchOnWindowFocus: false,
  });

  // Published lessons
  const {
    data: lessons = [],
    isLoading: lessonsLoading,
    isError: lessonsError,
    error: lessonsErrorMessage,
    refetch: refetchLessons,
  } = useQuery({
    queryKey: ["student-lessons", courseId],
    queryFn: () => getStudentLessons(courseId),
    enabled: Boolean(courseId),
    staleTime: 60 * 1000,
    refetchOnWindowFocus: false,
  });

  const selectedLesson = useMemo(() => {
    return lessons.find((lesson) => lesson.id === lessonId) || null;
  }, [lessons, lessonId]);

  // Automatically select the first lesson.
  // If the URL contains an invalid lesson ID, fall back to the first lesson.
  useEffect(() => {
    if (lessonsLoading || lessonsError || lessons.length === 0) {
      return;
    }

    if (!lessonId || !selectedLesson) {
      navigate(
        `/learning/courses/${encodeURIComponent(courseId)}/learn/${encodeURIComponent(lessons[0].id)}`,
        { replace: true }
      );
    }
  }, [
    courseId,
    lessonId,
    lessons,
    lessonsLoading,
    lessonsError,
    navigate,
    selectedLesson,
  ]);

  // Request a short-lived Bunny playback URL only for the selected lesson.
  const {
    data: playback,
    isLoading: playbackLoading,
    isError: playbackError,
    error: playbackErrorMessage,
    refetch: refetchPlayback,
  } = useQuery({
    queryKey: ["student-lesson-playback", courseId, lessonId],
    queryFn: () => getStudentLessonPlayback(courseId, lessonId),
    enabled: Boolean(courseId && lessonId && selectedLesson),
    staleTime: 4 * 60 * 1000,
    refetchOnWindowFocus: false,
    retry: false,
  });

  const selectedIndex = lessons.findIndex(
    (lesson) => lesson.id === lessonId
  );

  const goToLesson = (lesson) => {
    if (!lesson?.id) return;

    navigate(
      `/learning/courses/${encodeURIComponent(courseId)}/learn/${encodeURIComponent(lesson.id)}`
    );
  };

  const goToPreviousLesson = () => {
    if (selectedIndex > 0) {
      goToLesson(lessons[selectedIndex - 1]);
    }
  };

  const goToNextLesson = () => {
    if (selectedIndex >= 0 && selectedIndex < lessons.length - 1) {
      goToLesson(lessons[selectedIndex + 1]);
    }
  };

  const pageLoading = courseLoading || lessonsLoading;

  if (pageLoading) {
    return (
      <Box
        sx={{
          minHeight: "60vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <CircularProgress />
      </Box>
    );
  }

  if (courseError || lessonsError) {
    return (
      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Alert
          severity="error"
          action={
            <Button
              color="inherit"
              size="small"
              onClick={() => {
                refetchCourse();
                refetchLessons();
              }}
            >
              Retry
            </Button>
          }
        >
          {courseError
            ? courseErrorMessage?.message || "Unable to load course."
            : lessonsErrorMessage?.message || "Unable to load lessons."}
        </Alert>
      </Container>
    );
  }

  if (!course) {
    return (
      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Alert severity="warning">
          Course not found.
        </Alert>
      </Container>
    );
  }

  if (!course.hasAccess) {
    return (
      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Alert severity="warning">
          You do not have access to this course.
        </Alert>

        <Button
          sx={{ mt: 2 }}
          startIcon={<ArrowBack />}
          onClick={() => navigate(`/learning/courses/${courseId}`)}
        >
          Back to Course
        </Button>
      </Container>
    );
  }

  if (lessons.length === 0) {
    return (
      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Button
          startIcon={<ArrowBack />}
          onClick={() => navigate(`/learning/courses/${courseId}`)}
          sx={{ mb: 3 }}
        >
          Back to Course
        </Button>

        <Alert severity="info">
          This course does not have any published lessons yet.
        </Alert>
      </Container>
    );
  }

  return (
    <Container maxWidth="xl" sx={{ py: { xs: 2, md: 4 } }}>
      <Button
        startIcon={<ArrowBack />}
        onClick={() => navigate(`/learning/courses/${courseId}`)}
        sx={{ mb: 3 }}
      >
        Back to Course Overview
      </Button>

      <Typography
        variant="h5"
        fontWeight={700}
        sx={{ mb: 1 }}
      >
        {course.title}
      </Typography>

      {course.description && (
        <Typography
          variant="body2"
          color="text.secondary"
          sx={{ mb: 3 }}
        >
          {course.description}
        </Typography>
      )}

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "1fr",
            md: "minmax(0, 1fr) 340px",
          },
          gap: 3,
          alignItems: "start",
        }}
      >
        {/* Main lesson area */}
        <Box sx={{ minWidth: 0 }}>
          {selectedLesson ? (
            <>
              <BunnyVideoPlayer
                embedUrl={playback?.embedUrl}
                loading={playbackLoading}
                error={
                  playbackError
                    ? playbackErrorMessage?.message ||
                      "Unable to load this lesson video."
                    : null
                }
              />

              {playbackError && (
                <Button
                  size="small"
                  onClick={() => refetchPlayback()}
                  sx={{ mt: 1 }}
                >
                  Retry video
                </Button>
              )}

              <Paper
                variant="outlined"
                sx={{ p: { xs: 2, md: 3 }, mt: 2, borderRadius: 2 }}
              >
                <Typography variant="h6" fontWeight={700}>
                  {selectedLesson.title}
                </Typography>

                {selectedLesson.description && (
                  <Typography
                    variant="body1"
                    color="text.secondary"
                    sx={{ mt: 1, whiteSpace: "pre-line" }}
                  >
                    {selectedLesson.description}
                  </Typography>
                )}

                <Divider sx={{ my: 2 }} />

                <Stack
                  direction={{ xs: "column", sm: "row" }}
                  justifyContent="space-between"
                  spacing={2}
                >
                  <Button
                    variant="outlined"
                    startIcon={<ArrowBackIosNew />}
                    disabled={selectedIndex <= 0}
                    onClick={goToPreviousLesson}
                  >
                    Previous Lesson
                  </Button>

                  <Button
                    variant="contained"
                    endIcon={<ArrowForwardIos />}
                    disabled={selectedIndex === lessons.length - 1}
                    onClick={goToNextLesson}
                  >
                    Next Lesson
                  </Button>
                </Stack>
              </Paper>
            </>
          ) : (
            <Alert severity="info">
              Loading lesson...
            </Alert>
          )}
        </Box>

        {/* Lesson navigation */}
        <Box sx={{ minWidth: 0 }}>
          <LessonList
            lessons={lessons}
            selectedLessonId={lessonId}
            onSelectLesson={goToLesson}
          />
        </Box>
      </Box>
    </Container>
  );
}
