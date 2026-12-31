
import { useState } from "react";
import {
  Link as RouterLink,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import {
  Alert,
  Box,
  Button,
  IconButton,
  InputAdornment,
  Link,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

import {
  Visibility,
  VisibilityOff,
} from "@mui/icons-material";

import AuthLayout from "../../layouts/AuthLayout";
import { auth } from "../../firebase/firebase";
import { loginUser } from "../../services/auth.service";
import { loginSchema } from "../../utils/auth.validation";

const getAuthErrorMessage = (error) => {
  const messages = {
    "auth/invalid-credential":
      "Incorrect email or password.",

    "auth/user-not-found":
      "No account found with this email.",

    "auth/wrong-password":
      "Incorrect email or password.",

    "auth/invalid-email":
      "Please enter a valid email address.",

    "auth/user-disabled":
      "This account has been disabled.",

    "auth/network-request-failed":
      "Network error. Please try again.",
  };

  return (
    messages[error.code] ||
    error.message ||
    "Unable to sign in."
  );
};

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();

  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const onSubmit = async (values) => {
    setSubmitting(true);
    setErrorMessage("");

    try {
      await loginUser({
        email: values.email,
        password: values.password,
      });

      const currentUser = auth.currentUser;

      if (!currentUser) {
        throw new Error(
          "Unable to retrieve authenticated user."
        );
      }

      const tokenResult =
        await currentUser.getIdTokenResult();

      const isAdmin = tokenResult.claims.admin === true;

      const requestedPath =
        location.state?.from?.pathname;

      let destination = isAdmin
        ? "/admin"
        : "/learning";

      // Preserve the original destination only
      // when it belongs to the user's allowed area.
      if (
        isAdmin &&
        requestedPath?.startsWith("/admin")
      ) {
        destination = requestedPath;
      }

      if (
        !isAdmin &&
        requestedPath?.startsWith("/learning")
      ) {
        destination = requestedPath;
      }

      navigate(destination, {
        replace: true,
      });
    } catch (error) {
      console.error("Login error:", error);
      setErrorMessage(getAuthErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to continue learning"
    >
      <Box
        component="form"
        onSubmit={handleSubmit(onSubmit)}
        noValidate
      >
        <Stack spacing={2.5}>
          {errorMessage && (
            <Alert severity="error">
              {errorMessage}
            </Alert>
          )}

          <TextField
            label="Email address"
            type="email"
            fullWidth
            autoComplete="email"
            {...register("email")}
            error={Boolean(errors.email)}
            helperText={errors.email?.message}
          />

          <TextField
            label="Password"
            type={showPassword ? "text" : "password"}
            fullWidth
            autoComplete="current-password"
            {...register("password")}
            error={Boolean(errors.password)}
            helperText={errors.password?.message}
            slotProps={{
              input: {
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
                      onClick={() =>
                        setShowPassword((value) => !value)
                      }
                      edge="end"
                      aria-label="Toggle password visibility"
                    >
                      {showPassword
                        ? <VisibilityOff />
                        : <Visibility />}
                    </IconButton>
                  </InputAdornment>
                ),
              },
            }}
          />

          <Button
            type="submit"
            variant="contained"
            size="large"
            fullWidth
            disabled={submitting}
          >
            {submitting ? "Signing in..." : "Sign in"}
          </Button>

          <Typography
            variant="body2"
            textAlign="center"
          >
            Don't have an account?{" "}
            <Link
              component={RouterLink}
              to="/register"
              underline="hover"
              fontWeight={600}
            >
              Create account
            </Link>
          </Typography>
        </Stack>
      </Box>
    </AuthLayout>
  );
}
