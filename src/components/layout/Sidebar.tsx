import Link from 'next/link';
import { Home, MessageSquare, Webhook, Workflow, LayoutTemplate, Settings, LogOut } from 'lucide-react';
import { createClient } from '@/utils/supabase/server';

export async function Sidebar() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  
  let workspaceName = 'Workspace';
  let userInitials = 'U';
  let userEmail = user?.email || 'Usuário';

  if (user) {
    userInitials = userEmail.substring(0, 2).toUpperCase();
    const { data: workspace } = await supabase
      .from('workspaces')
      .select('name')
      .eq('user_id', user.id)
      .single();
    
    if (workspace) {
      workspaceName = workspace.name;
    }
  }
  const menuItems = [
    { name: 'Dashboard', icon: Home, href: '/' },
    { name: 'Caixa de Entrada', icon: MessageSquare, href: '/inbox' },
    { name: 'Automações', icon: Workflow, href: '/flows' },
    { name: 'Templates', icon: LayoutTemplate, href: '/templates' },
    { name: 'Integrações', icon: Webhook, href: '/integrations' },
    { name: 'Configurações', icon: Settings, href: '/settings' },
  ];

  return (
    <aside className="w-64 h-screen bg-white border-r border-gray-200 flex flex-col fixed left-0 top-0">
      <div className="h-16 flex items-center px-6 border-b border-gray-200">
        <span className="text-xl font-bold text-blue-600 tracking-tight">NexaChat</span>
      </div>
      
      <div className="p-4 flex-1 overflow-y-auto">
        <ul className="space-y-1">
          {menuItems.map((item) => {
            const Icon = item.icon;
            return (
              <li key={item.name}>
                <Link
                  href={item.href}
                  className="flex items-center px-3 py-2.5 rounded-lg text-gray-700 hover:bg-blue-50 hover:text-blue-600 transition-colors group font-medium text-sm"
                >
                  <Icon className="w-5 h-5 mr-3 text-gray-400 group-hover:text-blue-600 transition-colors" />
                  {item.name}
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
      
      <div className="p-4 border-t border-gray-200">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3 truncate">
            <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold text-sm shrink-0">
              {userInitials}
            </div>
            <div className="text-sm truncate">
              <p className="font-medium text-gray-700 truncate" title={userEmail}>{userEmail}</p>
              <p className="text-gray-500 text-xs truncate" title={workspaceName}>{workspaceName}</p>
            </div>
          </div>
          <form action="/auth/logout" method="post">
            <button className="text-gray-400 hover:text-red-500 transition-colors shrink-0" title="Sair">
              <LogOut className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </aside>
  );
}
