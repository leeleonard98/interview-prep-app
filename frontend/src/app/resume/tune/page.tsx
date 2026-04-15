import AppShell from '@/components/layout/AppShell'
import PageHeader from '@/components/layout/PageHeader'

export default function ResumeTunePage() {
  return (
    <AppShell>
      <PageHeader title="Tune Resume" description="Optimize your resume for a specific job" />
      <div className="p-6">
        <p className="text-muted-foreground">Resume tuner coming soon</p>
      </div>
    </AppShell>
  )
}
