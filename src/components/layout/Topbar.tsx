import { Bell, Search } from 'lucide-react';

export function Topbar() {
  return (
    <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-6 sticky top-0 z-10 w-full">
      <div className="flex items-center text-gray-500 bg-gray-100 rounded-lg px-3 py-2 w-96">
        <Search className="w-5 h-5 mr-2" />
        <input 
          type="text" 
          placeholder="Buscar leads, fluxos..." 
          className="bg-transparent border-none outline-none text-sm w-full placeholder-gray-500 text-gray-800"
        />
      </div>
      
      <div className="flex items-center gap-4">
        <button className="relative p-2 text-gray-500 hover:bg-gray-100 rounded-full transition-colors">
          <Bell className="w-5 h-5" />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full"></span>
        </button>
      </div>
    </header>
  );
}
