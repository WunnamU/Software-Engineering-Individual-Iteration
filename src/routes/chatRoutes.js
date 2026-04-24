const express = require("express");
const router = express.Router();
router.post("/test-message", (req, res) => {
  const db = require("../../db");

  const sql = `
    INSERT INTO messages (conversation_id, sender, model_name, message_text)
    VALUES (?, ?, ?, ?)
  `;

  db.query(sql, [1, "user", "user", "This is a test message"], (err, result) => {
    if (err) {
      console.error("Insert failed:", err);
      return res.status(500).json({ error: "Insert failed" });
    }

    res.json({ message: "Message saved", id: result.insertId });
  });
});

router.post("/multi-chat", async (req, res) => {
  const db = require("../../db");

  const { prompt, models } = req.body;

  if (!prompt || !models || models.length === 0) {
    return res.status(400).json({ error: "Prompt and models are required" });
  }

  const conversationSql = `
    INSERT INTO conversations (user_id, title)
    VALUES (?, ?)
  `;

  db.query(conversationSql, [1, prompt.substring(0, 50)], (err, conversationResult) => {
    if (err) {
      console.error("Conversation insert failed:", err);
      return res.status(500).json({ error: "Conversation insert failed" });
    }

    const conversationId = conversationResult.insertId;

    const userMessageSql = `
      INSERT INTO messages (conversation_id, sender, model_name, message_text)
      VALUES (?, ?, ?, ?)
    `;

    db.query(userMessageSql, [conversationId, "user", "user", prompt], (err) => {
      if (err) {
        console.error("User message insert failed:", err);
        return res.status(500).json({ error: "User message insert failed" });
      }

      const responses = models.map((model) => ({
        model,
        response: `Fake response from ${model} for: ${prompt}`
      }));

      responses.forEach((r) => {
        db.query(userMessageSql, [conversationId, "ai", r.model, r.response]);
      });

      res.json({
        conversationId,
        prompt,
        responses
      });
    });
  });
});

const chatController = require("../controllers/chatController");
const requireAuth = require("../middleware/requireAuth");

router.use(requireAuth);

router.post("/new", chatController.newConversation);
router.get("/conversations", chatController.getConversations);
router.get("/conversations/:id", chatController.getConversation);
router.post("/conversations/:id/message", chatController.sendMessage);
router.get("/search", chatController.searchConversations);

module.exports = router;