var express = require("express");
var router = express.Router();
let messageController = require("../controllers/messages");
let { CheckLogin } = require("../utils/authHandler");
let { uploadImage } = require("../utils/uploadHandler");

// Router 1: Lấy toàn bộ message từ user hiện tại đến userID
router.get("/:userID", CheckLogin, messageController.getMessages);

// Router 2: Post nội dung tin nhắn, dùng uploadImage xử lý text/file tự động
router.post("/", CheckLogin, uploadImage.single("file"), messageController.createMessage);

// Router 3: Mở rộng lấy tổng quan các đoạn chat của dòng user
router.get("/", CheckLogin, messageController.getAllConversations);

module.exports = router;
