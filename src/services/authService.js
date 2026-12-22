import axios from "axios";

const API_URL = `${import.meta.env.VITE_API_URL}/auth`;
const BASE_URL = (import.meta.env.VITE_API_URL || "").replace(/\/api\/?$/, "");

export const wakeUpServer = () => {
  if (!BASE_URL) return Promise.resolve();
  // Use no-cors simple GET so cold-start 502/503 responses don't spam CORS errors while waking Render
  return fetch(`${BASE_URL}/`, {
    method: "GET",
    mode: "no-cors",
    cache: "no-store",
  }).catch(() => {});
};

export const login = async (data) => {
  const response = await axios.post(
    `${API_URL}/login`,
    data
  );

  return response.data;
};