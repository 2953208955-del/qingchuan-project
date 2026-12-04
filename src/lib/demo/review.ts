import { eq } from 'drizzle-orm'
import { parseDetections } from '@/lib/domain/run-detail'
import type { Db } from '@/lib/db/client'
import * as repo from '@/lib/db/repo'
import { detections, images, reports, runs } from '@/lib/db/schema'
import { buildEvidenceIndex, verifyReport } from '@/lib/domain/evidence'
import { pendingLowConfidenceCount } from '@/lib/domain/review'
import { computeSeverity } from '@/lib/domain/severity'
import { buildDemoReport, DEMO_IMAGE_COUNT } from './demo-report'
import { DEMO_REVIEW_PREFIX, DEMO_RUN_ID } from './ids'

function attachReviewClause(db: Db, report: ReturnType<typeof buildDemoReport>['report']) {
  const citation = { standardNo: '清川SOP', clauseNo: '第4条' }
  const row = repo.listClausesByCitations(db, [citation])[0]
  if (!row) return []

  report.citations = [citation]
  report.claims.push({
    id: 'review-policy', section: 'limitations',
    text: '低置信识别项按清川巡检 SOP 进行人工复核。',
    evidenceIds: [`clause:${row.id}`],
  })
  return [{ ...row, score: 0 }]
}

export function startDemoReview(db: Db): string | null {
  const sampleImages = repo.listImages(db, DEMO_RUN_ID)
  const { detections: sampleDetections, report } = buildDemoReport()
  const imageIds = new Set(sampleImages.map(image => image.id))
  if (sampleImages.length !== DEMO_IMAGE_COUNT || sampleDetections.some(item => !imageIds.has(item.imageId))) {
    return null
  }

  const id = `${DEMO_REVIEW_PREFIX}${crypto.randomUUID()}`
  const now = Date.now()
  for (const claim of report.claims) {
    claim.evidenceIds = claim.evidenceIds.map(evidence =>
      evidence.startsWith('detection:') ? `detection:${id}-${evidence.slice('detection:'.length)}` : evidence,
    )
  }

  attachReviewClause(db, report)

  db.transaction(tx => {
    tx.insert(runs).values({
      id, location: report.location, instruction: '评审体验：复核示例河段',
      status: 'awaiting_review', createdAt: now, updatedAt: now,
    }).run()
    tx.insert(images).values(sampleImages.map(image => ({
      ...image, id: `${id}-${image.id}`, runId: id,
    }))).run()
    tx.insert(detections).values(sampleDetections.map(item => ({
      id: `${id}-${item.id}`, runId: id, imageId: `${id}-${item.imageId}`,
      category: item.category, material: item.material, confidence: item.confidence,
      bboxJson: JSON.stringify(item.bbox), description: item.description,
      source: item.source, reviewStatus: item.reviewStatus, createdAt: now,
    }))).run()
    tx.insert(reports).values({
      id: crypto.randomUUID(), runId: id, version: 1, contentJson: JSON.stringify(report),
      status: 'needs_review', createdAt: now,
    }).run()
  })

  return id
}

export function regenerateDemoReview(db: Db, id: string) {
  return db.transaction(tx => {
    const previous = repo.getLatestReport(db, id)
    if (!previous) return null
    if (previous.status === 'draft') return previous

    const { report } = buildDemoReport()
    const parsed = parseDetections(repo.listDetections(db, id))
    if (pendingLowConfidenceCount(parsed)) return null
    const active = parsed.filter(item => item.reviewStatus !== 'rejected' && item.category !== 'natural')
    const severity = computeSeverity(parsed, DEMO_IMAGE_COUNT)
    report.metrics = {
      imageCount: DEMO_IMAGE_COUNT, detectionCount: active.length,
      weightedTotal: severity.weightedTotal, intensity: severity.intensity,
      severity: severity.overall, formulaVersion: severity.formulaVersion,
    }
    report.claims = [{
      id: 'reviewed-summary', section: 'summary',
      text: `复核完成。共检查 ${DEMO_IMAGE_COUNT} 张图片，保留 ${active.length} 个垃圾目标。`,
      evidenceIds: ['metric:overall', ...active.map(item => `detection:${item.id}`)],
    }]
    report.limitations = ['未做面积标定', '人工构造的体验任务，复核版按确定性规则生成，未调用云端模型。']
    const clauses = attachReviewClause(db, report)
    const index = buildEvidenceIndex({ detections: parsed, metrics: report.metrics, clauses })
    if (!verifyReport(report, index).passed) return null

    const now = Date.now()
    tx.insert(reports).values({
      id: crypto.randomUUID(), runId: id, version: previous.version + 1,
      contentJson: JSON.stringify(report), status: 'draft', createdAt: now,
    }).run()
    tx.update(runs).set({ status: 'completed', updatedAt: now }).where(eq(runs.id, id)).run()
    return repo.getLatestReport(db, id)
  })
}
