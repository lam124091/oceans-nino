import { useEffect } from "react";
import { Toaster } from "react-hot-toast";

import LoadingSpinner from "./components/LoadingSpinner.jsx";
import { useAuthStore } from "./features/auth/store/authStore.js";
import AppRoutes from "./routes/AppRoutes.jsx";

function App() {
  const { isCheckingAuth, checkAuth, isAuthenticated, user } = useAuthStore();

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  if (isCheckingAuth) return <LoadingSpinner />;

  console.log("user", user);
  console.log("isAuthenticated", isAuthenticated);

  return (
    <>
      <AppRoutes />
      <Toaster />
    </>
  );
}

export default App;
