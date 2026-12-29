import mongoose from "mongoose";

import MatchRequest from "../models/match-request.model.js";
import Match from "../models/match.model.js";
import PostComment from "../models/post-comment.model.js";
import PostLike from "../models/post-like.model.js";
import Post from "../models/post.model.js";
import Practice from "../models/practice.model.js";
import TeamMember from "../models/team-member.model.js";
import Team from "../models/team.model.js";
import createServiceError from "../utils/createServiceError.js";
// import { notifyByPlayerId } from "./notificationService.js";
import * as playerService from "./playerService.js";

const isValidId = (id) => Boolean(id && mongoose.Types.ObjectId.isValid(id));

const ALLOWED_POST_TYPES = [
  "TEAM",
  "ACTIVITY",
  "PRACTICE_INVITE",
  "MATCH_CHALLENGE",
];

const authorPopulate = {
  path: "authorId",
  select: "userId primaryPosition skillLevel",
  populate: { path: "userId", select: "name avatar" },
};

const commentAuthorPopulate = {
  path: "authorId",
  select: "userId",
  populate: { path: "userId", select: "name avatar" },
};

const postPopulateList = [
  authorPopulate,
  { path: "teamId", select: "name logo" },
  { path: "practiceId", select: "title startTime endTime location status" },
  {
    path: "matchRequestId",
    select: "matchFormat startTime endTime location status",
  },
  { path: "matchId", select: "matchFormat startTime endTime location status" },
];

// ---------- Helpers ----------

const isTeamMember = async (teamId, playerId) => {
  if (!teamId || !playerId) return false;
  const doc = await TeamMember.exists({ teamId, playerId });
  return Boolean(doc);
};

const assertTeamMember = async (teamId, playerId, message) => {
  const member = await isTeamMember(teamId, playerId);
  if (!member) {
    throw createServiceError(
      message || "Only team members can perform this action",
      403,
    );
  }
};

const assertCanAccessPost = async (post, playerId = null) => {
  if (!post) {
    throw createServiceError("Post not found", 404);
  }
  if (post.visibility === "TEAM") {
    if (!playerId) {
      throw createServiceError(
        "Authentication required to access team post",
        401,
      );
    }
    const member = await isTeamMember(post.teamId, playerId);
    if (!member) {
      throw createServiceError("Only team members can access this post", 403);
    }
  }
};

const assertMatchingTeamId = (clientTeamId, sourceTeamId, entityName) => {
  if (!clientTeamId) return;
  if (String(clientTeamId) !== String(sourceTeamId)) {
    throw createServiceError(
      `teamId does not match the ${entityName}'s team`,
      400,
    );
  }
};

const resolveOptionalPlayerId = async (accountId) => {
  if (!accountId) return null;
  try {
    return await playerService.getPlayerIdByAccountId(accountId);
  } catch {
    return null;
  }
};

// ---------- Services ----------

