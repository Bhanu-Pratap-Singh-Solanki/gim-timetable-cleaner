import { NextApiRequest, NextApiResponse } from 'next'
import ExcelJS from 'exceljs'
import { IncomingForm, Fields, Files } from 'formidable'
import fs from 'fs'

export const config = {
  api: { bodyParser: false },
}

function matchesSubject(entry: string, subjects: string[]): boolean {
  const e = entry.trim()
  for (const subj of subjects) {
    const s = subj.trim().toUpperCase()
    if (e.toUpperCase().startsWith(s)) {
      const rest = e.slice(s.length)
      if (rest === '' || /[\s\d]/.test(rest[0])) return true
    }
  }
  return false
}

function filterCellValue(text: string, subjects: string[]): string | null {
  const lines = text.split('\n')
  const kept = lines
    .map(l => l.trim())
    .filter(l => l.length > 0 && matchesSubject(l, subjects))
  return kept.length > 0 ? kept.join('\n') : null
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).end()

  const form = new IncomingForm({ keepExtensions: true })

  form.parse(req, async (err: Error | null, fields: Fields, files: Files) => {
    if (err) return res.status(500).json({ error: 'Upload failed' })

    const fileArr = files.file
    const subjectsRaw = fields.subjects

    if (!fileArr || !subjectsRaw) {
      return res.status(400).json({ error: 'Missing file or subjects' })
    }

    const file = Array.isArray(fileArr) ? fileArr[0] : fileArr
    const subjectsStr = Array.isArray(subjectsRaw) ? subjectsRaw[0] : subjectsRaw
    const subjects = subjectsStr
      .split('\n')
      .map((s: string) => s.trim())
      .filter((s: string) => s.length > 0)

    try {
      const workbook = new ExcelJS.Workbook()
      await workbook.xlsx.readFile(file.filepath)

      workbook.eachSheet((worksheet) => {
        worksheet.eachRow((row, rowNumber) => {
          if (rowNumber < 3 || rowNumber > 9) return
          row.eachCell({ includeEmpty: false }, (cell, colNumber) => {
            if (colNumber < 4 || colNumber > 13) return
            if (typeof cell.value === 'string' && cell.value.trim()) {
              const filtered = filterCellValue(cell.value, subjects)
              cell.value = filtered ?? null
            }
          })
        })
      })

      const buffer = await workbook.xlsx.writeBuffer()
      fs.unlinkSync(file.filepath)

      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
      res.setHeader('Content-Disposition', 'attachment; filename="timetable_clean.xlsx"')
      res.send(Buffer.from(buffer))
    } catch (e) {
      console.error(e)
      res.status(500).json({ error: 'Processing failed' })
    }
  })
}
