import { useState, useEffect, type FormEvent } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Bike, Car, Plus, Trash2, ShieldAlert, Clock } from 'lucide-react';
import api from '../api/axios';
import type { Vehicle, VehicleType, RegistrationStatus, ParkingLog } from '../types';

export default function StudentDashboard() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [logs, setLogs] = useState<ParkingLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);

  const [type, setType] = useState<VehicleType>('MOTORCYCLE');
  const [registrationStatus, setRegistrationStatus] = useState<RegistrationStatus>('REGISTERED');
  const [plateNumber, setPlateNumber] = useState('');
  const [mvFileNumber, setMvFileNumber] = useState('');
  const [model, setModel] = useState('');
  const [color, setColor] = useState('');
  const [helmetBrand, setHelmetBrand] = useState('');
  const [helmetColor, setHelmetColor] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchData = async () => {
    try {
      const [vehRes, logRes] = await Promise.all([
        api.get('/vehicles/my'),
        api.get('/gate/logs'),
      ]);
      setVehicles(vehRes.data.vehicles);
      setLogs(logRes.data.logs);
    } catch (err) {
      console.error('Failed to load student data', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleRegisterVehicle = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      await api.post('/vehicles', {
        type,
        registrationStatus,
        plateNumber: registrationStatus === 'REGISTERED' ? plateNumber : undefined,
        mvFileNumber: registrationStatus === 'FOR_REGISTRATION' ? mvFileNumber : undefined,
        model,
        color,
        helmetBrand: type === 'MOTORCYCLE' ? helmetBrand : undefined,
        helmetColor: type === 'MOTORCYCLE' ? helmetColor : undefined,
      });

      setPlateNumber('');
      setMvFileNumber('');
      setModel('');
      setColor('');
      setHelmetBrand('');
      setHelmetColor('');
      setShowForm(false);
      await fetchData();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to register vehicle.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Remove this vehicle from your registry?')) return;
    try {
      await api.delete(`/vehicles/${id}`);
      await fetchData();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Unable to delete vehicle.');
    }
  };

  if (loading) {
    return <div className="text-slate-600 font-medium">Loading your vehicles and gate passes...</div>;
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">My Vehicles & Gate Passes</h2>
          <p className="text-sm text-slate-600">Present your QR pass to the gate guard upon entry and exit.</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold px-4 py-2.5 rounded-lg transition cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          {showForm ? 'Cancel' : 'Register Vehicle'}
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleRegisterVehicle}
          className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4"
        >
          <h3 className="text-lg font-bold text-slate-900">Register a New Vehicle</h3>

          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700 font-medium">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Vehicle Type</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as VehicleType)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-slate-900"
              >
                <option value="MOTORCYCLE">Motorcycle</option>
                <option value="CAR">Car / Four-Wheel</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Registration Status</label>
              <select
                value={registrationStatus}
                onChange={(e) => setRegistrationStatus(e.target.value as RegistrationStatus)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-slate-900"
              >
                <option value="REGISTERED">Registered (Has Plate Number)</option>
                <option value="FOR_REGISTRATION">For Registration (MV File Number)</option>
              </select>
            </div>

            {registrationStatus === 'REGISTERED' ? (
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">Plate Number</label>
                <input
                  type="text"
                  required
                  value={plateNumber}
                  onChange={(e) => setPlateNumber(e.target.value)}
                  placeholder="123ABC"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 uppercase"
                />
              </div>
            ) : (
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">MV File Number</label>
                <input
                  type="text"
                  required
                  value={mvFileNumber}
                  onChange={(e) => setMvFileNumber(e.target.value)}
                  placeholder="0301-00000123456"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 uppercase"
                />
              </div>
            )}

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Model</label>
              <input
                type="text"
                required
                value={model}
                onChange={(e) => setModel(e.target.value)}
                placeholder="Honda Beat V3"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Vehicle Color</label>
              <input
                type="text"
                required
                value={color}
                onChange={(e) => setColor(e.target.value)}
                placeholder="Black / Silver"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300"
              />
            </div>

            {type === 'MOTORCYCLE' && (
              <>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Helmet Brand</label>
                  <input
                    type="text"
                    value={helmetBrand}
                    onChange={(e) => setHelmetBrand(e.target.value)}
                    placeholder="Spyder / EVO / SEC"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Helmet Color</label>
                  <input
                    type="text"
                    value={helmetColor}
                    onChange={(e) => setHelmetColor(e.target.value)}
                    placeholder="Matte Black"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300"
                  />
                </div>
              </>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold px-6 py-2.5 rounded-lg transition disabled:opacity-50 cursor-pointer"
          >
            {submitting ? 'Saving...' : 'Save Vehicle & Generate QR'}
          </button>
        </form>
      )}

      {vehicles.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-slate-500">
          No vehicles registered yet. Click <strong>Register Vehicle</strong> above to generate your gate pass.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {vehicles.map((v) => (
            <div
              key={v.id}
              className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col justify-between gap-4"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    {v.type === 'MOTORCYCLE' ? (
                      <Bike className="w-5 h-5 text-emerald-600" />
                    ) : (
                      <Car className="w-5 h-5 text-blue-600" />
                    )}
                    <span className="text-lg font-bold text-slate-900">
                      {v.plateNumber || `MV: ${v.mvFileNumber}`}
                    </span>
                  </div>
                  <p className="text-sm font-medium text-slate-700">
                    {v.model} • {v.color}
                  </p>
                  {v.type === 'MOTORCYCLE' && (v.helmetBrand || v.helmetColor) && (
                    <p className="text-xs text-slate-600 bg-slate-100 inline-block px-2.5 py-1 rounded-md">
                      Helmet: <strong>{v.helmetBrand || 'Unspecified'}</strong> ({v.helmetColor || 'N/A'})
                    </p>
                  )}
                  {v.isFlagged && (
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-red-700 bg-red-50 border border-red-200 px-2.5 py-1 rounded-md mt-2">
                      <ShieldAlert className="w-4 h-4" />
                      Flagged: {v.flagReason || 'See campus security'}
                    </div>
                  )}
                </div>

                <div className="p-2.5 bg-white border-2 border-slate-900 rounded-xl shrink-0">
                  <QRCodeSVG value={v.qrToken} size={112} level="M" />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                <span className="font-mono">Token: {v.qrToken.slice(0, 8)}...</span>
                <button
                  onClick={() => handleDelete(v.id)}
                  className="flex items-center gap-1 text-red-600 hover:text-red-700 font-semibold cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="bg-white rounded-xl border border-slate-200 p-6">
        <div className="flex items-center gap-2 mb-4">
          <Clock className="w-5 h-5 text-slate-700" />
          <h3 className="text-lg font-bold text-slate-900">My Gate Activity</h3>
        </div>
        {logs.length === 0 ? (
          <p className="text-sm text-slate-500">No gate entries recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-slate-600">
                  <th className="py-2.5 font-semibold">Vehicle</th>
                  <th className="py-2.5 font-semibold">Time In</th>
                  <th className="py-2.5 font-semibold">Time Out</th>
                  <th className="py-2.5 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {logs.map((log) => (
                  <tr key={log.id}>
                    <td className="py-2.5 font-medium text-slate-900">
                      {log.vehicle.plateNumber || log.vehicle.mvFileNumber} ({log.vehicle.model})
                    </td>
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
        )}
      </div>
    </div>
  );
}