// WithMe 24/7 AI helper service. Uses Google's free Gemini API (no paid service).
// The key lives in .env (EXPO_PUBLIC_GEMINI_API_KEY) and .env is in .gitignore.

const API_KEY = process.env.EXPO_PUBLIC_GEMINI_API_KEY ?? '';
// "latest" alias first so a retired model name does not break the app; fallback second.
const MODELS = ['gemini-flash-lite-latest', 'gemini-3.5-flash-lite', 'gemini-3.1-flash-lite', 'gemini-3.5-flash'];
const BASE = 'https://generativelanguage.googleapis.com/v1beta/models';

export type ChatMsg = { role: 'user' | 'model'; text: string };

export const EMERGENCY_REPLY =
  'If you are in danger right now, call 911. If you are thinking about hurting yourself, ' +
  'call or text 988 (Suicide & Crisis Lifeline). You can also tap SOS on the Dashboard to ' +
  'alert your Trusted Circle. I am an AI helper and cannot provide emergency help.';

// Checked on the phone BEFORE anything is sent to the AI, so it always works.
const EMERGENCY_PATTERNS =
  /(kill myself|suicid|end my life|want to die|hurt myself|self[- ]?harm|being (attacked|followed|assaulted)|someone is (attacking|following|breaking)|i.?m in danger|can.?t breathe|overdos)/i;

const SYSTEM_PROMPT = `You are the AI-enabled helper of WithMe 24/7, a friendly assistant inside the WithMe 24/7 personal safety app.
Answer questions about this app and basic personal-safety topics. Keep answers short (2-5 sentences), warm and clear.
If a question is unrelated to the app or safety, politely say you can only help with WithMe 24/7 and safety.
If you are not sure how the app works, say so. Never invent features.
You are not a therapist, doctor or emergency service. If someone seems to be in danger or thinking of self-harm, tell them to call 911 (or 988 for the Suicide & Crisis Lifeline) and to use SOS.

WHAT THE APP HAS:
- Welcome: first page. Create Account, "I already have an account" (Log In), and an optional About Us link.
- Create Account: email and password. Password must be at least 15 characters with one uppercase letter, one lowercase letter, one digit and one special character.
- Log In: email and password, or "Log In with device passcode" if Remember me was turned on. There is no Face ID.
- Forgot Password: sends a reset link by email, then the Reset Password page lets you set a new password and confirm it.
- App Locked: after 3 failed logins the app locks for 5 minutes. After each failed attempt a line shows the attempt count (1 of 3, 2 of 3).
- Dashboard: main page after login with a greeting, the SOS button and quick actions to every feature below.
- SOS Alert: a countdown in seconds that you can cancel. It gets your location and opens Messages so you can alert your Trusted Circle. After SOS you can go to the Wellbeing Journal and get an Aftercare Check-in.
- Trusted Circle: add and edit your emergency contacts.
- Check-in: shows a message and your contacts and opens Messages so you can tell them you are okay.
- Aftercare Check-in: asks how you are after an incident, saves your check-in, and shows Call 911 and Call 988 if you are not safe. A reminder about 30 minutes after SOS can open it.
- Wellbeing Journal: pick a mood, write an entry, save it, and see past entries.
- Safety Tips: a list of safety tips.
- Kid-in-Car Reminder: a repeating notification (every 1, 5 or 10 minutes) that your child is in the car, until you tap "My child is out of the car".
- About Us: information about the app.`;

let lastFetchError = '';
async function fetchOrNull(url: string, init: RequestInit): Promise<Response | null> {
  try {
    return await fetch(url, init);
  } catch (e) {
    lastFetchError = e instanceof Error ? e.message : String(e);
    return null;
  }
}

async function fetchOrNullOld(url: string, init: RequestInit): Promise<Response | null> {
  try {
    return await fetch(url, init);
  } catch {
    return null;
  }
}

export async function callGemini(body: Record<string, unknown>): Promise<string> {
  if (!API_KEY || API_KEY.startsWith('PASTE_')) throw new Error('NO_KEY');
  let lastStatus = 0;
  for (const model of MODELS) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 30000);
    try {
      const res = await fetchOrNull(`${BASE}/${model}:generateContent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': API_KEY },
        body: JSON.stringify(body),
        signal: controller.signal,
      });
      if (!res) { lastStatus = 408; continue; } // too slow or no connection: try the next model
      lastStatus = res.status;
      if ([404, 429, 500, 503].includes(res.status)) continue; // retired or busy, try the next model
      if (!res.ok) throw new Error(`HTTP_${res.status}`);
      const json = await res.json();
      const parts = json?.candidates?.[0]?.content?.parts ?? [];
      const text = parts.map((p: { text?: string }) => p.text ?? '').join('').trim();
      if (!text) throw new Error('EMPTY');
      return text;
    } finally {
      clearTimeout(timer);
    }
  }
  throw new Error(`HTTP_${lastStatus}${lastStatus === 408 ? " " + lastFetchError : ""}`);
}

export async function askWithMe(history: ChatMsg[], screenName: string): Promise<string> {
  const last = history[history.length - 1];
  if (last && last.role === 'user' && EMERGENCY_PATTERNS.test(last.text)) {
    return EMERGENCY_REPLY;
  }
  try {
    return await callGemini({
      systemInstruction: {
        parts: [{ text: `${SYSTEM_PROMPT}\n\nThe user is currently on the "${screenName}" page.` }],
      },
      contents: history.slice(-12).map((m) => ({ role: m.role, parts: [{ text: m.text }] })),
      generationConfig: { temperature: 0.4, maxOutputTokens: 1024 },
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : '';
    if (msg === 'NO_KEY') return 'The AI helper is not set up yet. Add the Gemini key to the .env file and restart the app.';
    if (msg === 'HTTP_429') return 'I am getting a lot of questions right now. Please try again in a minute.';
    if (msg === 'HTTP_400' || msg === 'HTTP_403') return 'The AI helper key was not accepted. Please check the key in the .env file.';
    return 'Sorry, I could not reach the AI helper. Check your internet connection and try again.';
  }
}