// 1. Tạo bài viết (TEAM / ACTIVITY / PRACTICE_INVITE / MATCH_CHALLENGE)
const createPost = async (accountId, payload = {}) => {
  const playerId = await playerService.getPlayerIdByAccountId(accountId);

  const postType = String(payload.postType || "TEAM")
    .trim()
    .toUpperCase();
  if (!ALLOWED_POST_TYPES.includes(postType)) {
    throw createServiceError(`Invalid postType: ${postType}`, 400);
  }

  const content = String(payload.content ?? "").trim();
  const media = Array.isArray(payload.media) ? payload.media : [];
  if (!content && media.length === 0) {
    throw createServiceError("Post must have content or media", 400);
  }
  if (media.length > 10) {
    throw createServiceError("Maximum 10 media items per post", 400);
  }

  let teamId = payload.teamId || null;
  const practiceId = payload.practiceId || null;
  const matchRequestId = payload.matchRequestId || null;
  const matchId = payload.matchId || null;

  for (const [key, val] of Object.entries({
    teamId,
    practiceId,
    matchRequestId,
    matchId,
  })) {
    if (val && !isValidId(val)) {
      throw createServiceError(`Invalid ${key}`, 400);
    }
  }

  let visibility = String(
    payload.visibility || (postType === "TEAM" ? "TEAM" : "PUBLIC"),
  )
    .trim()
    .toUpperCase();

  if (postType === "TEAM") {
    if (!teamId) {
      throw createServiceError("teamId is required for TEAM post", 400);
    }
    const [team, member] = await Promise.all([
      Team.findById(teamId).select("status").lean(),
      isTeamMember(teamId, playerId),
    ]);
    if (!team || team.status !== "ACTIVE") {
      throw createServiceError("Active team not found", 404);
    }
    if (!member) {
      throw createServiceError("Only team members can post in this team", 403);
    }
    if (!["TEAM", "PUBLIC"].includes(visibility)) {
      visibility = "TEAM";
    }
  }

  if (postType === "PRACTICE_INVITE") {
    if (!practiceId) {
      throw createServiceError(
        "practiceId is required for PRACTICE_INVITE",
        400,
      );
    }
    const practice = await Practice.findById(practiceId)
      .select("teamId visibility status")
      .lean();
    if (!practice) {
      throw createServiceError("Practice not found", 404);
    }
    if (practice.status !== "SCHEDULED") {
      throw createServiceError(
        `Cannot create invite post for a ${practice.status.toLowerCase()} practice`,
        400,
      );
    }
    assertMatchingTeamId(teamId, practice.teamId, "practice");
    await assertTeamMember(
      practice.teamId,
      playerId,
      "Only team members can create a practice invite post",
    );
    teamId = practice.teamId;
    visibility = "PUBLIC";
  }

  if (postType === "MATCH_CHALLENGE") {
    if (!matchRequestId) {
      throw createServiceError(
        "matchRequestId is required for MATCH_CHALLENGE",
        400,
      );
    }
    const reqDoc = await MatchRequest.findById(matchRequestId)
      .select("teamId visibility status")
      .lean();
    if (!reqDoc) {
      throw createServiceError("MatchRequest not found", 404);
    }
    if (reqDoc.status !== "OPEN") {
      throw createServiceError(
        `Cannot create challenge post for a ${reqDoc.status.toLowerCase()} match request`,
        400,
      );
    }
    assertMatchingTeamId(teamId, reqDoc.teamId, "match request");
    await assertTeamMember(
      reqDoc.teamId,
      playerId,
      "Only team members can create a match challenge post",
    );
    teamId = reqDoc.teamId;
    visibility = "PUBLIC";
  }

  if (postType === "ACTIVITY") {
    if (!practiceId && !matchId) {
      throw createServiceError(
        "ACTIVITY post requires practiceId or matchId",
        400,
      );
    }
    if (practiceId) {
      const practice = await Practice.findById(practiceId)
        .select("teamId status")
        .lean();
      if (!practice) {
        throw createServiceError("Practice not found", 404);
      }
      if (practice.status === "CANCELLED") {
        throw createServiceError(
          "Cannot create activity post for a cancelled practice",
          400,
        );
      }
      assertMatchingTeamId(teamId, practice.teamId, "practice");
      await assertTeamMember(
        practice.teamId,
        playerId,
        "Only team members can post activity for this practice",
      );
      teamId = practice.teamId;
    } else if (matchId) {
      const match = await Match.findById(matchId)
        .select("teamAId teamBId status")
        .lean();
      if (!match) {
        throw createServiceError("Match not found", 404);
      }
      if (match.status === "CANCELLED") {
        throw createServiceError(
          "Cannot create activity post for a cancelled match",
          400,
        );
      }

      const [isMemberA, isMemberB] = await Promise.all([
        isTeamMember(match.teamAId, playerId),
        isTeamMember(match.teamBId, playerId),
      ]);
      if (!isMemberA && !isMemberB) {
        throw createServiceError(
          "Only members of the participating teams can post match activity",
          403,
        );
      }

      if (teamId) {
        const isTeamA = String(teamId) === String(match.teamAId);
        const isTeamB =
          match.teamBId && String(teamId) === String(match.teamBId);
        if (!isTeamA && !isTeamB) {
          throw createServiceError(
            "teamId does not belong to either team in this match",
            400,
          );
        }
        if ((isTeamA && !isMemberA) || (isTeamB && !isMemberB)) {
          throw createServiceError(
            "You can only post match activity on behalf of your own team",
            403,
          );
        }
      } else {
        teamId = isMemberA ? match.teamAId : match.teamBId;
      }
    }

    if (!["TEAM", "PUBLIC"].includes(visibility)) {
      visibility = "PUBLIC";
    }
  }

  try {
    const post = await Post.create({
      authorId: playerId,
      postType,
      visibility,
      content,
      media,
      teamId,
      practiceId,
      matchRequestId,
      matchId,
      status: "ACTIVE",
    });

    await post.populate(postPopulateList);
    return post;
  } catch (error) {
    if (error.code === 11000) {
      throw createServiceError(
        "An active invite post already exists for this practice/match request",
        409,
      );
    }
    if (error.name === "ValidationError") {
      throw createServiceError(error.message, 400);
    }
    throw error;
  }
};

