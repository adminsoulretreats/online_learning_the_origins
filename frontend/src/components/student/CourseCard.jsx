
import {
  Box,
  Button,
  Card,
  CardActions,
  CardContent,
  CardMedia,
  Chip,
  Typography,
} from "@mui/material";

import {
  MenuBookOutlined,
  PlayArrow,
  LockOutlined,
} from "@mui/icons-material";

export default function CourseCard({ course, onClick }) {
  const hasAccess = course.hasAccess === true;

  return (
    <Card
      variant="outlined"
      sx={{
        height: "100%",
        display: "flex",
        flexDirection: "column",
        borderRadius: 2,
        overflow: "hidden",
        transition: "transform 0.2s, box-shadow 0.2s",
        "&:hover": {
          transform: "translateY(-3px)",
          boxShadow: 3,
        },
      }}
    >
      {course.thumbnail ? (
        <CardMedia
          component="img"
          height="180"
          image={course.thumbnail}
          alt={course.title}
          sx={{ objectFit: "cover" }}
        />
      ) : (
        <Box
          sx={{
            height: 180,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            bgcolor: "action.hover",
          }}
        >
          <MenuBookOutlined
            sx={{
              fontSize: 64,
              color: "text.secondary",
            }}
          />
        </Box>
      )}

      <CardContent sx={{ flexGrow: 1 }}>
        <Box sx={{ mb: 1.5 }}>
          <Chip
            size="small"
            icon={
              hasAccess ? (
                <PlayArrow />
              ) : (
                <LockOutlined />
              )
            }
            label={hasAccess ? "Enrolled" : "Not enrolled"}
            color={hasAccess ? "success" : "default"}
          />
        </Box>

        <Typography
          variant="h6"
          fontWeight={700}
          sx={{
            mb: 1,
            overflowWrap: "anywhere",
          }}
        >
          {course.title}
        </Typography>

        <Typography
          variant="body2"
          color="text.secondary"
          sx={{
            display: "-webkit-box",
            WebkitLineClamp: 3,
            WebkitBoxOrient: "vertical",
            overflow: "hidden",
          }}
        >
          {course.description || "No description available."}
        </Typography>
      </CardContent>

      <CardActions sx={{ p: 2, pt: 0 }}>
        <Button
          fullWidth
          variant={hasAccess ? "contained" : "outlined"}
          startIcon={
            hasAccess ? <PlayArrow /> : <MenuBookOutlined />
          }
          onClick={() => onClick(course)}
        >
          {hasAccess ? "Start Learning" : "View Course"}
        </Button>
      </CardActions>
    </Card>
  );
}
