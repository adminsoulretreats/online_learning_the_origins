
import { getBunnyStreamConfig } from "../config/bunny-stream.js";

const createError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const requestBunnyStream = async (path, options = {}) => {
  const config = getBunnyStreamConfig();

  let response;

  try {
    response = await fetch(`${config.apiBaseUrl}${path}`, {
      ...options,
      headers: {
        AccessKey: config.apiKey,
        Accept: "application/json",
        ...options.headers,
      },
      signal: AbortSignal.timeout(15000),
    });
  } catch {
    throw createError("Unable to connect to Bunny Stream", 502);
  }

  const responseText = await response.text();

  let responseData = null;

  try {
    responseData = responseText ? JSON.parse(responseText) : null;
  } catch {
    responseData = null;
  }

  if (!response.ok) {
    // Không trả nguyên response của Bunny ra client.
    throw createError(
      "Bunny Stream API request failed",
      response.status === 404 ? 404 : 502
    );
  }

  return responseData;
};

export const getBunnyStreamVideo = async (videoId) => {
  if (typeof videoId !== "string" || !videoId.trim()) {
    throw createError("A valid video ID is required", 400);
  }

  const config = getBunnyStreamConfig();

  return requestBunnyStream(
    `/library/${encodeURIComponent(config.libraryId)}/videos/${encodeURIComponent(videoId)}`
  );
};

export const checkBunnyStreamConnection = async () => {
  const config = getBunnyStreamConfig();

  const result = await requestBunnyStream(
    `/library/${encodeURIComponent(config.libraryId)}/videos?page=1&itemsPerPage=10`
  );

  return {
    connected: true,
    libraryId: config.libraryId,
    totalVideos: result?.totalItems ?? 0,
  };
};
