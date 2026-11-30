const { answerQuestion } = require("./rag.service");

async function askQuestion(req, res, next) {
  try {
    const { question, documentId } = req.body;

    if (typeof question !== "string" || !question.trim()) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid question",
      });
    }

    const result = await answerQuestion(req.app.locals.db, {
      question: question.trim(),
      documentId,
    });

    res.status(200).json({
      success: true,
      question: question.trim(),
      answer: result.answer,
      sources: result.sources,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  askQuestion,
};