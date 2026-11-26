
require('dotenv').config();

const express = require('express');
const cors = require('cors');
const { GoogleGenAI } = require('@google/genai');

const app = express();

app.use(cors());
app.use(express.json({ limit: '20mb' }));

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

app.get('/', (req, res) => {
  res.send('Math Solver Gemini Backend is running!');
});

app.post('/solve', async (req, res) => {
  try {
    const { question, imageBase64, imageMimeType } = req.body;

    if ((!question || typeof question !== 'string') && !imageBase64) {
      return res.status(400).json({
        error: 'Please provide a maths question or image.',
      });
    }

    const parts = [];

    if (imageBase64) {
      const mimeType = imageMimeType || 'image/jpeg';

      if (!['image/jpeg', 'image/png', 'image/webp',
            'image/heic', 'image/heif'].includes(mimeType)) {
        return res.status(400).json({
          error: 'Unsupported image format.',
        });
      }

      parts.push({
        inlineData: {
          mimeType: mimeType,
          data: imageBase64,
        },
      });
    }

    parts.push({
      text: `
You are an expert mathematics tutor.

IMPORTANT:
${imageBase64
  ? 'First inspect the attached image yourself. Read the actual mathematical question carefully. Do not blindly trust any OCR text.'
  : 'Solve the provided text question.'}

1. Identify the exact question.
2. If an image is attached, transcribe the question first.
3. Identify what is given and what is required.
4. Choose the correct mathematical method.
5. Show every important calculation step.
6. Explain in simple language.
7. Clearly show the final answer.

Pay special attention to:
- Plus and minus signs.
- Multiplication and division.
- Fractions and decimal points.
- Powers, roots and brackets.
- Handwritten numbers and symbols.

Never invent missing numbers or symbols.
If the image is blurry or a symbol cannot be identified,
ask the student to upload a clearer image.

${question ? 'Additional OCR text: ' + question : ''}
`,
    });

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash-lite',
      contents: [
        {
          role: 'user',
          parts: parts,
        },
      ],
    });

    res.json({
      answer: response.text || 'No answer was returned.',
    });

  } catch (error) {
    console.error('Gemini Error:', error.message);

    res.status(500).json({
      error: error.message,
    });
  }
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Math Solver Gemini Backend running on port ${PORT}`);
});
