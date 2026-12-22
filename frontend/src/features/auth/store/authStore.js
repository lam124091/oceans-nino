import { create } from "zustand";
import axios from "axios";

const API_URL = "http://localhost:3000/api/auth";

axios.defaults.withCredentials = true;

export const useAuthStore = create((set) => ({
  user: null,
  isAuthenticated: false,
  error: null,
  isLoading: false,
  isCheckingAuth: true,
  message: null,

  signUp: async (email, password, name) => {
    set({ isLoading: true, error: null });
    try {
      const response = await axios.post(`${API_URL}/sign-up`, {
        email,
        password,
        name,
      });
      set({
        user: response.data.user,
        isAuthenticated: true,
        isLoading: false,
      });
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
        user: response.data.user,
        isAuthenticated: true,
        isLoading: false,
      });
      return response.data;
    } catch (error) {
      set({
        error: error.response.data.message || "Error verifying email",
        isLoading: false,
      });
      throw error;
    }
  },

  checkAuth: async () => {
    await new Promise((resolve) => setTimeout(resolve, 2000)); // Simulate a delay for the loading spinner
    set({ isCheckingAuth: true, error: null });
    try {
      const response = await axios.get(`${API_URL}/check-auth`);
      set({
        user: response.data.user,
        isAuthenticated: true,
        isCheckingAuth: false,
      });
    } catch (error) {
      set({
        user: null,
        error: null,
        isCheckingAuth: false,
        isAuthenticated: false,
      });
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
        isAuthenticated: true,
        user: response.data.user,
        error: null,
        isLoading: false,
      });
    } catch (error) {
      set({
        error: error.response?.data?.message || "Error logging in",
        isLoading: false,
      });
      throw error;
    }
  },

  // logOut: async () => {
  //   set({ isLoading: true, error: null });
  //   try {
  //     await axios.post(`${API_URL}/log-out`);
  //     set({
  //       user: null,
  //       isAuthenticated: false,
  //       error: null,
  //       isLoading: false,
  //     });
  //   } catch (error) {
  //     set({ error: "Error logging out", isLoading: false });
  //     throw error;
  //   }
  // },

  logOut: async () => {
    set({ isLoading: true, error: null });

    try {
      console.log("Calling logout...");

      const response = await axios.post(`${API_URL}/log-out`);

      console.log("Logout response:", response.data);

      set({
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
}));
