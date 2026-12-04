import Link from 'next/link'
import { notFound } from 'next/navigation'
import { DEMO_RUN_ID } from '@/lib/demo/ids'
import { HoloPanel } from '@/components/holo/holo-panel'
import { ReportSections } from '@/components/inspection/report-sections'
import { loadReportDocument } from '@/lib/server/report-document'

export const dynamic = 'force-dynamic'

// `id` is the run id: the report version is resolved server-side from the latest
// persisted row so a re-generated report always wins.
export default async function ReportPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const document = loadReportDocument(id)
  if (!document) notFound()

  return (
    <div className="report-page mx-auto max-w-4xl space-y-4">
      <nav aria-label="报告导航" className="report-nav print:hidden">
        <Link href="/inspect" className="report-back">
          ← 返回巡检工作台
        </Link>
      </nav>

      {document.report.source === 'manual' && (
        <section aria-label="示例报告体验指引" className="print:hidden">
          <HoloPanel title="示例报告 · 体验指引">
            {id === DEMO_RUN_ID && (
              <form action="/api/demo-review" method="post" className="mb-3">
                <button className="holo-btn holo-btn--primary" type="submit">复制示例开始体验</button>
              </form>
            )}
            <ol className="list-decimal space-y-1 pl-5">
              <li>从报告结论点开证据，查看原图识别框和引用依据。</li>
              {id !== DEMO_RUN_ID && document.exportBlocked && <li>查看人工复核区。待复核项处理完后，可重新生成报告并查看导出状态。</li>}
              {!document.exportBlocked && <li>查看报告的打印与 PDF 导出入口。</li>}
            </ol>
          </HoloPanel>
        </section>
      )}

      {/* Ctrl+P on this page must not bypass review either: the body stays
          visible on screen but is replaced by this notice when printing. */}
      {document.exportBlocked && (
        <section
          aria-label="打印暂不可导出"
          className="report-print-notice hidden print:block"
        >
          <h1>报告暂不可导出</h1>
          <p>
            报告或低置信识别结果尚待人工复核，请复核完成后重新生成报告再打印或导出。
          </p>
        </section>
      )}

      <div className={document.exportBlocked ? 'print:hidden' : undefined}>
        <HoloPanel className="report-panel">
          <ReportSections
            report={document.report}
            stale={document.stale}
            exportBlocked={document.exportBlocked}
            pendingReviewCount={document.pendingReviewCount}
            images={document.images}
            detections={document.detections}
            citedClauses={document.citedClauses}
            runId={id}
            runStatus={document.runStatus}
            mode="page"
          />
        </HoloPanel>
      </div>
    </div>
  )
}
