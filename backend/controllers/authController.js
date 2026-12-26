import * as authService from "../services/authService.js";
import generateTokenAndSetCookie from "../utils/generateTokenAndSetCookie.js";

const sendError = (res, error, fallbackMessage, logLabel = "Auth error:") => {
  const statusCode = error.statusCode || 500;
  if (statusCode >= 500) {
    console.error(logLabel, error);
  }

  return res.status(statusCode).json({
    success: false,
    ...(error.code ? { code: error.code } : {}),
    message: error.statusCode ? error.message : fallbackMessage,
  });
};

const checkAuth = async (req, res) => {
  try {
    const { account, user } = await authService.checkAuth(req.accountId);
    res.status(200).json({
      success: true,
      account,
      user,
    });
  } catch (error) {
    if (error.statusCode === 401 || error.statusCode === 403) {
      res.clearCookie("token");
    }
    sendError(
      res,
      error,
      "An error occurred while checking authentication",
      "Error checking auth:",
    );
  }
};

const signUp = async (req, res) => {
  try {
    const { account, user } = await authService.signUp(req.body || {});
    res.status(201).json({
      success: true,
      message:
        "Account registered successfully. Please check your email to verify your account.",
      account,
      user,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Account already exists",
      });
    }
    sendError(
      res,
      error,
      "An error occurred while registering account",
      "Error signing up:",
    );
  }
};

const verifyEmail = async (req, res) => {
  try {
    const { account, user } = await authService.verifyEmail(
      req.body?.verificationOtp,
    );
    generateTokenAndSetCookie(res, account._id);

    res.status(200).json({
      success: true,
      message: "Email verified successfully. Welcome to BALLER CONNECT!",
      account,
      user,
    });
  } catch (error) {
    sendError(
      res,
      error,
      "An error occurred while verifying email",
      "Error verifying email:",
    );
  }
};

const logIn = async (req, res) => {
  try {
    const { account, user } = await authService.logIn(
      req.body?.email,
      req.body?.password,
    );
    generateTokenAndSetCookie(res, account._id);

    res.status(200).json({
      success: true,
      message: "Logged in successfully",
      account,
      user,
    });
  } catch (error) {
    sendError(
      res,
      error,
      "An error occurred while logging in",
      "Error logging in:",
    );
  }
};

const logOut = (_, res) => {
  res.clearCookie("token");
  res.status(200).json({ success: true, message: "Logged out successfully" });
};

const forgotPassword = async (req, res) => {
  try {
    await authService.forgotPassword(req.body?.email);
    res.status(200).json({
      success: true,
      message: "Password reset link sent to your email",
    });
  } catch (error) {
    sendError(
      res,
      error,
      "An error occurred while sending reset password email",
      "Error occurred while sending reset password email:",
    );
  }
};

const resetPassword = async (req, res) => {
  try {
    await authService.resetPassword(req.params.token, req.body?.password);
    res
      .status(200)
      .json({ success: true, message: "Password reset successfully" });
  } catch (error) {
    sendError(
      res,
      error,
      "An error occurred while resetting password",
      "Error occurred while resetting password:",
    );
  }
};

export {
  signUp,
  verifyEmail,
  logIn,
  checkAuth,
  logOut,
  forgotPassword,
  resetPassword,
};
