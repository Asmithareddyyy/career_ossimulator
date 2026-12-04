# CareerOS: Future-Self Simulator

> **From career confusion to career clarity.** Built for Indian students (Class 10 to Final-Year College) to *test-drive* careers through AI-powered micro-simulations instead of generic advice.

## Why CareerOS?
Most students after Class 10 or in engineering college are bombarded with scattered courses, generic blogs, and resume templates. **CareerOS** acts as a personal AI career operating system with 4 interconnected modules:

1. **Onboarding & "Ikigai" Discovery (Block 1)**: Interactive 5-step wizard analyzing education level, flow subjects, preferred work style, 1-year goal, and weekly bandwidth to generate 3 distinct Gemini-powered paths: **The Safe Bet**, **The High-Growth Tech Path**, and **The Wildcard Hybrid Role**.
2. **"Day-in-the-Life" Micro-Simulator**: Interactive 3-step crisis/task simulation for any chosen career. Evaluates choices or custom free-text responses, scores **Analytical**, **Creative**, and **Execution** aptitude, and delivers an honest verdict on whether you'd enjoy the job day-to-day.
3. **Proof-of-Work Roadmap & Weekend Sprint Generator (Blocks 2 & 4)**: Locks in a career to generate a 4-week milestone roadmap with live **Career Readiness Score** tracking, plus a **48-Hour Weekend Sprint Generator** tailored to your exact skill level.
4. **Proactive Co-Pilot Agent & Opportunity Radar (Blocks 5 & 8)**: Persistent AI sidebar remembering your profile, simulation scores, and roadmap progress. Proactively generates **This Week's Action Plan**, matches realistic Indian hackathons/internships with a **Generate Pitch/Application Strategy** button, and supports live chat to dynamically re-plan your roadmap (e.g., *"I only have 5 hours this week, adjust my plan"*).

## Quick Start (Local — Zero API Key Needed)

```bash
python server.py
```

Open `http://localhost:8080` in your browser. **No login and no Gemini API key required!**

> **Built-in Intelligence + Optional Live Gemini**: CareerOS runs 100% end-to-end with its built-in context-aware CareerOS AI Engine (zero API keys needed). If you also want to connect live `gemini-2.5-flash`, you can optionally set `GEMINI_API_KEY` in `.env` or Cloud Run environment variables.
>
> **Demo Mode for Judges**: Click **"Aarav — Class 10"** or **"Priya — 2nd Year CSE"** on the landing screen to instantly load a full end-to-end profile, simulation scores, roadmap, and Co-Pilot state.

## Deploy to Google Cloud Run

```bash
gcloud run deploy careeros \
  --source . \
  --platform managed \
  --region asia-south1 \
  --allow-unauthenticated \
  --set-env-vars GEMINI_API_KEY=your_key_here
```
