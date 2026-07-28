import { InboxClient } from '@/components/inbox/InboxClient'
import { createClient } from '@/utils/supabase/server'
import { redirect } from 'next/navigation'

export default async function InboxPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/auth/login')
  }

  // Buscar workspace
  const { data: workspace } = await supabase
    .from('workspaces')
    .select('id')
    .eq('user_id', user.id)
    .single()

  if (!workspace) {
    return <div>Workspace não encontrado</div>
  }

  // Buscar conversas ativas no workspace
  const { data: conversations } = await supabase
    .from('conversations')
    .select(`
      id,
      status,
      last_interaction_at,
      contacts (
        id,
        name,
        ig_scoped_id,
        profile_picture
      )
    `)
    .eq('workspace_id', workspace.id)
    .order('last_interaction_at', { ascending: false })

  return (
    <InboxClient 
      initialConversations={conversations || []} 
      workspaceId={workspace.id} 
    />
  )
}
