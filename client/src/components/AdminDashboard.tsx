import { useState, useEffect } from 'react';
import { ShieldAlert, CheckCircle, Car, Users } from 'lucide-react';
import api from '../api/axios';
import type { Vehicle, ParkingLog } from '../types';

export default function AdminDashboard() {
  const [stats, setStats] = useState({
    currentlyParked: 0,
    totalEntriesToday: 0,
    totalVehicles: 0,
    flaggedVehicles: 0,
  });
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [logs, setLogs] = useState<ParkingLog[]>([]);
  const [search, setSearch] = useState('');

  const fetchAdminData = async (query = '') => {
    try {
      const [statsRes, vehRes, logsRes] = await Promise.all([
        api.get('/gate/stats'),
        api.get('/vehicles', { params: query ? { search: query } : {} }),
        api.get('/gate/logs'),
      ]);
      setStats(statsRes.data.stats);
      setVehicles(vehRes.data.vehicles);
      setLogs(logsRes.data.logs);
    } catch (err) {
      console.error('Admin fetch error', err);
    }
  };

  useEffect(() => {
    fetchAdminData();
  }, []);

  const handleToggleFlag = async (vehicle: Vehicle) => {
    const nextFlag = !vehicle.isFlagged;
    const reason = nextFlag ? prompt('Flag reason:') || 'Flagged by admin' : null;

    try {
      await api.patch(`/vehicles/${vehicle.id}/flag`, {
        isFlagged: nextFlag,
        flagReason: reason,
      });
      await fetchAdminData(search);
    } catch (err: any) {
      alert(err.response?.data?.message || 'Unable to update flag.');
    }
  };

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-xl border border-slate-200">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase">
            <span>Currently Parked</span>
            <Car className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-3xl font-bold text-slate-900 mt-2">{stats.currentlyParked}</p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase">
            <span>Entries Today</span>
            <Users className="w-4 h-4 text-blue-600" />
          </div>
          <p className="text-3xl font-bold text-slate-900 mt-2">{stats.totalEntriesToday}</p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase">
            <span>Registered Vehicles</span>
            <CheckCircle className="w-4 h-4 text-slate-600" />
          </div>
          <p className="text-3xl font-bold text-slate-900 mt-2">{stats.totalVehicles}</p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase">
            <span>Flagged Vehicles</span>
            <ShieldAlert className="w-4 h-4 text-red-600" />
          </div>
          <p className="text-3xl font-bold text-red-600 mt-2">{stats.flaggedVehicles}</p>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h3 className="text-lg font-bold text-slate-900">Campus Vehicle Registry</h3>
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              fetchAdminData(e.target.value);
            }}
            placeholder="Search plate, MV file, student..."
            className="px-3.5 py-2 rounded-lg border border-slate-300 text-sm w-full sm:w-72"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-slate-600">
                <th className="py-2.5 font-semibold">Plate / MV</th>
                <th className="py-2.5 font-semibold">Owner</th>
                <th className="py-2.5 font-semibold">Vehicle & Helmet</th>
                <th className="py-2.5 font-semibold">Security Status</th>
                <th className="py-2.5 font-semibold">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {vehicles.map((v) => (
                <tr key={v.id}>
                  <td className="py-2.5 font-bold text-slate-900">{v.plateNumber || v.mvFileNumber}</td>
                  <td className="py-2.5 text-slate-700">
                    {v.owner?.fullName} ({v.owner?.studentNumber || 'N/A'})
                  </td>
                  <td className="py-2.5 text-slate-600">
                    {v.model} ({v.color})
                    {v.type === 'MOTORCYCLE' && v.helmetBrand ? ` • Helmet: ${v.helmetBrand}` : ''}
                  </td>
                  <td className="py-2.5">
                    {v.isFlagged ? (
                      <span className="px-2 py-0.5 text-xs font-bold rounded-full bg-red-100 text-red-800">
                        FLAGGED: {v.flagReason}
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 text-xs font-bold rounded-full bg-emerald-100 text-emerald-800">
                        CLEAR
                      </span>
                    )}
                  </td>
                  <td className="py-2.5">
                    <button
                      onClick={() => handleToggleFlag(v)}
                      className={`px-3 py-1 rounded-md text-xs font-bold cursor-pointer ${
                        v.isFlagged
                          ? 'bg-slate-200 hover:bg-slate-300 text-slate-800'
                          : 'bg-red-600 hover:bg-red-700 text-white'
                      }`}
                    >
                      {v.isFlagged ? 'Clear Flag' : 'Flag'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-6">
        <h3 className="text-lg font-bold text-slate-900 mb-4">Audit Log</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-slate-600">
                <th className="py-2.5 font-semibold">Plate / MV</th>
                <th className="py-2.5 font-semibold">Student</th>
                <th className="py-2.5 font-semibold">Guard</th>
                <th className="py-2.5 font-semibold">Time In</th>
                <th className="py-2.5 font-semibold">Time Out</th>
                <th className="py-2.5 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {logs.map((log) => (
                <tr key={log.id}>
                  <td className="py-2.5 font-bold text-slate-900">
                    {log.vehicle.plateNumber || log.vehicle.mvFileNumber}
                  </td>
                  <td className="py-2.5 text-slate-700">{log.student.fullName}</td>
                  <td className="py-2.5 text-slate-600">{log.guard.fullName}</td>
                  <td className="py-2.5 text-slate-600">{new Date(log.timeIn).toLocaleString()}</td>
                  <td className="py-2.5 text-slate-600">
                    {log.timeOut ? new Date(log.timeOut).toLocaleString() : '—'}
                  </td>
                  <td className="py-2.5">
                    <span
                      className={`px-2 py-0.5 text-xs font-bold rounded-full ${
                        log.status === 'PARKED'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {log.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}