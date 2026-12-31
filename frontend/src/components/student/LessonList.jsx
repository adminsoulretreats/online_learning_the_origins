
import {
  Box,
  Divider,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Paper,
  Typography,
} from "@mui/material";

import {
  PlayCircle,
  OndemandVideo,
} from "@mui/icons-material";

const formatDuration = (seconds = 0) => {
  const totalSeconds = Number(seconds) || 0;

  if (totalSeconds <= 0) return "Video lesson";

  const minutes = Math.floor(totalSeconds / 60);
  const remainingSeconds = totalSeconds % 60;

  if (minutes === 0) {
    return `${remainingSeconds}s`;
  }

  if (remainingSeconds === 0) {
    return `${minutes} min`;
  }

  return `${minutes} min ${remainingSeconds}s`;
};

export default function LessonList({
  lessons = [],
  selectedLessonId,
  onSelectLesson,
}) {
  return (
    <Paper
      variant="outlined"
      sx={{
        borderRadius: 2,
        overflow: "hidden",
      }}
    >
      <Box sx={{ p: 2 }}>
        <Typography variant="h6" fontWeight={700}>
          Course Content
        </Typography>

        <Typography variant="body2" color="text.secondary">
          {lessons.length} lessons
        </Typography>
      </Box>

      <Divider />

      <List disablePadding>
        {lessons.map((lesson, index) => {
          const selected = lesson.id === selectedLessonId;

          return (
            <Box key={lesson.id}>
              <ListItemButton
                selected={selected}
                onClick={() => onSelectLesson(lesson)}
                sx={{
                  px: 2,
                  py: 1.5,
                  alignItems: "flex-start",
                  "&.Mui-selected": {
                    bgcolor: "action.selected",
                  },
                }}
              >
                <ListItemIcon
                  sx={{
                    minWidth: 36,
                    mt: 0.5,
                    color: selected ? "primary.main" : "text.secondary",
                  }}
                >
                  {selected ? (
                    <PlayCircle />
                  ) : (
                    <OndemandVideo />
                  )}
                </ListItemIcon>

                <ListItemText
                  primary={
                    <Typography
                      variant="body2"
                      fontWeight={selected ? 700 : 500}
                    >
                      {index + 1}. {lesson.title}
                    </Typography>
                  }
                  secondary={formatDuration(lesson.duration)}
                />
              </ListItemButton>

              {index < lessons.length - 1 && <Divider />}
            </Box>
          );
        })}
      </List>
    </Paper>
  );
}
