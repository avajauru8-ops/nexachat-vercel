import { Users, MessageCircle, Zap, TrendingUp } from 'lucide-react';
import { createClient } from '@/utils/supabase/server';

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  // Buscar workspace
  const { data: workspace } = await supabase
    .from('workspaces')
    .select('id')
    .eq('user_id', user?.id)
    .single();

  let totalLeads = 0;
  let totalMessages = 0;
  let activeFlows = 0;
  let connectedAccounts: any[] = [];

  if (workspace) {
    const [{ count: leadsCount }, { count: messagesCount }, { count: flowsCount }, { data: accounts }] = await Promise.all([
      supabase.from('contacts').select('id', { count: 'exact', head: true }).eq('workspace_id', workspace.id),
      supabase.from('messages').select('id', { count: 'exact', head: true }), // Aqui pegará via RLS de conversation
      supabase.from('flows').select('id', { count: 'exact', head: true }).eq('workspace_id', workspace.id).eq('status', 'active'),
      supabase.from('instagram_accounts').select('ig_user_id, status').eq('workspace_id', workspace.id)
    ]);
    
    totalLeads = leadsCount || 0;
    totalMessages = messagesCount || 0;
    activeFlows = flowsCount || 0;
    connectedAccounts = accounts || [];
  }

  const stats = [
    { title: 'Total Leads', value: totalLeads.toLocaleString('pt-BR'), icon: Users, change: '+0%', positive: true },
    { title: 'Mensagens Recebidas', value: totalMessages.toLocaleString('pt-BR'), icon: MessageCircle, change: '+0%', positive: true },
    { title: 'Automações Ativas', value: activeFlows.toString(), icon: Zap, change: '0%', positive: true },
    { title: 'Taxa de Conversão', value: '4.2%', icon: TrendingUp, change: '-1.2%', positive: false },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-800">Visão Geral</h1>
        <div className="flex gap-2">
          <button className="px-4 py-2 text-sm bg-white border border-gray-200 rounded-lg text-gray-600 hover:bg-gray-50 transition-colors font-medium">
            Últimos 7 dias
          </button>
          <button className="px-4 py-2 text-sm bg-blue-600 rounded-lg text-white hover:bg-blue-700 transition-colors font-medium">
            Criar Automação
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.title} className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm flex flex-col justify-between">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-sm font-medium text-gray-500 mb-1">{stat.title}</p>
                  <h3 className="text-2xl font-bold text-gray-800">{stat.value}</h3>
                </div>
                <div className="w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center text-blue-600">
                  <Icon className="w-5 h-5" />
                </div>
              </div>
              <div className="mt-4 flex items-center">
                <span className={`text-sm font-medium ${stat.positive ? 'text-emerald-600' : 'text-red-600'}`}>
                  {stat.change}
                </span>
                <span className="text-sm text-gray-400 ml-2">vs último período</span>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6 lg:col-span-2">
          <h2 className="text-lg font-bold text-gray-800 mb-4">Atividade Recente</h2>
          <div className="h-64 flex items-center justify-center border-2 border-dashed border-gray-100 rounded-lg">
            <p className="text-gray-400">Gráfico de interações será exibido aqui</p>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
          <h2 className="text-lg font-bold text-gray-800 mb-4">Contas Conectadas</h2>
          <div className="mt-6 space-y-4">
            {connectedAccounts.length > 0 ? (
              connectedAccounts.map((account, idx) => (
                <div key={idx} className="flex items-center justify-between p-3 border border-gray-100 rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-yellow-400 via-pink-500 to-purple-600 text-white flex items-center justify-center font-bold">
                      {account.ig_user_id.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <p className="font-medium text-gray-800 text-sm">Instagram</p>
                      <p className="text-gray-500 text-xs">@{account.ig_user_id}</p>
                    </div>
                  </div>
                  <div className={`w-2 h-2 rounded-full ${account.status === 'active' ? 'bg-green-500' : 'bg-red-500'}`}></div>
                </div>
              ))
            ) : (
              <p className="text-sm text-gray-500">Nenhuma conta conectada ainda.</p>
            )}
          </div>
          <button className="w-full mt-4 py-3 border-2 border-dashed border-gray-200 rounded-lg text-gray-500 text-sm font-medium hover:border-blue-300 hover:text-blue-600 transition-colors">
            + Conectar Nova Conta
          </button>
        </div>
      </div>
    </div>
  );
}
