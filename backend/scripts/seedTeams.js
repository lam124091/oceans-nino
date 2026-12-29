import "dotenv/config";

import mongoose from "mongoose";

import Team from "../models/team.model.js";

const sampleTeamsData = [
  {
    name: "Saigon Ballers",
    logo: null,
    description:
      "Đội 5x5 sinh hoạt đều đặn tối thứ 3 - 5 - 7, ưu tiên tinh thần fair-play và chạy bài phối hợp.",
    skillLevel: "INTERMEDIATE",
    area: {
      province: "TP.HCM",
      city: "Phú Nhuận",
      ward: "Phường 2",
    },
    isRecruiting: true,
    status: "ACTIVE",
    disbandedAt: null,
    stats: {
      matchesPlayed: 12,
      wins: 8,
      losses: 4,
    },
  },
  {
    name: "Bách Khoa Street",
    logo: null,
    description:
      "Anh em sinh viên đam mê bóng rổ phong trào, hay giao lưu kèo 5x5 cuối tuần.",
    skillLevel: "AMATEUR",
    area: {
      province: "Hà Nội",
      city: "Hai Bà Trưng",
      ward: "Bách Khoa",
    },
    isRecruiting: true,
    status: "ACTIVE",
    disbandedAt: null,
    stats: {
      matchesPlayed: 8,
      wins: 5,
      losses: 3,
    },
  },
  {
    name: "Đà Nẵng Hoops 3x3",
    logo: null,
    description:
      "Chuyên kèo 3x3 cường độ cao khu vực Hải Châu, tuyển thêm 1-2 guard biết đánh pick & roll.",
    skillLevel: "ADVANCED",
    area: {
      province: "Đà Nẵng",
      city: "Hải Châu",
      ward: "Hòa Cường Bắc",
    },
    isRecruiting: true,
    status: "ACTIVE",
    disbandedAt: null,
    stats: {
      matchesPlayed: 15,
      wins: 11,
      losses: 4,
    },
  },
  {
    name: "Biên Hòa Newbies",
    logo: null,
    description:
      "Đội mới lập dành cho anh em mới tập chơi, vui là chính, không áp lực thắng thua.",
    skillLevel: "BEGINNER",
    area: {
      province: "Đồng Nai",
      city: "Biên Hòa",
      ward: "Tân Hiệp",
    },
    isRecruiting: true,
    status: "ACTIVE",
    disbandedAt: null,
    stats: {
      matchesPlayed: 3,
      wins: 1,
      losses: 2,
    },
  },
  {
    name: "Thủ Đức Warriors",
    logo: null,
    description:
      "Đội đã đủ quân số 12 người, tạm đóng tuyển quân để tập trung giao lưu giải nội bộ.",
    skillLevel: "INTERMEDIATE",
    area: {
      province: "TP.HCM",
      city: "Thủ Đức",
      ward: "Linh Trung",
    },
    isRecruiting: false,
    status: "ACTIVE",
    disbandedAt: null,
    stats: {
      matchesPlayed: 20,
      wins: 14,
      losses: 6,
    },
  },
];

const seedTeams = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("Đã kết nối MongoDB, bắt đầu seed dữ liệu đội mẫu...");

    for (const team of sampleTeamsData) {
      await Team.findOneAndUpdate(
        { name: team.name, status: "ACTIVE" },
        { $setOnInsert: team },
        { upsert: true, new: true, runValidators: true },
      );
    }

    console.log(`Đã seed ${sampleTeamsData.length} đội bóng mẫu.`);
  } catch (error) {
    console.error("Seed teams thất bại:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
    console.log("Đã đóng kết nối MongoDB.");
  }
};

seedTeams();
