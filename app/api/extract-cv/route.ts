import mammoth from 'mammoth'
import { NextRequest } from 'next/server'
import { jsonError, jsonErrorFromUnknown, jsonOk } from '@/lib/server/http'

async function extractPdfText(buffer: Buffer) {
  const { PDFParse } = await import('pdf-parse')
  const parser = new PDFParse({ data: buffer })
  const result = await parser.getText()
  await parser.destroy()
  return result.text
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const fileEntry = formData.get('file')
    if (!(fileEntry instanceof File)) {
      return jsonError('No file provided.', 400)
    }

    if (fileEntry.size > 10 * 1024 * 1024) {
      return jsonError('File must be 10MB or smaller.', 400)
    }

    const buffer = Buffer.from(await fileEntry.arrayBuffer())
    let extractedText = ''

    if (fileEntry.type === 'application/pdf' || fileEntry.name.endsWith('.pdf')) {
      extractedText = await extractPdfText(buffer)
    } else if (
      fileEntry.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
      fileEntry.name.endsWith('.docx')
    ) {
      const result = await mammoth.extractRawText({ buffer })
      extractedText = result.value
    } else {
      return jsonError('Unsupported file type. Upload a PDF or DOCX file.', 400)
    }

    const normalizedText = extractedText.replace(/\u0000/g, '').replace(/\r\n/g, '\n').trim()
    if (normalizedText.length < 50) {
      return jsonError('We could not extract enough readable text from that file.', 422)
    }

    return jsonOk({ text: normalizedText })
  } catch (error) {
    return jsonErrorFromUnknown(error, 'Failed to extract text from document.')
  }
}
