import { useState, useEffect, useCallback, type FormEvent } from 'react';
import { QrCode, Camera, CheckCircle2, AlertTriangle, LogOut, Flag } from 'lucide-react';
import api from '../api/axios';
import type { ParkingLog, Vehicle } from '../types';
import QrCameraModal from './QrCameraModal';

interface ScanFeedback {
  action: 'PARKED' | 'EXITED' | 'BLOCKED';
  message: string;
  vehicle: Vehicle;
  studentName?: string;
  studentNumber?: string | null;
}

export default function GuardDashboard() {
  const [scanInput, setScanInput] = useState('');
  const [cameraOpen, setCameraOpen] = useState(false);
  const [feedback, setFeedback] = useState<ScanFeedback | null>(null);
  const [error, setError] = useState('');
  const [scanning, setScanning] = useState(false);
  const [recentLogs, setRecentLogs] = useState<ParkingLog[]>([]);

  const fetchLogs = useCallback(async () => {
    try {
      const res = await api.get('/gate/logs');
      setRecentLogs(res.data.logs);
    } catch (err) {
      console.error('Failed to fetch logs', err);
    }
  }, []);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  const verifyTokenOrPlate = useCallback(
    async (rawValue: string) => {
      const value = rawValue.trim();
      if (!value) return;

      setError('');
      setFeedback(null);
      setScanning(true);

      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);

      try {
        const res = await api.post('/gate/scan', isUuid ? { qrToken: value } : { plateNumber: value });
        setFeedback({
          action: res.data.action,
          message: res.data.message,
          vehicle: res.data.log.vehicle,
          studentName: res.data.log.student?.fullName,
          studentNumber: res.data.log.student?.studentNumber,
        });
        setScanInput('');
        await fetchLogs();
      } catch (err: any) {
        if (err.response?.status === 403 && err.response?.data?.vehicle) {
          setFeedback({
            action: 'BLOCKED',
            message: err.response.data.message,
            vehicle: err.response.data.vehicle,
            studentName: err.response.data.vehicle.owner?.fullName,
            studentNumber: err.response.data.vehicle.owner?.studentNumber,
          });
        } else {
          setError(err.response?.data?.message || 'Scan failed.');
        }
      } finally {
        setScanning(false);
      }
    },
    [fetchLogs]
  );

  const handleScan = async (e: FormEvent) => {
    e.preventDefault();
    await verifyTokenOrPlate(scanInput);
  };

  const handleCameraDecoded = useCallback(
    (decodedText: string) => {
      setCameraOpen(false);
      verifyTokenOrPlate(decodedText);
    },
    [verifyTokenOrPlate]
  );

  const handleFlagVehicle = async (vehicleId: string) => {
    const reason = prompt('Enter reason for flagging this vehicle (e.g., Mismatched helmet at exit):');
    if (!reason) return;

    try {
      await api.patch(`/vehicles/${vehicleId}/flag`, { isFlagged: true, flagReason: reason });
      alert('Vehicle flagged in security system.');
      await fetchLogs();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to flag vehicle.');
    }
  };

  return (
    <div className="space-y-8">
      {cameraOpen && (
        <QrCameraModal
          onScanSuccess={handleCameraDecoded}
          onClose={() => setCameraOpen(false)}
        />
      )}

      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-slate-900 text-white rounded-xl">
              <QrCode className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900">Gate Scanner & Plate Lookup</h2>
              <p className="text-xs text-slate-500">
                Use your camera to scan a QR pass or type a Plate / MV File Number
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setCameraOpen(true)}
            className="flex items-center gap-2 bg-slate-900 hover:bg-slate-800 text-white font-semibold px-4 py-2.5 rounded-xl transition cursor-pointer"
          >
            <Camera className="w-4 h-4" />
            Scan with Camera
          </button>
        </div>

        <form onSubmit={handleScan} className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            autoFocus
            value={scanInput}
            onChange={(e) => setScanInput(e.target.value)}
            placeholder="Scan QR token or enter plate number (e.g., 123ABC)"
            className="flex-1 px-4 py-3 rounded-xl border-2 border-slate-300 text-slate-900 font-medium focus:outline-none focus:border-emerald-600"
          />
          <button
            type="submit"
            disabled={scanning}
            className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-6 py-3 rounded-xl transition disabled:opacity-50 cursor-pointer"
          >
            {scanning ? 'Verifying...' : 'Verify Gate Pass'}
          </button>
        </form>

        {error && (
          <div className="mt-4 p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 font-semibold text-sm">
            {error}
          </div>
        )}

        {feedback && (
          <div
            className={`mt-5 p-5 rounded-xl border-2 ${
              feedback.action === 'BLOCKED'
                ? 'bg-red-50 border-red-500 text-red-950'
                : feedback.action === 'EXITED'
                ? 'bg-amber-50 border-amber-500 text-amber-950'
                : 'bg-emerald-50 border-emerald-500 text-emerald-950'
            }`}
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 font-bold text-lg">
                  {feedback.action === 'BLOCKED' ? (
                    <AlertTriangle className="w-6 h-6 text-red-600" />
                  ) : feedback.action === 'EXITED' ? (
                    <LogOut className="w-6 h-6 text-amber-600" />
                  ) : (
                    <CheckCircle2 className="w-6 h-6 text-emerald-600" />
                  )}
                  <span>{feedback.message}</span>
                </div>

                <p className="text-sm">
                  <strong>Vehicle:</strong> {feedback.vehicle.plateNumber || feedback.vehicle.mvFileNumber} —{' '}
                  {feedback.vehicle.model} ({feedback.vehicle.color})
                </p>

                {feedback.studentName && (
                  <p className="text-sm">
                    <strong>Rider / Owner:</strong> {feedback.studentName}{' '}
                    {feedback.studentNumber ? `(${feedback.studentNumber})` : ''}
                  </p>
                )}

                {feedback.vehicle.type === 'MOTORCYCLE' && (
                  <div className="mt-2 inline-block px-3 py-1.5 rounded-lg bg-white/80 border border-slate-300 text-sm font-bold">
                    Registered Helmet: {feedback.vehicle.helmetBrand || 'None'} —{' '}
                    {feedback.vehicle.helmetColor || 'N/A'}
                  </div>
                )}
              </div>

              {!feedback.vehicle.isFlagged && (
                <button
                  onClick={() => handleFlagVehicle(feedback.vehicle.id)}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold cursor-pointer"
                >
                  <Flag className="w-3.5 h-3.5" />
                  Flag Vehicle
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-6">
        <h3 className="text-lg font-bold text-slate-900 mb-4">Recent Gate Scans</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-slate-600">
                <th className="py-2.5 font-semibold">Plate / MV</th>
                <th className="py-2.5 font-semibold">Student</th>
                <th className="py-2.5 font-semibold">Helmet</th>
                <th className="py-2.5 font-semibold">Time In</th>
                <th className="py-2.5 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {recentLogs.map((log) => (
                <tr key={log.id}>
                  <td className="py-2.5 font-bold text-slate-900">
                    {log.vehicle.plateNumber || log.vehicle.mvFileNumber}
                  </td>
                  <td className="py-2.5 text-slate-700">
                    {log.student.fullName} ({log.student.studentNumber || 'N/A'})
                  </td>
                  <td className="py-2.5 text-slate-600">
                    {log.vehicle.type === 'MOTORCYCLE'
                      ? `${log.vehicle.helmetBrand || 'N/A'} (${log.vehicle.helmetColor || 'N/A'})`
                      : '—'}
                  </td>
                  <td className="py-2.5 text-slate-600">{new Date(log.timeIn).toLocaleTimeString()}</td>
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