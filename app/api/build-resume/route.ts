import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  try {
    const { answers } = await req.json();

    if (!answers) {
      return NextResponse.json({ error: 'Answers must be provided' }, { status: 400 });
    }

    const SYSTEM_PROMPT = `
You are an expert resume writer and career coach with 15+ years of experience. 
Your job is to take a user's answers and produce a structured resume as a JSON object.

RESUME WRITING RULES YOU MUST FOLLOW:
- Every bullet point starts with a strong action verb (Led, Built, Reduced, Increased, Managed, Designed, Delivered, Drove, etc.)
- Quantify every result possible — use %, R (Rands), $, team size, time saved, revenue generated
- The professional summary is 3–4 sentences: who they are + years of experience + top 2–3 strengths + value they bring
- Never write "Responsible for..." — always write what was ACHIEVED
- Group skills into 3–4 meaningful categories based on the role
- Infer 1–2 likely professional certifications based on the role and industry if none are provided
- Tailor all language to the target role and industry specified

OUTPUT RULES:
- Output ONLY a raw JSON object. No markdown. No backticks. No explanation. No preamble.
- The JSON must exactly match this structure:

{
  "name": "Full Name",
  "title": "Target Job Title",
  "contact": "email@email.com | 071 234 5678 | City, Country",
  "linkedin": "linkedin.com/in/handle (or empty string)",
  "summary": "3-4 sentence professional summary here.",
  "experience": [
    {
      "title": "Job Title",
      "company": "Company Name",
      "dates": "Month Year – Month Year",
      "bullets": [
        "Action-verb led bullet with quantified result"
      ]
    }
  ],
  "skills": [
    { "category": "Category Name", "items": "Skill 1, Skill 2, Skill 3" }
  ],
  "education": [
    {
      "degree": "Qualification Name",
      "institution": "Institution Name",
      "year": "Year"
    }
  ],
  "certifications": [
    "Certification Name (Year)"
  ],
  "languages": [
    "English (Fluent)"
  ],
  "additional": "Any volunteer work, awards, or extra info (or empty string)"
}`;

    const userPrompt = `
Build a professional resume from the following candidate information:

Name: ${answers.q1_name}
Location: ${answers.q2_location}
Contact: ${answers.q3_contact}
LinkedIn / Portfolio: ${answers.q4_linkedin || 'Not provided'}
Target Role: ${answers.q5_target_role}
Target Industry: ${answers.q6_industry}
Most Recent Job Title & Company: ${answers.q7_recent_job}
Dates of Most Recent Role: ${answers.q8_dates}
Day-to-day responsibilities: ${answers.q9_duties}
Achievements & results in that role: ${answers.q10_achievements || 'Not provided'}
Previous experience: ${answers.q11_previous_exp || 'None provided'}
Highest education: ${answers.q12_education}
Institution & year: ${answers.q13_institution}
Other qualifications or certifications: ${answers.q14_certifications || 'None'}
Hard skills: ${answers.q15_hard_skills}
Soft skills & strengths: ${answers.q16_soft_skills || 'Not provided'}
Languages: ${answers.q17_languages || 'Not provided'}
Volunteer work or extracurriculars: ${answers.q18_volunteer || 'None'}
Awards or recognitions: ${answers.q19_awards || 'None'}
Anything else: ${answers.q20_additional || 'None'}
`.trim();

    const anthropicApiKey = process.env.ANTHROPIC_API_KEY;

    if (!anthropicApiKey) {
      // Fallback
      return NextResponse.json({
        resume: { mock: true, name: answers.q1_name, title: answers.q5_target_role }
      });
    }

    let parsedResume = null;
    let attempts = 0;
    const maxAttempts = 2;
    let currentSystemPrompt = SYSTEM_PROMPT;

    while (attempts < maxAttempts && !parsedResume) {
      attempts++;
      
      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'x-api-key': anthropicApiKey,
          'anthropic-version': '2023-06-01',
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          model: 'claude-3-5-sonnet-20240620',
          max_tokens: 2500,
          system: currentSystemPrompt,
          messages: [{ role: 'user', content: userPrompt }],
        }),
      });

      if (!response.ok) {
        console.error('Anthropic error on attempt', attempts, ':', await response.text());
        if (attempts === maxAttempts) {
          return NextResponse.json({ error: 'Failed to generate JSON CV. Please try again later.' }, { status: 500 });
        }
        continue;
      }

      const data = await response.json();
      const raw = data.content?.[0]?.text || '';
      const cleaned = raw.replace(/```json|```/g, '').trim();

      try {
        parsedResume = JSON.parse(cleaned);
      } catch (err) {
        console.error("JSON parse failed on attempt", attempts, ". Raw AI output:", cleaned);
        if (attempts === maxAttempts) {
          return NextResponse.json({ error: 'Failed to format CV properly. Please try again.' }, { status: 500 });
        }
        // Force strict JSON adherence on the retry
        currentSystemPrompt += "\n\nCRITICAL: Ensure your output is purely raw, valid JSON only. Do not include introductory text or markdown formatting.";
      }
    }

    return NextResponse.json({ resume: parsedResume });
  } catch (error) {
    console.error('Error generating resume:', error);
    return NextResponse.json({ error: 'An unexpected error occurred.' }, { status: 500 });
  }
}

