const mongoose = require("mongoose");
const messageModel = require("../schemas/messages");

module.exports = {
  // Lấy toàn bộ message giữa user hiện tại và userID (Router 1)
  getMessages: async (req, res) => {
    try {
      const { userID } = req.params;
      const currentUserId = req.user._id;

      const messages = await messageModel
        .find({
          $or: [
            { from: currentUserId, to: userID },
            { from: userID, to: currentUserId },
          ],
        })
        .sort({ createdAt: 1 });

      res.status(200).send(messages);
    } catch (err) {
      res.status(500).send({ message: err.message });
    }
  },

  // Post nội dung tin nhắn (Router 2)
  createMessage: async (req, res) => {
    try {
      const currentUserId = req.user._id;
      const { to, text } = req.body;
      const isFile = !!req.file;

      const message = await messageModel.create({
        from: currentUserId,
        to,
        messageContent: {
          type: isFile ? "file" : "text",
          text: isFile ? req.file.path : text,
        },
      });

      res.status(201).send(message);
    } catch (err) {
      res.status(500).send({ message: err.message });
    }
  },

  // Lấy danh sách đoạn hội thoại (mỗi đoạn chat chỉ lấy message cuối cùng)
  getAllConversations: async (req, res) => {
    try {
      const currentUserId = new mongoose.Types.ObjectId(req.user._id);

      let messages = await messageModel.aggregate([
        // 1. Tìm tất cả tin nhắn gửi bởi hoặc gửi đến user hiện tại
        {
          $match: {
            $or: [{ from: currentUserId }, { to: currentUserId }],
          },
        },
        // 2. Sắp xếp tin nhắn mới nhất lên đầu
        { $sort: { createdAt: -1 } },
        // 3. Gom nhóm theo cặp (những tin nhắn giữa user1 và user2 là một nhóm), dù ai là người gửi
        {
          $group: {
            _id: {
              $cond: [
                { $gt: ["$from", "$to"] },
                { user1: "$from", user2: "$to" },
                { user1: "$to", user2: "$from" },
              ],
            },
            // Chỉ lấy tin nhắn đầu tiên (chính là tin nhắn mới nhất do đã sort ở trên)
            lastMessage: { $first: "$$ROOT" },
          },
        },
        // 4. Đẩy nội dung `lastMessage` ra ngoài thành root document
        { $replaceRoot: { newRoot: "$lastMessage" } },
        // 5. Sắp xếp lại danh sách các hội thoại theo thời gian mới nhất (tin nhắn vừa nhắn sẽ lên đầu tiên)
        { $sort: { createdAt: -1 } },
      ]);

      // Populate thêm thông tin from và to từ Collection User thay vì viết JOIN (lookup) dài ở Aggregate
      messages = await messageModel.populate(messages, {
        path: "from to",
        select: "username avatarUrl",
      });

      res.status(200).send(messages);
    } catch (err) {
      res.status(500).send({ message: err.message });
    }
  },
};
