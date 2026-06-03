import express from 'express';
import { GoogleGenerativeAI } from '@google/generative-ai';
import dotenv from 'dotenv';
import { dbService } from '../js/dbService.js';

dotenv.config();

const router = express.Router();

// Initialize Gemini client helper
const getGeminiClient = (clientKey) => {
  const apiKey = clientKey || process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'YOUR_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenerativeAI(apiKey);
};

// === 1. SKILL GAP ANALYSIS ===
router.post('/gap-analysis', async (req, res) => {
  const { resumeText, userSkills, apiKey } = req.body;
  const genAI = getGeminiClient(apiKey);

  if (!genAI) {
    console.log('Gemini API key missing. Returning mocked Skill Gap Analysis...');
    // Return mock fallback
    return res.json({
      missingSkills: ['Docker Containerization', 'AWS Cloud Infrastructure', 'CI/CD Pipelines'],
      trendingSkills: ['Kubernetes orchestration', 'Terraform (IaC)', 'Generative AI Prompting'],
      readinessText: 'You know React and Node.js. Learning Docker and AWS would increase your cloud-native backend readiness by 35% and make you highly competitive for modern developer roles.',
      recommendedSkills: ['Docker', 'AWS', 'CI/CD']
    });
  }

  try {
    const model = genAI.getGenerativeModel({ 
      model: 'gemini-1.5-flash',
      generationConfig: { responseMimeType: 'application/json' }
    });

    const prompt = `
      You are an expert tech talent analyst. Analyze the following developer's resume/profile content:
      "${resumeText}"
      Their current self-reported skills: ${JSON.stringify(userSkills)}

      Perform a Skill Gap Analysis. Identify:
      1. Top 3 missing skills they should learn to complement their stack.
      2. Top 3 trending/hot skills in their domain (e.g. Web Development or AI/ML).
      3. A summary statement (readiness text) estimating how these skills boost their career, in the format: "You know [current skills]. Learning [missing skills] would increase your [domain] readiness by [X]% because..."
      4. A clean list of recommended skill tags.

      Return the response strictly as a JSON object matching this schema:
      {
        "missingSkills": ["skill1", "skill2", "skill3"],
        "trendingSkills": ["skill1", "skill2", "skill3"],
        "readinessText": "The detailed explanation string here",
        "recommendedSkills": ["tag1", "tag2", "tag3"]
      }
    `;

    const result = await model.generateContent(prompt);
    const responseText = result.response.text();
    return res.json(JSON.parse(responseText));
  } catch (error) {
    console.error('Gemini API Error (Gap Analysis):', error);
    return res.status(500).json({ error: 'Failed to process AI request. ' + error.message });
  }
});

// === 2. LEARNING PATH / ROADMAP GENERATOR ===
router.post('/learning-path', async (req, res) => {
  const { teachSkill, learnSkill, apiKey } = req.body;
  const genAI = getGeminiClient(apiKey);

  if (!genAI) {
    console.log('Gemini API key missing. Returning mocked Learning Roadmap...');
    return res.json({
      learningPath: [
        `Week 1: Foundations of ${learnSkill} — Core syntax, environment setup, and basic components.`,
        `Week 2: Advanced Topics in ${learnSkill} — State management, standard hooks, and API integrations.`,
        `Week 3: Practical Projects in ${learnSkill} — Creating forms, handling routing, and styling layouts.`,
        `Week 4: Capstone Portfolio Build — Deploying a live project with clean coding standards.`
      ]
    });
  }

  try {
    const model = genAI.getGenerativeModel({
      model: 'gemini-1.5-flash',
      generationConfig: { responseMimeType: 'application/json' }
    });

    const prompt = `
      Generate a practical, weekly peer-to-peer 4-week learning roadmap for a student who wants to learn: "${learnSkill}".
      The student has agreed to a skill swap. Keep each week concise, structured, and achievable in a peer-learning setup.

      Return the response strictly as a JSON object matching this schema:
      {
        "learningPath": [
          "Week 1: ...",
          "Week 2: ...",
          "Week 3: ...",
          "Week 4: ..."
        ]
      }
    `;

    const result = await model.generateContent(prompt);
    const responseText = result.response.text();
    return res.json(JSON.parse(responseText));
  } catch (error) {
    console.error('Gemini API Error (Roadmap):', error);
    return res.status(500).json({ error: 'Failed to generate roadmap.' });
  }
});

// === 3. SESSION AGENDA GENERATOR ===
router.post('/agenda', async (req, res) => {
  const { senderTeach, receiverTeach, apiKey } = req.body;
  const genAI = getGeminiClient(apiKey);

  if (!genAI) {
    return res.json({
      agenda: `1-Hour Skill Swap Agenda:
- 00:00 - 00:05 | Meet & greet, align session goals
- 00:05 - 00:30 | Focus on ${senderTeach} (taught by sender) - Foundations, live code-along, and Q&A
- 00:30 - 00:55 | Focus on ${receiverTeach} (taught by receiver) - Core concepts, standard practices, and implementation
- 00:55 - 01:00 | Recap, discuss next study roadmap, and agree on next meet dates`
    });
  }

  try {
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
    const prompt = `
      Create a detailed, 1-hour agenda for a peer-to-peer skill exchange session where:
      - Student A teaches Student B: "${senderTeach}" (25 minutes)
      - Student B teaches Student A: "${receiverTeach}" (25 minutes)
      Include timestamps, key sub-topics to cover, and practical advice.
    `;
    const result = await model.generateContent(prompt);
    return res.json({ agenda: result.response.text() });
  } catch (error) {
    console.error('Gemini API Error (Agenda):', error);
    return res.status(500).json({ error: 'Failed to generate agenda.' });
  }
});

