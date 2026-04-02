import { NextRequest, NextResponse } from 'next/server'
import { Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType } from 'docx'
import ExcelJS from 'exceljs'
import JSZip from 'jszip'
import { createClient } from '@/lib/supabase/server'
import type { GeneratedResume, ScrapedJob } from '@/lib/supabase/types'

// ── TYPES ────────────────────────────────────────────────────────────────────
interface PackageFilesRequest {
  resumes: GeneratedResume[]
  coverLetters: string[]
  jobs: ScrapedJob[]
  jobRoles: string[]
  generationId: string
  userName?: string
}

// ── UTILS ────────────────────────────────────────────────────────────────────
function sanitizeFilename(name: string): string {
  return name.replace(/[^a-z0-9_\-\s]/gi, '_').replace(/\s+/g, ' ').trim()
}

// ── STEP 1: Generate Word Resumes ────────────────────────────────────────────
async function createResumeDocx(resume: GeneratedResume): Promise<Buffer> {
  const brandNavy = '1B4F72'

  const children: any[] = []

  // Name (H1)
  children.push(
    new Paragraph({
      text: resume.name || 'Professional Resume',
      heading: HeadingLevel.HEADING_1,
      alignment: AlignmentType.CENTER,
      style: 'Title',
    })
  )

  // Contact Info
  const contactParts = []
  if (resume.contact?.email) contactParts.push(resume.contact.email)
  if (resume.contact?.phone) contactParts.push(resume.contact.phone)
  if (resume.contact?.city) contactParts.push(resume.contact.city)
  if (resume.contact?.linkedin) contactParts.push(resume.contact.linkedin)

  children.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [
        new TextRun({ text: contactParts.join(' | '), color: '555555', size: 20 }),
      ],
      spacing: { after: 200 },
    })
  )

  // Divider
  children.push(
    new Paragraph({
      border: {
        bottom: { color: brandNavy, space: 1, style: 'single', size: 12 },
      },
      spacing: { after: 200 },
    })
  )

  // Summary
  if (resume.summary) {
    children.push(
      new Paragraph({
        text: 'Professional Summary',
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 200, after: 100 },
      })
    )
    children.push(
      new Paragraph({
        text: resume.summary,
        spacing: { after: 200 },
      })
    )
  }

  // Experience
  if (resume.experience && resume.experience.length > 0) {
    children.push(
      new Paragraph({
        text: 'Work Experience',
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 200, after: 100 },
      })
    )

    for (const exp of resume.experience) {
      // Title
      children.push(
        new Paragraph({
          children: [
            new TextRun({ text: exp.title, bold: true, size: 24 }),
          ],
        })
      )
      // Company + Dates
      children.push(
        new Paragraph({
          children: [
            new TextRun({ text: `${exp.company} — ${exp.dates}`, italics: true, color: '666666' }),
          ],
          spacing: { after: 100 },
        })
      )
      // Bullets
      if (exp.bullets && exp.bullets.length > 0) {
        for (const bullet of exp.bullets) {
          children.push(
            new Paragraph({
              text: bullet,
              bullet: { level: 0 },
              spacing: { after: 50 },
            })
          )
        }
      }
      children.push(new Paragraph({ spacing: { after: 200 } }))
    }
  }

  // Education
  if (resume.education && resume.education.length > 0) {
    children.push(
      new Paragraph({
        text: 'Education',
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 200, after: 100 },
      })
    )

    for (const edu of resume.education) {
      children.push(
        new Paragraph({
          children: [
            new TextRun({ text: edu.degree, bold: true }),
          ],
        })
      )
      children.push(
        new Paragraph({
          text: `${edu.institution} — ${edu.year}`,
          spacing: { after: 150 },
        })
      )
    }
  }

  // Skills
  if (resume.skills && resume.skills.length > 0) {
    children.push(
      new Paragraph({
        text: 'Skills',
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 200, after: 100 },
      })
    )
    children.push(
      new Paragraph({
        text: resume.skills.join(', '),
        spacing: { after: 200 },
      })
    )
  }

  // Certifications
  if (resume.certifications && resume.certifications.length > 0) {
    children.push(
      new Paragraph({
        text: 'Certifications',
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 200, after: 100 },
      })
    )
    for (const cert of resume.certifications) {
      children.push(
        new Paragraph({
          text: cert,
          bullet: { level: 0 },
        })
      )
    }
  }

  const doc = new Document({
    styles: {
      paragraphStyles: [
        {
          id: 'Title',
          name: 'Title',
          basedOn: 'Normal',
          run: { color: brandNavy, size: 56, font: 'Arial', bold: true },
        },
        {
          id: 'Heading2',
          name: 'Heading 2',
          basedOn: 'Normal',
          run: { color: brandNavy, size: 28, font: 'Arial', bold: true },
          paragraph: { spacing: { before: 240, after: 120 } },
        },
        {
          id: 'Normal',
          name: 'Normal',
          run: { font: 'Arial', size: 22 },
        },
      ],
    },
    sections: [
      {
        properties: {},
        children,
      },
    ],
  })

  const buffer = await Packer.toBuffer(doc)
  return buffer as Buffer
}

