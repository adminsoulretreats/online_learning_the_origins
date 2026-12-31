
import {
  Box,
  Container,
  Paper,
  Typography,
} from "@mui/material";

export default function AuthLayout({
  children,
  title,
  subtitle,
}) {
  return (
    <Box
      sx={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        bgcolor: "#F6F7FB",
        py: 4,
      }}
    >
      <Container maxWidth="sm">
        <Box textAlign="center" mb={3}>
          <Typography
            variant="h4"
            fontWeight={800}
            color="primary.main"
          >
            Online Learning
          </Typography>

          <Typography
            variant="h5"
            fontWeight={700}
            mt={3}
          >
            {title}
          </Typography>

          <Typography
            color="text.secondary"
            mt={1}
          >
            {subtitle}
          </Typography>
        </Box>

        <Paper
          elevation={0}
          sx={{
            p: { xs: 3, sm: 4 },
            borderRadius: 3,
            border: "1px solid",
            borderColor: "divider",
          }}
        >
          {children}
        </Paper>

        <Typography
          variant="body2"
          color="text.secondary"
          textAlign="center"
          mt={3}
        >
          © {new Date().getFullYear()} Online Learning Platform
        </Typography>
      </Container>
    </Box>
  );
}