// === 4. SESSION SUMMARY & HOMEWORK GENERATOR ===
router.post('/summary', async (req, res) => {
  const { sessionNotes, topic, apiKey } = req.body;
  const genAI = getGeminiClient(apiKey);

  if (!genAI) {
    console.log('Gemini API key missing. Returning mocked Session Summary...');
    return res.json({
      keyConcepts: [`Foundations of ${topic}`, 'Understanding structure and styling', 'Component states'],
      actionItems: ['Write out a basic script locally', 'Set up GitHub repository for the study swap'],
      resources: [`Official documentation for ${topic}`, 'Recommended free youtube crash course'],
      homework: [`Build a single card layout containing profile data using ${topic}`]
    });
  }

  try {
    const model = genAI.getGenerativeModel({
      model: 'gemini-1.5-flash',
      generationConfig: { responseMimeType: 'application/json' }
    });

    const prompt = `
      Analyze these raw notes taken from a peer skill exchange session on the topic "${topic}":
      "${sessionNotes}"

      Generate a clean, structured session summary for the student containing:
      1. Key concepts learned (up to 3 items).
      2. Practical action items for review (up to 2 items).
      3. Useful resource recommendations (up to 2 items).
      4. A specific homework mini-task to cement their knowledge (1 item).

      Return the response strictly as a JSON object matching this schema:
      {
        "keyConcepts": ["concept1", "concept2", "concept3"],
        "actionItems": ["action1", "action2"],
        "resources": ["resource1", "resource2"],
        "homework": ["homeworkTaskDescription"]
      }
    `;

    const result = await model.generateContent(prompt);
    const responseText = result.response.text();
    return res.json(JSON.parse(responseText));
  } catch (error) {
    console.error('Gemini API Error (Summary):', error);
    return res.status(500).json({ error: 'Failed to generate summary.' });
  }
});

// === 5. AI CHAT MATCHMAKER ASSISTANT ===
router.post('/matchmaker', async (req, res) => {
  const { query, currentUserId, apiKey } = req.body;
  const genAI = getGeminiClient(apiKey);

  try {
    const users = await dbService.getUsers();
    // Filter out current user if valid ID passed
    const activePeers = users.filter(u => u._id.toString() !== currentUserId);

    const peerInfoString = activePeers.map(u => (
      `User ID: ${u._id}, Name: ${u.name}, Teaches: ${u.teaches.join(', ')}, Learns: ${u.learns.join(', ')}, Experience: ${u.experienceLevel}, Availability: ${u.availability}, Bio: ${u.bio}`
    )).join('\n');

    if (!genAI) {
      console.log('Gemini API key missing. Returning mocked Matchmaker suggestion...');
      // Simple local search matching logic as fallback
      const searchTerms = query.toLowerCase();
      const matchedPeer = activePeers.find(u => 
        u.teaches.some(t => searchTerms.includes(t.toLowerCase())) ||
        u.learns.some(l => searchTerms.includes(l.toLowerCase()))
      ) || activePeers[0];

      return res.json({
        reply: `Based on your request, I searched the directory and found a strong match! 
        **${matchedPeer.name}** teaches ${matchedPeer.teaches.join(', ')} and wants to learn ${matchedPeer.learns.join(', ')}. 
        Their profile matches your interest. You can request a swap with them directly!`,
        matchedUserId: matchedPeer._id
      });
    }

    const model = genAI.getGenerativeModel({
      model: 'gemini-1.5-flash',
      generationConfig: { responseMimeType: 'application/json' }
    });

    const prompt = `
      You are the SkillSwap Smart Matchmaker Assistant. Your job is to help users find the perfect peer swap.
      Below is the list of available student peers in our database:
      ${peerInfoString}

      The user asks: "${query}"

      Analyze the query and the peers. Find the best matching candidate.
      Write a friendly reply recommending the best peer. Explain briefly why they are a good match.
      If no match is found, pick the closest match and suggest they check it out.
      Provide the matched peer's User ID.

      Return the response strictly as a JSON object matching this schema:
      {
        "reply": "Your markdown-formatted text response recommending the user",
        "matchedUserId": "The actual Mongo ObjectId string of the matched user, or null if none matches"
      }
    `;

    const result = await model.generateContent(prompt);
    const responseText = result.response.text();
    return res.json(JSON.parse(responseText));
  } catch (error) {
    console.error('Gemini API Error (Matchmaker):', error);
    return res.status(500).json({ error: 'Failed to process matchmaker chat.' });
  }
});

export default router;