// ── STEP 2: Generate Cover Letter Docx ───────────────────────────────────────
async function createCoverLetterDocx(
  text: string,
  role: string,
  name: string
): Promise<Buffer> {
  const children: any[] = []

  const dateStr = new Date().toLocaleDateString('en-ZA', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })

  children.push(
    new Paragraph({ text: name, style: 'Title', spacing: { after: 200 } })
  )
  children.push(new Paragraph({ text: dateStr, spacing: { after: 400 } }))
  children.push(
    new Paragraph({
      children: [new TextRun({ text: `Re: Application for ${role} Position`, bold: true })],
      spacing: { after: 400 },
    })
  )

  const paragraphs = text.split('\n').filter(p => p.trim() !== '')
  for (const pText of paragraphs) {
    children.push(new Paragraph({ text: pText, spacing: { after: 200 } }))
  }

  const doc = new Document({
    styles: {
      paragraphStyles: [
        {
          id: 'Title',
          name: 'Title',
          basedOn: 'Normal',
          run: { color: '1B4F72', size: 36, font: 'Arial', bold: true },
        },
        {
          id: 'Normal',
          name: 'Normal',
          run: { font: 'Arial', size: 22 },
        },
      ],
    },
    sections: [{ properties: {}, children }],
  })

  const buffer = await Packer.toBuffer(doc)
  return buffer as Buffer
}

// ── STEP 3: Generate Excel ───────────────────────────────────────────────────
async function createJobsExcel(jobs: ScrapedJob[]): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook()
  const sheet = workbook.addWorksheet('Open Vacancies', {
    views: [{ state: 'frozen', ySplit: 1 }],
  })

  // Columns
  sheet.columns = [
    { header: 'Job Role (Searched)', key: 'role_tag', width: 25 },
    { header: 'Job Title', key: 'job_title', width: 35 },
    { header: 'Company', key: 'company_name', width: 25 },
    { header: 'Location', key: 'location', width: 20 },
    { header: 'Job Type', key: 'job_type', width: 15 },
    { header: 'Salary', key: 'salary', width: 20 },
    { header: 'Posted Date', key: 'posted_date', width: 15 },
    { header: 'Description', key: 'description_snippet', width: 50 },
    { header: 'Apply Link', key: 'apply_link', width: 30 },
    { header: 'Source', key: 'source', width: 15 },
  ]

  // Add rows
  for (const job of jobs) {
    const row = sheet.addRow(job)

    // Add hyperlink
    if (job.apply_link) {
      const cell = row.getCell('apply_link')
      cell.value = { text: 'Apply Here', hyperlink: job.apply_link }
      cell.font = { color: { argb: 'FF0000FF' }, underline: true }
    }
  }

  // Style header row
  const headerRow = sheet.getRow(1)
  headerRow.eachCell((cell) => {
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF1B4F72' }, // Navy blue
    }
    cell.font = { color: { argb: 'FFFFFFFF' }, bold: true }
  })
  headerRow.height = 25

  // Auto-filter
  sheet.autoFilter = 'A1:J1'

  // Alternating row colors
  sheet.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return
    if (rowNumber % 2 === 0) {
      row.eachCell({ includeEmpty: true }, (cell) => {
        if (!cell.fill) {
          cell.fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFF8FAFC' },
          }
        }
      })
    }
  })

  const buffer = await workbook.xlsx.writeBuffer()
  return buffer as any
}

