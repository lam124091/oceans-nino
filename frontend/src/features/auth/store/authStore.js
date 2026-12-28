import axios from "axios";
import { create } from "zustand";

const API_URL = "http://localhost:3000/api/auth";

// every req, axios will put the cookie in the request header,
// so that the backend can read the cookie and verify the JWT token
axios.defaults.withCredentials = true;

export const useAuthStore = create((set) => ({
  account: null,
  user: null,
  isAuthenticated: false,
  error: null,
  isLoading: false,
  isCheckingAuth: true,
  message: null,

  checkAuth: async () => {
    // Client mở login/signup thì hàm này được gọi
    // await new Promise((resolve) => setTimeout(resolve, 2000)); // Simulate a delay for the loading spinner
    set({ isCheckingAuth: true, error: null });

    try {
      const response = await axios.get(`${API_URL}/check-auth`);

      set({
        account: response.data.account,
        user: response.data.user,
        isAuthenticated: true,
        isCheckingAuth: false,
      });
    } catch {
      set({
        account: null,
        user: null,
        error: null,
        isCheckingAuth: false,
        isAuthenticated: false,
      });
    }
  },

  signUp: async (email, password, name) => {
    set({ isLoading: true, error: null });

    try {
      await axios.post(`${API_URL}/sign-up`, {
        email,
        password,
        name,
      });

      set({ isLoading: false });
    } catch (error) {
      set({
        error: error.response?.data?.message || "Error signing up",
        isLoading: false,
      });
      throw error;
    }
  },

  verifyEmail: async (otp) => {
    set({ isLoading: true, error: null });

    try {
      const response = await axios.post(`${API_URL}/verify-email`, {
        verificationOtp: otp, // BE đang chờ file .json có filed là verificationOtp nên phải trùng tên
      });

      set({
        account: response.data.account,
        user: response.data.user,
        isAuthenticated: true,
        isLoading: false,
      });
      return response.data;
    } catch (error) {
      set({
        error: error.response?.data?.message || "Error verifying email", // tắt sv/rớt mạng không throw lỗi Cannot read properties of undefined
        isLoading: false,
      });
      throw error;
    }
  },

  logIn: async (email, password) => {
    set({ isLoading: true, error: null });

    try {
      const response = await axios.post(`${API_URL}/log-in`, {
        email,
        password,
      });

      set({
        account: response.data.account,
        user: response.data.user,
        isAuthenticated: true,
        error: null,
        isLoading: false,
      });
      return response.data;
    } catch (error) {
      set({
        error: error.response?.data?.message || "Error logging in",
        isLoading: false,
      });
      throw error;
    }
  },

  logOut: async () => {
    set({ isLoading: true, error: null });

    try {
      await axios.post(`${API_URL}/log-out`);

      set({
        account: null,
        user: null,
        isAuthenticated: false,
        error: null,
        isLoading: false,
      });
    } catch (error) {
      console.error("Logout error:", error);
      set({
        error: error.response?.data?.message || "Error logging out",
        isLoading: false,
      });
      throw error;
    }
  },
  forgotPassword: async (email) => {
    set({ isLoading: true, error: null, message: null });
    try {
      const response = await axios.post(`${API_URL}/forgot-password`, {
        email,
      });
      set({ message: response.data.message, isLoading: false });
    } catch (error) {
      set({
        isLoading: false,
        error:
          error.response?.data?.message || "Error sending reset password email",
      });
      throw error;
    }
  },

  resetPassword: async (token, password) => {
    set({ isLoading: true, error: null, message: null });
    try {
      const response = await axios.post(`${API_URL}/reset-password/${token}`, {
        password,
      });
      set({ message: response.data.message, isLoading: false });
    } catch (error) {
      set({
        isLoading: false,
        error: error.response?.data?.message || "Error resetting password",
      });
      throw error;
    }
  },
}));
