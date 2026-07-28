import Link from 'next/link'
import { PlusCircle, Play, MoreVertical } from 'lucide-react'
import { createClient } from '@/utils/supabase/server'

export default async function FlowsPage() {
  const supabase = await createClient()
  
  // Buscar a lista de fluxos do workspace atual
  const { data: flows } = await supabase
    .from('flows')
    .select('id, name, status, triggers, updated_at')
    .order('updated_at', { ascending: false })

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Fluxos de Automação</h1>
          <p className="text-gray-500 mt-1">Crie e gerencie as automações do seu Instagram.</p>
        </div>
        
        <Link 
          href="/flows/builder/new" 
          className="bg-blue-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-blue-700 transition-colors flex items-center gap-2"
        >
          <PlusCircle className="w-5 h-5" />
          Novo Fluxo
        </Link>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-200">
              <th className="px-6 py-4 font-medium text-sm text-gray-600">Nome do Fluxo</th>
              <th className="px-6 py-4 font-medium text-sm text-gray-600">Gatilho</th>
              <th className="px-6 py-4 font-medium text-sm text-gray-600">Status</th>
              <th className="px-6 py-4 font-medium text-sm text-gray-600 text-right">Ações</th>
            </tr>
          </thead>
          <tbody>
            {flows && flows.length > 0 ? (
              flows.map(flow => (
                <tr key={flow.id} className="border-b border-gray-100 last:border-0 hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4 font-medium text-gray-800">{flow.name}</td>
                  <td className="px-6 py-4 text-sm text-gray-500">{(flow.triggers as any)?.keyword || 'Sem gatilho configurado'}</td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${flow.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>
                      {flow.status === 'active' && <Play className="w-3 h-3 fill-current" />}
                      {flow.status === 'active' ? 'Ativo' : 'Rascunho'}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <Link 
                      href={`/flows/builder/${flow.id}`}
                      className="text-blue-600 font-medium text-sm hover:underline mr-4"
                    >
                      Editar
                    </Link>
                    <button className="text-gray-400 hover:text-gray-600 transition-colors">
                      <MoreVertical className="w-5 h-5" />
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={4} className="px-6 py-12 text-center text-gray-500">
                  Nenhum fluxo encontrado. Crie seu primeiro fluxo de automação!
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
