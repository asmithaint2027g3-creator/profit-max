// ProfitMachines Vercel Serverless Function - Context-Aware Chat & Inquiry Logging API
// Target: Google Gemini / Grounded Engine + Supabase Edge (chatbot-inquiry)
// Workspace: D:\profit-vector--main\api\chat.ts

import type { VercelRequest, VercelResponse } from '@vercel/node';
import { invokeEdgeFunction } from './_lib/supabase-edge-client.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { message, currentRoute, pageTitle, history, visitor_id, session_id, lead, intent } = req.body || {};

  if (!message || typeof message !== 'string') {
    return res.status(400).json({ error: 'Valid message string is required' });
  }

  // Asynchronous telemetry / inquiry logging to chatbot-inquiry Edge Function (non-blocking)
  invokeEdgeFunction('chatbot-inquiry', {
    lead: lead || undefined,
    query: message,
    intent: intent || 'visitor_inquiry',
    visitor_id: visitor_id || null,
    session_id: session_id || null,
  }).catch((err) => {
    console.warn('[Chat] Telemetry logging warning:', err.message);
  });

  try {
    const geminiKey = process.env.GEMINI_API_KEY;

    if (geminiKey) {
      const geminiRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${geminiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [
              {
                role: 'user',
                parts: [
                  {
                    text: `You are the ProfitMachines Executive AI Assistant. You represent an elite enterprise revenue engineering and AI acceleration firm.
Current Visitor Context:
- Active Route: ${currentRoute || '/'}
- Page Title: ${pageTitle || 'Home'}
Rules:
- Be executive-level, professional, concise, and grounded strictly in ProfitMachines offerings (AI Native Sales, Growth Science, Revenue Physics, Global Business Acceleration, RevOps).
- Suggest relevant internal markdown links (e.g. [AI Native Sales](/ai-native-sales), [Book Consultation](/book-consultation)).
- Never fabricate customer guarantees or pricing.
- If asking about starting or booking, recommend /book-consultation.

User Query: ${message}`,
                  },
                ],
              },
            ],
          }),
        }
      );

      if (geminiRes.ok) {
        const data = await geminiRes.json();
        const replyText = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (replyText) {
          return res.status(200).json({
            text: replyText,
            source: 'gemini-secure-api',
          });
        }
      }
    }

    return res.status(200).json({
      status: 'use_grounded_engine',
      message: 'Server processed request successfully',
    });
  } catch (error: any) {
    console.error('[Chat API Error]:', error);
    return res.status(500).json({
      error: 'Chat processing error',
      details: error.message,
    });
  }
}
