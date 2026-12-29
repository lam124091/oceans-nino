import * as postService from "../services/postService.js";
import sendErrorResponse from "../utils/sendErrorResponse.js";

// 1. Tạo bài viết
export const createPost = async (req, res) => {
  try {
    const accountId = req.accountId || req.user?.accountId || req.userId;
    const post = await postService.createPost(accountId, req.body);

    return res.status(201).json({
      success: true,
      message: "Post created successfully",
      data: post,
    });
  } catch (error) {
    return sendErrorResponse(res, error);
  }
};

// 2. Lấy feed cộng đồng (PUBLIC)
export const getCommunityFeed = async (req, res) => {
  try {
    const accountId =
      req.accountId || req.user?.accountId || req.userId || null;
    const result = await postService.getCommunityFeed(req.query, accountId);

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    return sendErrorResponse(res, error);
  }
};

// 3. Toggle Like / Unlike
export const toggleLikePost = async (req, res) => {
  try {
    const accountId = req.accountId || req.user?.accountId || req.userId;
    const result = await postService.toggleLikePost(
      accountId,
      req.params.postId,
    );

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    return sendErrorResponse(res, error);
  }
};

// 4. Tạo comment
export const createComment = async (req, res) => {
  try {
    const accountId = req.accountId || req.user?.accountId || req.userId;
    const result = await postService.createComment(
      accountId,
      req.params.postId,
      req.body,
    );

    return res.status(201).json({
      success: true,
      message: "Comment created successfully",
      data: result,
    });
  } catch (error) {
    return sendErrorResponse(res, error);
  }
};

// 5. Lấy danh sách comment của 1 bài viết
export const getComments = async (req, res) => {
  try {
    const accountId =
      req.accountId || req.user?.accountId || req.userId || null;
    const result = await postService.getComments(
      req.params.postId,
      req.query,
      accountId,
    );

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    return sendErrorResponse(res, error);
  }
};
