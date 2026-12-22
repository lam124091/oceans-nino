import { Navigate, Route, Routes } from "react-router-dom";

// import { Toaster } from "react-hot-toast";
import SignUpPage from "./features/auth/pages/SignUpPage.jsx";
import AuthLayout from "./layouts/AuthLayout";

function App() {
  return (
    <Routes>
      <Route path="/" element={<h1 className="text-2xl">home</h1>} />
      <Route
        path="/sign-up"
        element={
          <AuthLayout>
            <SignUpPage />
          </AuthLayout>
        }
      />
      <Route
        path="/log-in"
        element={
          <AuthLayout>
            <h1 className="text-white text-2xl">login</h1>
          </AuthLayout>
        }
      />
      <Route
        path="/verify-email"
        element={
          <AuthLayout>
            <h1 className="text-white text-2xl">verify email</h1>
          </AuthLayout>
        }
      />
    </Routes>
  );
}

export default App;
