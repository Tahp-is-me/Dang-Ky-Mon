import { api } from '../api/adminClient'
import type { AcademicResultRow, SectionStudent, StudentReport } from '../types'

export interface SaveScorePayload {
  studentId: number
  sectionId: number
  totalScore: number
}

export const resultsService = {
  // Danh sách sinh viên đã đăng ký trong lớp (kèm điểm nếu có).
  sectionStudents(sectionId: number): Promise<SectionStudent[]> {
    return api.get<SectionStudent[]>(`/admin/sections/${sectionId}/students`).then((r) => r.data)
  },
  // Backend tự suy status (passed/failed) từ điểm.
  saveScore(payload: SaveScorePayload): Promise<{ id: number; status: string; totalScore: number }> {
    return api.post('/admin/academic-results', payload).then((r) => r.data)
  },
  studentReport(studentId: number): Promise<StudentReport> {
    return api.get<StudentReport>(`/admin/students/${studentId}/report`).then((r) => r.data)
  },
  rowsToCsv(rows: AcademicResultRow[]): string {
    const header = ['Mã môn', 'Tên môn', 'Tín chỉ', 'Điểm', 'Trạng thái']
    const lines = rows.map((r) => [r.courseCode, r.courseName, r.credits, r.totalScore ?? '', r.status].join(','))
    return [header.join(','), ...lines].join('\n')
  },
}