// ── Route handler ────────────────────────────────────────────────────────────
export async function POST(req: NextRequest) {
  try {
    const body: PackageFilesRequest = await req.json()
    const { resumes, coverLetters, jobs, jobRoles, generationId, userName } = body

    if (!generationId) {
      return NextResponse.json({ error: 'generationId is required' }, { status: 400 })
    }

    const applicantName = userName || resumes?.[0]?.name || 'Applicant'
    const cleanName = sanitizeFilename(applicantName)
    const baseDirName = `${cleanName}_Job_Applications`

    const zip = new JSZip()
    const rootFolder = zip.folder(baseDirName)
    if (!rootFolder) {
      throw new Error('Could not create ROOT folder in ZIP')
    }

    const resumesFolder = rootFolder.folder('Resumes')
    const clFolder = rootFolder.folder('CoverLetters')

    if (!resumesFolder || !clFolder) {
      throw new Error('Could not create subfolders in ZIP')
    }

    // 1. Resumes
    if (Array.isArray(resumes)) {
      for (let idx = 0; idx < jobRoles.length; idx++) {
        const role = jobRoles[idx]
        const resumeJSON = resumes[idx]
        if (resumeJSON && !resumeJSON.error) {
          const docxBuf = await createResumeDocx(resumeJSON)
          const fileName = `Resume_${sanitizeFilename(role)}_${cleanName}.docx`
          resumesFolder.file(fileName, docxBuf as any)
        }
      }
    }

    // 2. Cover letters
    if (Array.isArray(coverLetters)) {
      for (let idx = 0; idx < jobRoles.length; idx++) {
        const role = jobRoles[idx]
        const clText = coverLetters[idx]
        if (clText && !clText.startsWith('Failed to generate')) {
          const docxBuf = await createCoverLetterDocx(clText, role, applicantName)
          const fileName = `CoverLetter_${sanitizeFilename(role)}_${cleanName}.docx`
          clFolder.file(fileName, docxBuf as any)
        }
      }
    }

    // 3. Excel Spreadsheet
    if (Array.isArray(jobs) && jobs.length > 0) {
      const excelBuf = await createJobsExcel(jobs)
      const dateStr = new Date().toISOString().split('T')[0]
      rootFolder.file(`JobVacancies_${dateStr}.xlsx`, excelBuf as any)
    }

    // 4. README
    const readmeText = `Welcome to your Phakama Job Search Package!

Inside this folder you will find:
1. Resumes/ - Tailored ATS-optimised resumes for your targeted job roles.
2. CoverLetters/ - Personalised cover letters ready to copy or upload.
3. JobVacancies.xlsx - Hand-picked jobs curated for your selected roles.

Instructions:
- Review your resumes before submitting to ensure contact numbers are correct.
- If applying via an ATS system (e.g. Workday), upload the specific .docx for that role.
- Use the clickable 'Apply Here' links in the Excel spreadsheet to save time.

Good luck!
The Phakama Team 🇿🇦`
    rootFolder.file('README.txt', readmeText)

    // 5. Generate ZIP (base64)
    const zipBuffer = await zip.generateAsync({ type: 'nodebuffer' })
    const base64Zip = zipBuffer.toString('base64')
    const dataUri = `data:application/zip;base64,${base64Zip}`

    // Update Supabase Generation record
    const supabase = createClient()
    const { error: updateError } = await supabase
      .from('generations')
      .update({
        status: 'complete',
        zip_url: dataUri // In a real prod environment we'd push to R2 and store the URL here
      })
      .eq('id', generationId)

    if (updateError) {
      console.error('PackageFiles update generation DB error:', updateError.message)
    }

    return NextResponse.json({ url: dataUri }, { status: 200 })

  } catch (err: unknown) {
    console.error('[/api/package-files] Error:', err)
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unknown error during packaging' },
      { status: 500 }
    )
  }
}
