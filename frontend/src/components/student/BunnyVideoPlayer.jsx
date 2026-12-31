import { useEffect, useState } from "react";

import { Alert, Box, CircularProgress, Stack, Typography } from "@mui/material";

export default function BunnyVideoPlayer({
  embedUrl,
  loading = false,
  error = null,
}) {
  const [iframeLoaded, setIframeLoaded] = useState(false);

  useEffect(() => {
    setIframeLoaded(false);
  }, [embedUrl]);

  if (loading) {
    return (
      <Box
        sx={{
          width: "100%",
          aspectRatio: "16 / 9",
          bgcolor: "#111",
          borderRadius: 2,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Stack alignItems="center" spacing={2}>
          <CircularProgress color="inherit" />
          <Typography color="white">Preparing your lesson...</Typography>
        </Stack>
      </Box>
    );
  }

  if (error) {
    return <Alert severity="error">{error}</Alert>;
  }

  if (!embedUrl) {
    return (
      <Box
        sx={{
          width: "100%",
          aspectRatio: "16 / 9",
          bgcolor: "#111",
          borderRadius: 2,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          p: 3,
        }}
      >
        <Typography color="white" textAlign="center">
          Select a lesson to start learning.
        </Typography>
      </Box>
    );
  }

  return (
    <Box
      sx={{
        position: "relative",
        width: "100%",
        aspectRatio: "16 / 9",
        bgcolor: "#000",
        borderRadius: 2,
        overflow: "hidden",
      }}
    >
      {!iframeLoaded && (
        <Box
          sx={{
            position: "absolute",
            inset: 0,
            zIndex: 1,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            bgcolor: "#111",
          }}
        >
          <CircularProgress color="inherit" />
        </Box>
      )}

      <Box
        component="iframe"
        key={embedUrl}
        src={embedUrl}
        title="Course lesson video"
        loading="eager"
        referrerPolicy="strict-origin-when-cross-origin"
        allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture;"
        allowFullScreen
        onLoad={() => setIframeLoaded(true)}
        sx={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          border: 0,
        }}
      />
    </Box>
  );
}
