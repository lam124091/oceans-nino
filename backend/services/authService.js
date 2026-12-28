import crypto from "crypto";
import bcrypt from "bcryptjs";

import {
  sendPasswordResetEmail,
  sendResetPasswordSuccessEmail,
  sendVerificationEmail,
  sendWelcomeEmail,
} from "../mail/emails.js";
import { ROLE_SCOPE, SYSTEM_ROLE_CODES } from "../constants/enums.js";
import createServiceError from "../utils/createServiceError.js";
import Account from "../models/account.model.js";
import Player from "../models/player.model.js";
import Role from "../models/role.model.js";
import User from "../models/user.model.js";

const checkAuth = async (accountId) => {
  const account = await Account.findById(accountId).populate(
    "roleId",
    "code scope",
  );
  if (!account) {
    throw createServiceError("Unauthorized - Account not found", 401);
  }

  if (account.status !== "active") {
    throw createServiceError(
      `Your account is ${account.status}. Please contact support for assistance.`,
      403,
      account.status === "pending" ? "EMAIL_NOT_VERIFIED" : "ACCOUNT_INACTIVE",
    );
  }

  const user = await User.findOne({ accountId: account._id });
  return { account, user };
};

const signUp = async ({ email, password, name } = {}) => {
  if (!email || !password || !name) {
    throw createServiceError("All fields are required", 400);
  }

  const accountAlreadyExists = await Account.findOne({ email });
  if (accountAlreadyExists) {
    throw createServiceError("Account already exists", 409);
  }

  // 1. Lấy role PLAYER trước khi ghi DB (fail-fast nếu chưa chạy seed)
  const playerRole = await Role.findOne({
    code: SYSTEM_ROLE_CODES.PLAYER,
    scope: ROLE_SCOPE.SYSTEM,
  });
  if (!playerRole) {
    throw createServiceError(
      "System role PLAYER not found. Please run seedRbac.js first.",
      500,
    );
  }

  const hashedPassword = await bcrypt.hash(password, 10);
  const emailVerificationOtp = Math.floor(
    100000 + Math.random() * 900000,
  ).toString();
  const emailVerificationOtpExpiresAt = new Date(
    Date.now() + 24 * 60 * 60 * 1000,
  );

  // 2. Tạo Account kèm roleId
  const account = new Account({
    email,
    password: hashedPassword,
    roleId: playerRole._id,
    emailVerificationOtp,
    emailVerificationOtpExpiresAt,
  });
  await account.save();

  // 3. Mở rộng khối rollback sẵn có để bọc cả User và Player
  let user = null;
  let player = null;
  try {
    user = await User.create({
      accountId: account._id,
      name,
    });

    player = await Player.create({
      userId: user._id,
    });
  } catch (childError) {
    if (player?._id) await Player.findByIdAndDelete(player._id);
    if (user?._id) await User.findByIdAndDelete(user._id);
    await Account.findByIdAndDelete(account._id);
    throw childError;
  }

  try {
    await sendVerificationEmail(account.email, emailVerificationOtp);
  } catch (mailError) {
    console.error("Error sending verification email:", mailError);
  }

  return { account, user, player };
};

const verifyEmail = async (verificationOtp) => {
  if (!verificationOtp || !String(verificationOtp).trim()) {
    throw createServiceError("Verification code is required", 400);
  }

  const account = await Account.findOne({
    status: "pending",
    emailVerificationOtp: String(verificationOtp).trim(),
    emailVerificationOtpExpiresAt: { $gt: new Date() },
  });
  if (!account) {
    throw createServiceError("Invalid or expired verification code", 400);
  }

  account.status = "active";
  account.emailVerificationOtp = undefined;
  account.emailVerificationOtpExpiresAt = undefined;
  account.lastLoginAt = new Date();
  await account.save();

  const user = await User.findOne({ accountId: account._id });
  try {
    await sendWelcomeEmail(account.email, user?.name);
  } catch (mailError) {
    console.error("Error sending welcome email:", mailError);
  }

  return { account, user };
};

const logIn = async (email, rawPassword) => {
  if (!email || !rawPassword) {
    throw createServiceError("Email and password are required", 400);
  }

  const account = await Account.findOne({ email })
    .select("+password")
    .populate("roleId", "code scope");
  if (!account) {
    throw createServiceError("Invalid email or password", 401);
  }

  const isPasswordValid = await bcrypt.compare(rawPassword, account.password);
  if (!isPasswordValid) {
    throw createServiceError("Invalid email or password", 401);
  }

  if (account.status === "pending") {
    throw createServiceError(
      "Email not verified. Please verify your email first.",
      403,
      "EMAIL_NOT_VERIFIED",
    );
  }

  if (account.status !== "active") {
    throw createServiceError(
      `Your account is ${account.status}. Please contact support for assistance.`,
      403,
      "ACCOUNT_INACTIVE",
    );
  }

  account.lastLoginAt = new Date();
  await account.save();

  const user = await User.findOne({ accountId: account._id });
  return { account, user };
};

const forgotPassword = async (email) => {
  if (!email) {
    throw createServiceError("Email is required", 400);
  }

  const account = await Account.findOne({ email });
  if (!account) {
    throw createServiceError("Account not found", 400);
  }

  const resetPasswordToken = crypto.randomBytes(20).toString("hex");
  const resetPasswordTokenExpiresAt = new Date(Date.now() + 1 * 60 * 60 * 1000);

  account.resetPasswordToken = resetPasswordToken;
  account.resetPasswordTokenExpiresAt = resetPasswordTokenExpiresAt;
  await account.save();

  await sendPasswordResetEmail(
    account.email,
    `${process.env.CLIENT_URL}/reset-password/${resetPasswordToken}`,
  );
};

const resetPassword = async (token, password) => {
  if (!password) {
    throw createServiceError("New password is required", 400);
  }

  const account = await Account.findOne({
    resetPasswordToken: token,
    resetPasswordTokenExpiresAt: { $gt: Date.now() },
  }).select("+resetPasswordToken +resetPasswordTokenExpiresAt");
  if (!account) {
    throw createServiceError("Invalid or expired reset password token", 400);
  }

  account.password = await bcrypt.hash(password, 10);
  account.resetPasswordToken = undefined;
  account.resetPasswordTokenExpiresAt = undefined;
  await account.save();

  try {
    await sendResetPasswordSuccessEmail(account.email);
  } catch (mailError) {
    console.error("Error sending reset password success email:", mailError);
  }
};

export { checkAuth, signUp, verifyEmail, logIn, forgotPassword, resetPassword };
