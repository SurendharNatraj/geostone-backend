const express = require("express");
const cors = require("cors");
const app = express();

app.use(cors({
  origin: "*",
  methods: ["GET", "POST"],
  allowedHeaders: ["Content-Type", "Authorization"]
}));

app.use(express.json({ limit: "10mb" }));

const GROQ_API_KEY = process.env.GROQ_API_KEY;

app.get("/", (req, res) => {
  res.json({ status: "GeoStone Backend Running!" });
});

app.post("/analyze", async (req, res) => {
  try {
    const { imageBase64, imageMediaType } = req.body;

    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${GROQ_API_KEY}`
      },
      body: JSON.stringify({
        model: "meta-llama/llama-4-scout-17b-16e-instruct",
        messages: [
          {
            role: "system",
            content: "You are a geology expert. Respond with ONLY valid JSON. No markdown. No text outside JSON."
          },
          {
            role: "user",
            content: [
              { type: "image_url", image_url: { url: `data:${imageMediaType};base64,${imageBase64}` }},
              { type: "text", text: `Identify this rock or gemstone. Return ONLY valid JSON with these exact fields filled with real data:
{
  "name": "actual name",
  "scientificName": "actual scientific name",
  "category": "Gemstone or Igneous or Sedimentary or Metamorphic or Mineral",
  "confidence": 90,
  "overallRarity": "Common or Uncommon or Rare or Very Rare or Legendary",
  "estimatedValue": "price range",
  "physicalProperties": {"color": "","luster": "","transparency": "","hardness": "","crystalSystem": "","cleavage": "","fracture": "","specificGravity": "","streak": ""},
  "chemicalProperties": {"formula": "","composition": "","group": "","pH": ""},
  "formation": {"geologicalProcess": "","environment": "","associatedMinerals": ["",""],"geologicalAge": ""},
  "geographicLocations": {"topCountries": ["","",""],"indianOccurrence": "","worldFamousLocations": ["",""]},
  "uses": {"industrial": ["",""],"jewelry": "","medicinal": "","metaphysical": "","other": [""]},
  "identification": {"keyFeatures": ["","",""],"similarStones": ["",""],"howToDistinguish": ""},
  "grade": {"quality": "","clarity": "","cut": "","treatmentStatus": ""},
  "funFacts": ["","",""],
  "careInstructions": "",
  "warningNote": ""
}` }
            ]
          }
        ],
        max_tokens: 4000,
        temperature: 0.1
      })
    });

    const data = await response.json();
    if (data.error) return res.status(400).json({ error: data.error.message });

    let text = data.choices[0].message.content;
    text = text.replace(/```json/gi, "").replace(/```/g, "").trim();
    const start = text.indexOf("{");
    const end = text.lastIndexOf("}");
    if (start === -1 || end === -1) return res.status(400).json({ error: "No JSON found" });
    const jsonStr = text.substring(start, end + 1);
    const parsed = JSON.parse(jsonStr);
    res.json(parsed);

  } catch (err) {
    console.error("Error:", err.message);
    res.status(500).json({ error: err.message });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`GeoStone Server running on port ${PORT}`));
