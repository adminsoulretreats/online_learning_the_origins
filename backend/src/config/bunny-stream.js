
const getRequiredEnv = (name) => {
  const value = process.env[name]?.trim();

  if (!value) {
    throw new Error(`Missing environment variable: ${name}`);
  }

  return value;
};

export const getBunnyStreamConfig = () => {
  const libraryId = getRequiredEnv(
    "BUNNY_STREAM_LIBRARY_ID"
  );

  const apiKey = getRequiredEnv(
    "BUNNY_STREAM_API_KEY"
  );

  const tokenAuthKey = getRequiredEnv(
    "BUNNY_STREAM_TOKEN_AUTH_KEY"
  );

  if (!/^\d+$/.test(libraryId)) {
    throw new Error(
      "BUNNY_STREAM_LIBRARY_ID must be numeric"
    );
  }

  return {
    libraryId,
    apiKey,
    tokenAuthKey,
    apiBaseUrl: "https://video.bunnycdn.com",
  };
};
