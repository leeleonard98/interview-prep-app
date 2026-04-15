import AppShell from '@/components/layout/AppShell'
import PageHeader from '@/components/layout/PageHeader'

export default function ResumePage() {
  return (
    <AppShell>
      <PageHeader title="Resume" description="Manage and tune your resumes" />
      <div className="p-6">
        <p className="text-muted-foreground">Resume hub coming soon</p>
      </div>
    </AppShell>
  )
}
