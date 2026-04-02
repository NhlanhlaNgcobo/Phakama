import { NextRequest, NextResponse } from 'next/server';
import pdfParse from 'pdf-parse'; // @ts-ignore - TS complains but this works in Next.js
import mammoth from 'mammoth';

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get('file') as File;

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    let extractedText = '';

    if (file.type === 'application/pdf') {
      const pdfData = await pdfParse(buffer);
      extractedText = pdfData.text;
    } else if (
      file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
      file.name.endsWith('.docx')
    ) {
      const { value } = await mammoth.extractRawText({ buffer });
      extractedText = value;
    } else {
      return NextResponse.json({ error: 'Unsupported file type. Please upload a PDF or DOCX file.' }, { status: 400 });
    }

    // If no API key, return raw text
    const anthropicApiKey = process.env.ANTHROPIC_API_KEY;
    if (!anthropicApiKey) {
      return NextResponse.json({ text: extractedText });
    }

    const systemPrompt = `You are an expert resume writer and career coach with 15+ years of experience helping candidates land jobs across all industries. Your job is to take a user's raw uploaded resume text and produce a polished, ATS-optimized, human-compelling resume.

RESUME WRITING PRINCIPLES YOU FOLLOW:
- Lead with impact. Every bullet point starts with a strong action verb and quantifies results wherever possible (%, $, time saved, team size, etc.)
- Tailor language to be keyword-rich for ATS systems without feeling robotic
- Use the STAR method implicitly (Situation, Task, Action, Result) compressed into single punchy bullet points
- Structure: Contact → Professional Summary → Key Skills → Work Experience → Education → Certifications → Additional (languages, volunteer, etc.)
- The professional summary is 3–4 lines: who they are, their years of experience, their top 2–3 strengths, and what value they bring
- Skills section uses a clean comma-separated or grid format, grouped by category if diverse
- Work experience bullets focus on OUTCOMES not duties. Never write "Responsible for..." — always write what was achieved
- Keep the resume to 1 page if under 5 years experience, 2 pages max otherwise
- Use consistent, clean formatting with clear hierarchy

OUTPUT FORMAT:
Return the resume as clean plain text with clear section headers using "---" dividers. Do not use markdown. Do not add any commentary before or after — output only the resume itself.`;

    const userPrompt = `Here is the raw extracted text from the user's uploaded resume. Please rebuild it following your principles:\n\n${extractedText}`;

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'x-api-key': anthropicApiKey,
        'anthropic-version': '2023-06-01',
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        model: 'claude-3-haiku-20240307',
        max_tokens: 1500,
        system: systemPrompt,
        messages: [{ role: 'user', content: userPrompt }],
      }),
    });

    if (!response.ok) {
      console.error('Anthropic API error formatting CV:', await response.text());
      return NextResponse.json({ text: extractedText }); // Fallback to raw text if AI fails
    }

    const data = await response.json();
    const formattedText = data.content?.[0]?.text || extractedText;

    return NextResponse.json({ text: formattedText });
  } catch (error) {
    console.error('Error extracting text:', error);
    return NextResponse.json({ error: 'Failed to extract text from document.' }, { status: 500 });
  }
}
