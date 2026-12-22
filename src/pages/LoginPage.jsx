import { useEffect, useRef, useState } from "react";
import {
  Box,
  Paper,
  Typography,
  TextField,
  Button,
  Snackbar,
  Alert,
  CircularProgress,
  Backdrop,
} from "@mui/material";
import { login, wakeUpServer } from "../services/authService";
import { useNavigate } from "react-router-dom";

export default function LoginPage() {
  const [formData, setFormData] = useState({
    username: "",
    password: "",
  });
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState("Signing in...");
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const redirectTimer = useRef(null);
  const isMounted = useRef(true);

  useEffect(() => {
    isMounted.current = true;
    // Silently wake the Render backend as soon as the login screen opens
    wakeUpServer();

    return () => {
      isMounted.current = false;
      clearTimeout(redirectTimer.current);
    };
  }, []);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleLogin = async (e) => {
    e?.preventDefault();

    if (loading) return;

    const username = formData.username.trim();
    const password = formData.password;

    if (!username || !password) {
      setErrorMessage("Please enter both username and password");
      setError(true);
      return;
    }

    const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

    try {
      setLoading(true);
      setLoadingMessage("Signing in...");
      setSuccess(false);
      setError(false);

      const retryDelays = [6000, 8000, 10000];
      let data = null;
      let lastError = null;

      for (let attempt = 0; attempt <= retryDelays.length; attempt += 1) {
        try {
          data = await login({ username, password });
          lastError = null;
          break;
        } catch (err) {
          lastError = err;
          // Only retry network/cold-start failures (no HTTP response); fail fast on 401/400/500
          if (err.response || attempt === retryDelays.length || !isMounted.current) {
            throw err;
          }
          setLoadingMessage("Waking up server, retrying...");
          wakeUpServer();
          await delay(retryDelays[attempt]);
          if (!isMounted.current) return;
        }
      }

      if (lastError) {
        throw lastError;
      }

      if (!data?.token) {
        throw new Error("The server did not return a login token");
      }

      localStorage.setItem("token", data.token);
      localStorage.setItem("role", data.role || "");
      setSuccess(true);

      redirectTimer.current = setTimeout(() => {
        if (!isMounted.current) return;
        setLoading(false);
        if (data.role === "SUPER_ADMIN") {
          navigate("/dashboard");
        } else {
          navigate("/user-home");
        }
      }, 1000);
    } catch (err) {
      if (!isMounted.current) return;
      setLoading(false);
      setErrorMessage(
        err.response?.data?.message ||
          (err.response
            ? "Invalid Username or Password"
            : "Cannot reach the server. Please make sure the backend is running and try again.")
      );
      setError(true);
    }
  };

  return (
    <Box
      sx={{
        width: "100vw",
        minHeight: "100vh",
        background: "#ffffff",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
      }}
    >
      <Paper
        elevation={0}
        sx={{
          width: 430,
          p: 5,
          borderRadius: 4,
          backgroundColor: "#FFFFFF",
          border: "1px solid #E5E7EB",
          boxShadow: "0px 20px 60px rgba(0,0,0,0.08)",
        }}
      >
        {/* Logo */}
        <Box sx={{ textAlign: "center", mb: 4 }}>
          <Typography
            sx={{
              fontSize: "14px",
              fontWeight: 700,
              letterSpacing: "2px",
              color: "#111827",
            }}
          >
            USER MANAGEMENT SYSTEM
          </Typography>

          <Typography
            sx={{
              fontSize: "13px",
              color: "#6B7280",
              mt: 0.5,
            }}
          >
            Administration Portal
          </Typography>
        </Box>

        {/* Heading */}
        <Typography
          sx={{
            fontSize: "34px",
            fontWeight: 700,
            color: "#111827",
            textAlign: "center",
            mb: 1,
          }}
        >
          Sign In
        </Typography>

        <Typography
          sx={{
            textAlign: "center",
            color: "#6B7280",
            fontSize: "14px",
            mb: 4,
          }}
        >
          Access your workspace securely
        </Typography>

        <Box component="form" onSubmit={handleLogin} noValidate>
          {/* Username */}
          <Typography
            sx={{
              mb: 1,
              fontSize: "13px",
              fontWeight: 600,
              color: "#374151",
            }}
          >
            Username
          </Typography>

          <TextField
            fullWidth
            size="small"
            name="username"
            placeholder="Enter username"
            value={formData.username}
            onChange={handleChange}
            autoComplete="username"
            sx={{
              mb: 3,
              "& .MuiOutlinedInput-root": {
                borderRadius: "12px",
                backgroundColor: "#fff",
              },
            }}
          />

          {/* Password */}
          <Typography
            sx={{
              mb: 1,
              fontSize: "13px",
              fontWeight: 600,
              color: "#374151",
            }}
          >
            Password
          </Typography>

          <TextField
            fullWidth
            size="small"
            type="password"
            name="password"
            placeholder="Enter password"
            value={formData.password}
            onChange={handleChange}
            autoComplete="current-password"
            sx={{
              mb: 4,
              "& .MuiOutlinedInput-root": {
                borderRadius: "12px",
                backgroundColor: "#fff",
              },
            }}
          />

          {/* Login Button */}
          <Button
            fullWidth
            type="submit"
            variant="contained"
            disabled={loading}
            sx={{
              height: 50,
              borderRadius: "12px",
              bgcolor: "#111827",
              textTransform: "none",
              fontWeight: 600,
            }}
          >
            {loading ? (
              <CircularProgress size={24} sx={{ color: "#fff" }} />
            ) : (
              "Sign In"
            )}
          </Button>
        </Box>

        <Snackbar
          open={success}
          autoHideDuration={2000}
          onClose={() => setSuccess(false)}
        >
          <Alert
            severity="success"
            variant="filled"
            onClose={() => setSuccess(false)}
          >
            Login Successful
          </Alert>
        </Snackbar>

        <Snackbar
          open={error}
          autoHideDuration={4000}
          onClose={() => setError(false)}
        >
          <Alert
            severity="error"
            variant="filled"
            onClose={() => setError(false)}
          >
            {errorMessage}
          </Alert>
        </Snackbar>

        {/* Footer */}
        <Typography
          sx={{
            textAlign: "center",
            mt: 4,
            fontSize: "12px",
            color: "#9CA3AF",
          }}
        >
          © 2026 User Management System
        </Typography>
      </Paper>

      <Backdrop
        sx={{
          color: "#fff",
          zIndex: 9999,
          flexDirection: "column",
          gap: 2,
        }}
        open={loading}
      >
        <CircularProgress color="inherit" />

        <Typography>{loadingMessage}</Typography>
      </Backdrop>
    </Box>
  );
}
