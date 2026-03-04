import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../context/AuthContext';
import { personsService } from '../../services/personsService';
import { employeesService } from '../../services/employeesService';
import { formatDate } from '../../utils/dateUtils';
import {
  IconUser, IconHeart, IconWarning, IconCalendar, IconRefresh,
} from '../../shared/components/Icons';

interface Stats {
  totalCD:       number;
  totalHogar:    number;
  totalEmpleados: number;
  cudVencidos:   number;
  cudPorVencer:  number;
}

interface CUDAlert {
  id:             number;
  name:           string;
  service_type:   string;
  cud_expiration: string;
  status:         'expired' | 'expiring';
}

interface RecentPerson {
  id:             number;
  name:           string;
  service_type:   string;
  admission_date: string;
}

function cudStatus(exp: string): 'expired' | 'expiring' | 'ok' {
  const today = new Date();
  const d     = new Date(exp);
  const in30  = new Date();
  in30.setDate(today.getDate() + 30);
  if (d < today)  return 'expired';
  if (d <= in30)  return 'expiring';
  return 'ok';
}

export default function DashboardPage() {
  const { user } = useAuth();
  const [stats,   setStats]   = useState<Stats>({ totalCD: 0, totalHogar: 0, totalEmpleados: 0, cudVencidos: 0, cudPorVencer: 0 });
  const [alerts,  setAlerts]  = useState<CUDAlert[]>([]);
  const [recent,  setRecent]  = useState<RecentPerson[]>([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [personsRes, employeesRes] = await Promise.all([
        personsService.list({ status: 'active', limit: 200 }),
        employeesService.list({ status: 'active', limit: 200 }),
      ]);

      const persons   = personsRes.data   || [];
      const employees = employeesRes.data || [];

      const cd    = persons.filter((p: any) => p.service_type === 'centro_de_dia');
      const hogar = persons.filter((p: any) => p.service_type === 'hogar_con_centro_de_dia');

      const cudAlerts: CUDAlert[] = [];
      persons.forEach((p: any) => {
        if (!p.cud_expiration) return;
        const st = cudStatus(p.cud_expiration);
        if (st === 'ok') return;
        cudAlerts.push({
          id:             p.id,
          name:           `${p.last_name}, ${p.first_name}`,
          service_type:   p.service_type,
          cud_expiration: p.cud_expiration,
          status:         st,
        });
      });

      cudAlerts.sort((a, b) =>
        new Date(a.cud_expiration).getTime() - new Date(b.cud_expiration).getTime()
      );

      const recentPersons: RecentPerson[] = [...persons]
        .sort((a: any, b: any) =>
          new Date(b.admission_date).getTime() - new Date(a.admission_date).getTime()
        )
        .slice(0, 5)
        .map((p: any) => ({
          id:             p.id,
          name:           `${p.last_name}, ${p.first_name}`,
          service_type:   p.service_type,
          admission_date: p.admission_date,
        }));

      setStats({
        totalCD:        cd.length,
        totalHogar:     hogar.length,
        totalEmpleados: employees.length,
        cudVencidos:    cudAlerts.filter(a => a.status === 'expired').length,
        cudPorVencer:   cudAlerts.filter(a => a.status === 'expiring').length,
      });
      setAlerts(cudAlerts.slice(0, 8));
      setRecent(recentPersons);

    } catch {
      setError('No se pudo conectar al servidor. Verificá que el backend esté corriendo.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const statCards = [
    {
      label: 'Centro de Día',
      value: stats.totalCD,
      icon:  <IconUser className="w-5 h-5" />,
      color: 'text-sky-600',
      bg:    'bg-sky-50',
    },
    {
      label: 'Hogar',
      value: stats.totalHogar,
      icon:  <IconUser className="w-5 h-5" />,
      color: 'text-violet-600',
      bg:    'bg-violet-50',
    },
    {
      label: 'Empleados activos',
      value: stats.totalEmpleados,
      icon:  <IconUser className="w-5 h-5" />,
      color: 'text-slate-600',
      bg:    'bg-slate-50',
    },
    {
      label: 'CUD vencidos',
      value: stats.cudVencidos,
      icon:  <IconWarning className="w-5 h-5" />,
      color: stats.cudVencidos > 0 ? 'text-red-600'   : 'text-gray-400',
      bg:    stats.cudVencidos > 0 ? 'bg-red-50'      : 'bg-gray-50',
    },
    {
      label: 'CUD por vencer',
      value: stats.cudPorVencer,
      icon:  <IconWarning className="w-5 h-5" />,
      color: stats.cudPorVencer > 0 ? 'text-amber-600' : 'text-gray-400',
      bg:    stats.cudPorVencer > 0 ? 'bg-amber-50'    : 'bg-gray-50',
    },
  ];

  return (
    <div className="p-5 sm:p-7 max-w-7xl mx-auto">

      {/* Encabezado */}
      <div className="flex items-center justify-between mb-6 pb-5 border-b border-gray-200">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Inicio</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Bienvenido, {user?.name}
          </p>
        </div>
        <button
          onClick={loadData}
          className="p-2 rounded border border-gray-200 text-gray-500 hover:bg-gray-50 transition-colors"
          title="Actualizar"
        >
          <IconRefresh className="w-4 h-4" />
        </button>
      </div>

      {error && (
        <div className="mb-6 bg-red-50 border border-red-200 text-red-700 rounded px-4 py-3 text-sm">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-20 text-gray-400">
          <div className="text-center">
            <div className="w-8 h-8 border-2 border-slate-300 border-t-slate-600 rounded-full animate-spin mx-auto mb-3" />
            <p className="text-sm">Cargando...</p>
          </div>
        </div>
      ) : (
        <>
          {/* Stats */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 mb-6">
            {statCards.map((s, i) => (
              <div key={i} className="bg-white border border-gray-200 rounded p-4">
                <div className={`inline-flex p-2 rounded ${s.bg} ${s.color} mb-3`}>
                  {s.icon}
                </div>
                <p className="text-2xl font-bold text-gray-900">{s.value}</p>
                <p className="text-xs text-gray-500 mt-0.5">{s.label}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">

            {/* Alertas CUD */}
            <div className="bg-white border border-gray-200 rounded">
              <div className="flex items-center gap-2 px-4 py-3 border-b border-gray-100">
                <IconWarning className="w-4 h-4 text-amber-500" />
                <h2 className="text-sm font-semibold text-gray-700">Alertas de CUD</h2>
                {alerts.length > 0 && (
                  <span className="ml-auto text-xs font-medium px-1.5 py-0.5 rounded-full bg-red-100 text-red-600">
                    {alerts.length}
                  </span>
                )}
              </div>
              {alerts.length === 0 ? (
                <div className="py-10 text-center text-gray-400">
                  <IconHeart className="w-8 h-8 mx-auto mb-2 opacity-30" />
                  <p className="text-sm">Sin alertas de CUD</p>
                </div>
              ) : (
                <ul className="divide-y divide-gray-50">
                  {alerts.map(a => (
                    <li key={a.id} className="flex items-center gap-3 px-4 py-3">
                      <span className={`w-2 h-2 rounded-full flex-shrink-0 ${
                        a.status === 'expired' ? 'bg-red-500' : 'bg-amber-400'
                      }`} />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-800 truncate">{a.name}</p>
                        <p className="text-xs text-gray-400">
                          {a.service_type === 'centro_de_dia' ? 'Centro de Día' : 'Hogar'}
                        </p>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <p className={`text-xs font-semibold ${
                          a.status === 'expired' ? 'text-red-600' : 'text-amber-600'
                        }`}>
                          {a.status === 'expired' ? 'Vencido' : 'Por vencer'}
                        </p>
                        <p className="text-xs text-gray-400">{formatDate(a.cud_expiration)}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Últimos ingresos */}
            <div className="bg-white border border-gray-200 rounded">
              <div className="flex items-center gap-2 px-4 py-3 border-b border-gray-100">
                <IconCalendar className="w-4 h-4 text-slate-500" />
                <h2 className="text-sm font-semibold text-gray-700">Últimos ingresos</h2>
              </div>
              {recent.length === 0 ? (
                <div className="py-10 text-center text-gray-400">
                  <IconUser className="w-8 h-8 mx-auto mb-2 opacity-30" />
                  <p className="text-sm">Sin ingresos recientes</p>
                </div>
              ) : (
                <ul className="divide-y divide-gray-50">
                  {recent.map(p => (
                    <li key={p.id} className="flex items-center gap-3 px-4 py-3">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 ${
                        p.service_type === 'centro_de_dia'
                          ? 'bg-sky-100 text-sky-700'
                          : 'bg-violet-100 text-violet-700'
                      }`}>
                        {p.name.charAt(0)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-800 truncate">{p.name}</p>
                        <p className="text-xs text-gray-400">
                          {p.service_type === 'centro_de_dia' ? 'Centro de Día' : 'Hogar'}
                        </p>
                      </div>
                      <p className="text-xs text-gray-400 flex-shrink-0 flex items-center gap-1">
                        <IconCalendar className="w-3 h-3" />
                        {formatDate(p.admission_date)}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}