// 2. Feed /community (PUBLIC, hỗ trợ lọc theo postType & gắn cờ likedByMe nếu có login)
const getCommunityFeed = async (query = {}, accountId = null) => {
  const pageNum = Math.max(1, Number(query.page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(query.limit) || 12));
  const skip = (pageNum - 1) * limitNum;

  const filter = { status: "ACTIVE", visibility: "PUBLIC" };
  if (query.postType) {
    const pt = String(query.postType).trim().toUpperCase();
    if (ALLOWED_POST_TYPES.includes(pt)) {
      filter.postType = pt;
    }
  }

  const [items, total] = await Promise.all([
    Post.find(filter)
      .populate(postPopulateList)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
    Post.countDocuments(filter),
  ]);

  let likedSet = new Set();
  const playerId = await resolveOptionalPlayerId(accountId);
  if (playerId && items.length > 0) {
    const likes = await PostLike.find({
      playerId,
      postId: { $in: items.map((p) => p._id) },
    })
      .select("postId")
      .lean();
    likedSet = new Set(likes.map((l) => String(l.postId)));
  }

  return {
    items: items.map((p) => ({ ...p, likedByMe: likedSet.has(String(p._id)) })),
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum),
    },
  };
};

// 3. Toggle Like / Unlike (atomic findOneAndDelete + $inc có điều kiện tránh race condition)
const toggleLikePost = async (accountId, postId) => {
  if (!isValidId(postId)) throw createServiceError("Invalid post id", 400);

  const playerId = await playerService.getPlayerIdByAccountId(accountId);
  const post = await Post.findOne({ _id: postId, status: "ACTIVE" })
    .select("authorId teamId visibility likeCount")
    .lean();
  await assertCanAccessPost(post, playerId);

  const deleted = await PostLike.findOneAndDelete({ postId, playerId }).lean();
  if (deleted) {
    const updated = await Post.findOneAndUpdate(
      { _id: postId, likeCount: { $gt: 0 } },
      { $inc: { likeCount: -1 } },
      { new: true },
    ).select("likeCount");
    return {
      liked: false,
      likeCount: updated?.likeCount ?? 0,
      postAuthorId: post.authorId,
    };
  }

  try {
    await PostLike.create({ postId, playerId });
  } catch (error) {
    if (error.code === 11000) {
      return {
        liked: true,
        likeCount: post.likeCount,
        postAuthorId: post.authorId,
      };
    }
    throw error;
  }

  const updated = await Post.findByIdAndUpdate(
    postId,
    { $inc: { likeCount: 1 } },
    { new: true },
  ).select("likeCount");

  // await notifyByPlayerId({
  //   recipientPlayerId: post.authorId,
  //   actorPlayerId: playerId,
  //   type: "POST_LIKED",
  //   title: "Có lượt thích mới",
  //   message: "Ai đó vừa thích bài viết của bạn.",
  //   targetType: "POST",
  //   targetId: postId,
  //   actionUrl: `/posts/${postId}`,
  //   dedupeKey: `POST_LIKED:${postId}:${playerId}`,
  // });

  return {
    liked: true,
    likeCount: updated?.likeCount ?? post.likeCount + 1,
    postAuthorId: post.authorId,
  };
};

