const express = require('express');
const cors = require('cors');
const { GoogleGenAI } = require('@google/genai');

const app = express();
app.use(cors());
app.use(express.json());

// Pulls securely from the environment memory we inject via terminal
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

app.post('/api/calculate-quote', async (req, res) => {
  try {
    const { category, productType, dimensions } = req.body;
    let width = parseFloat(dimensions.width);
    let drop = dimensions.drop ? parseFloat(dimensions.drop) : null;
    let pricingNotes = "";
    
    // Core Business Rule: Price rods/tracks in 0.5m increments with free custom cutting
    if (category === 'Tracks' || category === 'Rods') {
      let lengthInMeters = width / 1000;
      let roundedLengthInMeters = Math.ceil(lengthInMeters * 2) / 2;
      pricingNotes = `The client requested a custom width of ${width}mm. Per our store rules, we charge based on the nearest 0.5-meter increment (${roundedLengthInMeters}m), but we cut it down to exactly ${width}mm at no extra charge.`;
    } else if (category === 'Blinds') {
      pricingNotes = `The client requested a custom blind measuring ${width}mm Width x ${drop}mm Drop. Use our standard matrix rules.`;
    }

    // Direct Gemini 1.5 Flash generation call
    const response = await ai.models.generateContent({
      model: 'gemini-1.5-flash',
      contents: `You are the expert pricing assistant for Curtain Hardware & Blinds Co. Formulate a polished quote summary: Product: ${productType}, Width ${width}mm ${drop ? `x Drop ${drop}mm` : ''}. Context: ${pricingNotes}. State the cost clearly and explicitly note that custom precision cutting to size is free.`
    });

    res.json({ text: response.text });
  } catch (error) {
    res.status(500).json({ error: "Failed to process quote." });
  }
});

app.listen(80, () => console.log('Live'));
