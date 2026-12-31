import { useCallback, useEffect, useRef, useState } from "react";
import * as tus from "tus-js-client";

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
  Divider,
  LinearProgress,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

import {
  CloudUpload,
  Pause,
  PlayArrow,
  Stop,
  VideoFile,
  Link as LinkIcon,
  Sync,
} from "@mui/icons-material";

import { useQueryClient } from "@tanstack/react-query";

import {
  createLessonVideo,
  getLessonVideoUploadAuthorization,
  attachExistingLessonVideo,
  syncLessonVideoStatus,
} from "../../services/lesson.service";

const POLLING_INTERVAL = 5000;

const formatFileSize = (bytes) => {
  if (!bytes) return "0 MB";

  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

const VIDEO_STATUS_LABELS = {
  created: "Đã tạo video",
  uploaded: "Đã upload",
  processing: "Đang xử lý",
  encoding: "Đang encoding",
  ready: "Sẵn sàng phát",
  failed: "Xử lý thất bại",
  unknown: "Chưa xác định",
};

const VIDEO_STATUS_COLORS = {
  created: "default",
  uploaded: "info",
  processing: "warning",
  encoding: "warning",
  ready: "success",
  failed: "error",
  unknown: "default",
};

const isTerminalVideoStatus = (status) => {
  return ["ready", "failed"].includes(status);
};

export default function LessonVideoUpload({ open, onClose, courseId, lesson }) {
  const queryClient = useQueryClient();

  const fileInputRef = useRef(null);
  const uploadRef = useRef(null);
  const mountedRef = useRef(true);

  const authorizationRefreshCountRef = useRef(0);
  const recoveryInProgressRef = useRef(false);
  const pollingInProgressRef = useRef(false);

  const [file, setFile] = useState(null);
  const [videoId, setVideoId] = useState(lesson?.videoId || null);

  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadStatus, setUploadStatus] = useState("idle");
  const [uploadError, setUploadError] = useState("");
  const [authorizationLoading, setAuthorizationLoading] = useState(false);

  const [authorization, setAuthorization] = useState(null);

  const [videoStatusData, setVideoStatusData] = useState(null);
  const [videoSyncError, setVideoSyncError] = useState("");
  const [videoSyncLoading, setVideoSyncLoading] = useState(false);

  const [existingVideoId, setExistingVideoId] = useState("");
  const [attachLoading, setAttachLoading] = useState(false);
  const [attachError, setAttachError] = useState("");

  const isUploading =
    uploadStatus === "uploading" || uploadStatus === "authorizing";

  const canPause = uploadStatus === "uploading";

  const canResume = uploadStatus === "paused" || uploadStatus === "error";

  const canSelectFile = !isUploading && uploadStatus !== "completed";

  const invalidateLessons = useCallback(async () => {
    await queryClient.invalidateQueries({
      queryKey: ["admin-lessons", courseId],
    });
  }, [queryClient, courseId]);

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;

      if (uploadRef.current) {
        uploadRef.current.abort(false);
      }
    };
  }, []);

  useEffect(() => {
    if (!open) return;

    setFile(null);
    setUploadProgress(0);
    setUploadStatus("idle");
    setUploadError("");
    setAuthorization(null);

    setVideoId(lesson?.videoId || null);
    setVideoStatusData(
      lesson?.videoStatus
        ? {
            videoStatus: lesson.videoStatus,
            videoStatusCode: lesson.videoStatusCode,
            videoEncodeProgress: lesson.videoEncodeProgress ?? 0,
            videoAvailableResolutions: lesson.videoAvailableResolutions ?? null,
            videoDuration: lesson.videoDuration ?? null,
            videoWidth: lesson.videoWidth ?? null,
            videoHeight: lesson.videoHeight ?? null,
            videoThumbnailUrl: lesson.videoThumbnailUrl ?? null,
          }
        : null,
    );

    setVideoSyncError("");
    setExistingVideoId("");
    setAttachError("");

    uploadRef.current = null;

    authorizationRefreshCountRef.current = 0;
    recoveryInProgressRef.current = false;
    pollingInProgressRef.current = false;

    // Chỉ khởi tạo lại khi mở Dialog hoặc đổi Lesson.
    // Không phụ thuộc lesson.videoId vì Backend có thể cập nhật nó
    // trong khi quá trình upload đang diễn ra.
  }, [open, lesson?.id]);

  const handleSelectFile = (event) => {
    const selectedFile = event.target.files?.[0];

    if (!selectedFile) return;

    if (!selectedFile.type.startsWith("video/")) {
      setUploadError("Vui lòng chọn một file video hợp lệ.");
      event.target.value = "";
      return;
    }

    setFile(selectedFile);
    setUploadProgress(0);
    setUploadStatus("idle");
    setUploadError("");
    setAuthorization(null);

    authorizationRefreshCountRef.current = 0;
    recoveryInProgressRef.current = false;

    event.target.value = "";
  };

  const getAuthorization = async () => {
    if (videoId) {
      return getLessonVideoUploadAuthorization({
        courseId,
        lessonId: lesson.id,
      });
    }

    return createLessonVideo({
      courseId,
      lessonId: lesson.id,
    });
  };

  const startUpload = async ({ forceRefresh = false } = {}) => {
    if (!file || !lesson?.id) return;

    setUploadError("");
    setAuthorizationLoading(true);
    setUploadStatus("authorizing");

    try {
      const uploadAuthorization =
        forceRefresh || !authorization
          ? await getAuthorization()
          : authorization;

      if (!mountedRef.current) return;

      setAuthorization(uploadAuthorization);
      setVideoId(uploadAuthorization.videoId);

      await invalidateLessons();

      const upload = new tus.Upload(file, {
        endpoint: uploadAuthorization.endpoint,
        headers: uploadAuthorization.headers,

        metadata: {
          filename: file.name,
          filetype: file.type || "application/octet-stream",
        },

        retryDelays: [0, 3000, 5000, 10000, 20000],

        removeFingerprintOnSuccess: false,

        onError: async (error) => {
          if (!mountedRef.current) return;

          const statusCode =
            error?.originalResponse?.getStatus?.() ??
            error?.originalResponse?.statusCode ??
            error?.status;

          const authorizationExpired = [401, 403].includes(Number(statusCode));

          if (
            authorizationExpired &&
            authorizationRefreshCountRef.current < 2 &&
            !recoveryInProgressRef.current
          ) {
            recoveryInProgressRef.current = true;
            authorizationRefreshCountRef.current += 1;

            try {
              await startUpload({
                forceRefresh: true,
              });
            } finally {
              recoveryInProgressRef.current = false;
            }

            return;
          }

          setUploadStatus("error");
          setUploadError(error?.message || "Upload thất bại.");
          setAuthorizationLoading(false);
        },

        onProgress: (bytesUploaded, bytesTotal) => {
          if (!mountedRef.current) return;

          const percentage = bytesTotal
            ? Math.round((bytesUploaded / bytesTotal) * 100)
            : 0;

          setUploadProgress(percentage);
          setUploadStatus("uploading");
        },

        onSuccess: async () => {
          if (!mountedRef.current) return;

          setUploadProgress(100);
          setUploadStatus("completed");
          setUploadError("");
          setAuthorizationLoading(false);

          authorizationRefreshCountRef.current = 0;

          await invalidateLessons();
        },
      });

      uploadRef.current = upload;

      const previousUploads = await upload.findPreviousUploads();

      if (previousUploads.length > 0) {
        upload.resumeFromPreviousUpload(previousUploads[0]);
      }

      if (!mountedRef.current) {
        await upload.abort(false);
        return;
      }

      setAuthorizationLoading(false);
      setUploadStatus("uploading");

      upload.start();
    } catch (error) {
      if (!mountedRef.current) return;

      setAuthorizationLoading(false);
      setUploadStatus("error");
      setUploadError(error?.message || "Không thể khởi tạo upload.");
    }
  };

  const handlePause = async () => {
    if (!uploadRef.current) return;

    try {
      await uploadRef.current.abort(false);
      setUploadStatus("paused");
    } catch (error) {
      setUploadError(error?.message || "Không thể tạm dừng upload.");
    }
  };

  const handleResume = () => {
    if (uploadStatus === "paused" && uploadRef.current) {
      setUploadError("");
      setUploadStatus("uploading");
      uploadRef.current.start();
      return;
    }

    if (uploadStatus === "error") {
      authorizationRefreshCountRef.current = 0;

      startUpload({
        forceRefresh: true,
      });
    }
  };

  const handleCancelUpload = async () => {
    if (uploadRef.current) {
      try {
        await uploadRef.current.abort(true);
      } catch {
        // Continue resetting the local state.
      }
    }

    uploadRef.current = null;

    authorizationRefreshCountRef.current = 0;
    recoveryInProgressRef.current = false;

    setUploadProgress(0);
    setUploadStatus("idle");
    setUploadError("");
    setAuthorization(null);
    setFile(null);
  };

  const fetchVideoStatus = useCallback(
    async ({ showLoading = false } = {}) => {
      if (
        !courseId ||
        !lesson?.id ||
        !videoId ||
        pollingInProgressRef.current
      ) {
        return;
      }

      pollingInProgressRef.current = true;

      if (showLoading && mountedRef.current) {
        setVideoSyncLoading(true);
      }

      try {
        const result = await syncLessonVideoStatus({
          courseId,
          lessonId: lesson.id,
        });

        if (!mountedRef.current) return;

        setVideoStatusData(result);
        setVideoSyncError("");

        if (isTerminalVideoStatus(result.videoStatus)) {
          await invalidateLessons();
        }
      } catch (error) {
        if (!mountedRef.current) return;

        setVideoSyncError(
          error?.message || "Không thể đồng bộ trạng thái video.",
        );
      } finally {
        pollingInProgressRef.current = false;

        if (mountedRef.current) {
          setVideoSyncLoading(false);
        }
      }
    },
    [courseId, lesson?.id, videoId, invalidateLessons],
  );

  // Poll video processing status while the video is not ready.
  useEffect(() => {
    if (!open || !videoId) return;

    if (["authorizing", "uploading", "paused"].includes(uploadStatus)) {
      return;
    }

    if (isTerminalVideoStatus(videoStatusData?.videoStatus)) {
      return;
    }

    fetchVideoStatus({ showLoading: true });

    const intervalId = window.setInterval(() => {
      fetchVideoStatus();
    }, POLLING_INTERVAL);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [
    open,
    videoId,
    uploadStatus,
    videoStatusData?.videoStatus,
    fetchVideoStatus,
  ]);

  const handleAttachExistingVideo = async () => {
    const normalizedVideoId = existingVideoId.trim();

    if (!normalizedVideoId) {
      setAttachError("Vui lòng nhập Video ID.");
      return;
    }

    setAttachLoading(true);
    setAttachError("");
    setVideoSyncError("");

    try {
      const result = await attachExistingLessonVideo({
        courseId,
        lessonId: lesson.id,
        videoId: normalizedVideoId,
      });

      if (!mountedRef.current) return;

      setVideoId(result.videoId);
      setVideoStatusData(result);
      setExistingVideoId("");

      await invalidateLessons();
    } catch (error) {
      if (!mountedRef.current) return;

      setAttachError(
        error?.message || "Không thể liên kết video từ Bunny Stream.",
      );
    } finally {
      if (mountedRef.current) {
        setAttachLoading(false);
      }
    }
  };

  const handleManualSync = () => {
    fetchVideoStatus({ showLoading: true });
  };

  const handleClose = () => {
    if (isUploading) return;

    onClose();
  };

  const videoStatus = videoStatusData?.videoStatus || "unknown";

  const encodeProgress = Math.min(
    100,
    Math.max(0, Number(videoStatusData?.videoEncodeProgress) || 0),
  );

  const isVideoReady = videoStatus === "ready";
  const isVideoFailed = videoStatus === "failed";

  const availableResolutions = videoStatusData?.videoAvailableResolutions;

  const resolutions =
    typeof availableResolutions === "string"
      ? availableResolutions
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean)
      : [];

  return (
    <Dialog open={open} onClose={handleClose} fullWidth maxWidth="sm">
      <DialogTitle>Manage Lesson Video</DialogTitle>

      <DialogContent>
        <Stack spacing={2.5} sx={{ pt: 1 }}>
          <Box>
            <Typography fontWeight={700}>{lesson?.title}</Typography>

            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
              {videoId
                ? `Video ID: ${videoId}`
                : "Bài học chưa có video được liên kết."}
            </Typography>
          </Box>

          {/* Existing linked video status */}
          {videoId && (
            <Box
              sx={{
                p: 2,
                border: "1px solid",
                borderColor: "divider",
                borderRadius: 2,
              }}
            >
              <Stack
                direction="row"
                justifyContent="space-between"
                alignItems="center"
                spacing={1}
              >
                <Typography fontWeight={700}>
                  Video processing status
                </Typography>

                <Chip
                  size="small"
                  label={
                    VIDEO_STATUS_LABELS[videoStatus] ||
                    VIDEO_STATUS_LABELS.unknown
                  }
                  color={VIDEO_STATUS_COLORS[videoStatus] || "default"}
                />
              </Stack>

              {videoStatus === "encoding" || videoStatus === "processing" ? (
                <Box sx={{ mt: 2 }}>
                  <Stack
                    direction="row"
                    justifyContent="space-between"
                    sx={{ mb: 1 }}
                  >
                    <Typography variant="body2">Encoding progress</Typography>

                    <Typography variant="body2" fontWeight={700}>
                      {encodeProgress}%
                    </Typography>
                  </Stack>

                  <LinearProgress
                    variant="determinate"
                    value={encodeProgress}
                    sx={{
                      height: 8,
                      borderRadius: 4,
                    }}
                  />
                </Box>
              ) : null}

              {videoStatus === "uploaded" && (
                <Alert severity="info" sx={{ mt: 2 }}>
                  Bunny đã nhận video. Đang chờ quá trình xử lý.
                </Alert>
              )}

              {isVideoReady && (
                <Alert severity="success" sx={{ mt: 2 }}>
                  Video đã sẵn sàng để phát.
                </Alert>
              )}

              {isVideoFailed && (
                <Alert severity="error" sx={{ mt: 2 }}>
                  Bunny không thể xử lý video này. Vui lòng kiểm tra video trong
                  Bunny Stream Dashboard.
                </Alert>
              )}

              {resolutions.length > 0 && (
                <Box sx={{ mt: 2 }}>
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{ mb: 1 }}
                  >
                    Available resolutions
                  </Typography>

                  <Stack direction="row" spacing={1} flexWrap="wrap">
                    {resolutions.map((resolution) => (
                      <Chip
                        key={resolution}
                        label={resolution}
                        size="small"
                        variant="outlined"
                      />
                    ))}
                  </Stack>
                </Box>
              )}

              {videoStatusData?.videoDuration != null && (
                <Typography
                  variant="body2"
                  color="text.secondary"
                  sx={{ mt: 1.5 }}
                >
                  Duration: {videoStatusData.videoDuration}s
                </Typography>
              )}

              {videoStatusData?.videoWidth && videoStatusData?.videoHeight && (
                <Typography variant="body2" color="text.secondary">
                  Dimensions: {videoStatusData.videoWidth} ×{" "}
                  {videoStatusData.videoHeight}
                </Typography>
              )}

              {videoStatusData?.videoStatusCode != null && (
                <Typography
                  variant="caption"
                  color="text.secondary"
                  display="block"
                  sx={{ mt: 1 }}
                >
                  Bunny status code: {videoStatusData.videoStatusCode}
                </Typography>
              )}

              {videoSyncError && (
                <Alert severity="warning" sx={{ mt: 2 }}>
                  {videoSyncError}
                </Alert>
              )}

              <Button
                size="small"
                startIcon={
                  videoSyncLoading ? <CircularProgress size={16} /> : <Sync />
                }
                onClick={handleManualSync}
                disabled={videoSyncLoading}
                sx={{ mt: 1 }}
              >
                Sync status
              </Button>
            </Box>
          )}

          {/* Attach existing Bunny video */}
          {!videoId && (
            <>
              <Divider />

              <Box>
                <Typography fontWeight={700} sx={{ mb: 1 }}>
                  Use an existing Bunny video
                </Typography>

                <Typography
                  variant="body2"
                  color="text.secondary"
                  sx={{ mb: 2 }}
                >
                  Nhập GUID của video đã có trong Bunny Stream Library hiện tại.
                  Video sẽ được liên kết với Lesson mà không cần upload lại.
                </Typography>

                <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
                  <TextField
                    fullWidth
                    size="small"
                    label="Bunny Video ID (GUID)"
                    placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
                    value={existingVideoId}
                    onChange={(event) => setExistingVideoId(event.target.value)}
                    disabled={attachLoading || isUploading}
                  />

                  <Button
                    variant="outlined"
                    startIcon={
                      attachLoading ? (
                        <CircularProgress size={16} />
                      ) : (
                        <LinkIcon />
                      )
                    }
                    onClick={handleAttachExistingVideo}
                    disabled={
                      attachLoading || isUploading || !existingVideoId.trim()
                    }
                    sx={{ minWidth: 120 }}
                  >
                    Attach
                  </Button>
                </Stack>

                {attachError && (
                  <Alert severity="error" sx={{ mt: 1.5 }}>
                    {attachError}
                  </Alert>
                )}
              </Box>

              <Divider />

              <Typography
                variant="body2"
                color="text.secondary"
                textAlign="center"
              >
                Hoặc upload một video mới từ máy tính
              </Typography>
            </>
          )}

          {/* New video upload */}
          {!isVideoReady && (
            <>
              <Box
                sx={{
                  p: 2,
                  border: "1px dashed",
                  borderColor: "divider",
                  borderRadius: 2,
                }}
              >
                <Stack direction="row" spacing={1} alignItems="center">
                  <VideoFile color="action" />

                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography fontWeight={600}>
                      {file?.name || "Chưa chọn video"}
                    </Typography>

                    <Typography variant="caption" color="text.secondary">
                      {file
                        ? formatFileSize(file.size)
                        : "Chọn file video từ máy tính."}
                    </Typography>
                  </Box>

                  <Button
                    size="small"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={!canSelectFile || Boolean(videoId)}
                  >
                    Browse
                  </Button>
                </Stack>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="video/*"
                  hidden
                  onChange={handleSelectFile}
                />
              </Box>

              {uploadStatus === "completed" && (
                <Alert severity="success">
                  Upload TUS hoàn tất. Bunny đang xử lý video. Trạng thái sẽ
                  được tự động cập nhật.
                </Alert>
              )}

              {uploadError && <Alert severity="error">{uploadError}</Alert>}

              {(uploadStatus === "uploading" ||
                uploadStatus === "paused" ||
                uploadStatus === "completed") && (
                <Box>
                  <Stack
                    direction="row"
                    justifyContent="space-between"
                    sx={{ mb: 1 }}
                  >
                    <Typography variant="body2" fontWeight={600}>
                      Upload progress
                    </Typography>

                    <Typography variant="body2" fontWeight={700}>
                      {uploadProgress}%
                    </Typography>
                  </Stack>

                  <LinearProgress
                    variant="determinate"
                    value={uploadProgress}
                    sx={{
                      height: 8,
                      borderRadius: 4,
                    }}
                  />
                </Box>
              )}

              {uploadStatus === "authorizing" && (
                <Stack direction="row" spacing={1} alignItems="center">
                  <CircularProgress size={18} />

                  <Typography variant="body2">
                    Đang chuẩn bị video upload...
                  </Typography>
                </Stack>
              )}

              <Typography variant="caption" color="text.secondary">
                Nếu tải lại trang khi upload chưa hoàn tất, bạn cần chọn lại
                đúng file đã sử dụng để TUS tìm và khôi phục phiên upload trước
                đó.
              </Typography>
            </>
          )}
        </Stack>
      </DialogContent>

      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={handleClose} disabled={isUploading}>
          Close
        </Button>

        {canPause && (
          <Button color="warning" startIcon={<Pause />} onClick={handlePause}>
            Pause
          </Button>
        )}

        {canResume && (
          <Button
            color="primary"
            startIcon={<PlayArrow />}
            onClick={handleResume}
          >
            Resume
          </Button>
        )}

        {(uploadStatus === "uploading" ||
          uploadStatus === "paused" ||
          uploadStatus === "error") && (
          <Button
            color="error"
            startIcon={<Stop />}
            onClick={handleCancelUpload}
          >
            Cancel Upload
          </Button>
        )}

        {uploadStatus === "idle" && !videoId && (
          <Button
            variant="contained"
            startIcon={<CloudUpload />}
            onClick={() => startUpload()}
            disabled={!file || authorizationLoading}
          >
            Start Upload
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
}