// 4. Tạo comment + tăng commentCount
const createComment = async (accountId, postId, payload = {}) => {
  if (!isValidId(postId)) throw createServiceError("Invalid post id", 400);

  const content = String(payload.content ?? "").trim();
  if (!content) throw createServiceError("Comment content is required", 400);

  const playerId = await playerService.getPlayerIdByAccountId(accountId);
  const post = await Post.findOne({ _id: postId, status: "ACTIVE" })
    .select("_id authorId teamId visibility")
    .lean();
  await assertCanAccessPost(post, playerId);

  let parentCommentId = null;
  if (payload.parentCommentId) {
    if (!isValidId(payload.parentCommentId)) {
      throw createServiceError("Invalid parentCommentId", 400);
    }
    const parent = await PostComment.findOne({
      _id: payload.parentCommentId,
      postId,
      status: "ACTIVE",
    })
      .select("_id parentCommentId")
      .lean();
    if (!parent) throw createServiceError("Parent comment not found", 404);
    if (parent.parentCommentId) {
      throw createServiceError("Nested replies are limited to 1 level", 400);
    }
    parentCommentId = parent._id;
  }

  const comment = await PostComment.create({
    postId,
    authorId: playerId,
    content,
    parentCommentId,
    status: "ACTIVE",
  });

  const updatedPost = await Post.findByIdAndUpdate(
    postId,
    { $inc: { commentCount: 1 } },
    { new: true },
  ).select("commentCount");

  await comment.populate(commentAuthorPopulate);

  const actorUser = comment.authorId?.userId;
  const actorName = actorUser?.name || "Ai đó";
  const preview = content.length > 80 ? `${content.slice(0, 80)}...` : content;

  // await notifyByPlayerId({
  //   recipientPlayerId: post.authorId,
  //   actorPlayerId: playerId,
  //   actorId: actorUser?._id || null,
  //   type: "POST_COMMENTED",
  //   title: "Có bình luận mới",
  //   message: `${actorName} đã bình luận: "${preview}"`,
  //   targetType: "POST",
  //   targetId: post._id,
  //   actionUrl: `/posts/${post._id}`,
  // });

  return {
    comment,
    commentCount: updatedPost?.commentCount ?? 1,
    postAuthorId: post.authorId,
  };
};

// 5. Danh sách comment của 1 bài
const getComments = async (postId, query = {}, accountId = null) => {
  if (!isValidId(postId)) throw createServiceError("Invalid post id", 400);

  const post = await Post.findOne({ _id: postId, status: "ACTIVE" })
    .select("_id teamId visibility")
    .lean();
  const playerId = await resolveOptionalPlayerId(accountId);
  await assertCanAccessPost(post, playerId);

  const pageNum = Math.max(1, Number(query.page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(query.limit) || 20));
  const skip = (pageNum - 1) * limitNum;

  const filter = { postId, status: "ACTIVE" };
  const [items, total] = await Promise.all([
    PostComment.find(filter)
      .populate(commentAuthorPopulate)
      .sort({ createdAt: 1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
    PostComment.countDocuments(filter),
  ]);

  return {
    items,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum),
    },
  };
};

export {
  createPost,
  getCommunityFeed,
  toggleLikePost,
  createComment,
  getComments,
};
