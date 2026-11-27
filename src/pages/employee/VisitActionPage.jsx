import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { getCurrentBrowserLocation } from '../../services/locationService';
import { formatCoordinates, getGoogleMapsUrl } from '../../utils/formatters';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import {
  MapPin,
  Clock,
  Compass,
  AlertTriangle,
  CheckCircle2,
  PlayCircle,
  StopCircle,
  ExternalLink,
  Building2,
  RefreshCw,
  Phone,
  ArrowRight
} from 'lucide-react';

export default function VisitActionPage() {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const { startVisit, endVisit, getActiveVisitForEmployee, showToast } = useData();

  const currentEmpId = currentUser?.id;
  const activeVisit = currentEmpId ? getActiveVisitForEmployee(currentEmpId) : null;

  // Start Visit Form State
  const [formData, setFormData] = useState({
    customerName: '',
    personMet: '',
    contactNumber: '',
    remarks: ''
  });
  const [formErrors, setFormErrors] = useState({});
  const [isSubmittingStart, setIsSubmittingStart] = useState(false);

  // Check-In GPS Capture State
  const [isCapturingGps, setIsCapturingGps] = useState(false);
  const [gpsAccuracyProgress, setGpsAccuracyProgress] = useState(null);
  const [capturedLocation, setCapturedLocation] = useState(null);
  const [gpsError, setGpsError] = useState(null);

  // End Visit Modal State
  const [isEndModalOpen, setIsEndModalOpen] = useState(false);
  const [endRemarks, setEndRemarks] = useState('');
  const [isEndingGpsLoading, setIsEndingGpsLoading] = useState(false);
  const [endCapturedLocation, setEndCapturedLocation] = useState(null);
  const [isSubmittingEnd, setIsSubmittingEnd] = useState(false);

  // Completed Visit Receipt Modal
  const [completedSummary, setCompletedSummary] = useState(null);

  // Live Elapsed Timer (derived from server createdAt timestamp)
  const [elapsedString, setElapsedString] = useState('00:00:00');

  useEffect(() => {
    if (!activeVisit) return;

    const updateTimer = () => {
      try {
        let startD;
        if (activeVisit.createdAt) {
          startD = new Date(activeVisit.createdAt);
        } else {
          const [time, modifier] = activeVisit.startTime.split(' ');
          let [hours, minutes] = time.split(':').map(Number);
          if (modifier === 'PM' && hours < 12) hours += 12;
          if (modifier === 'AM' && hours === 12) hours = 0;

          startD = new Date();
          startD.setHours(hours, minutes, 0, 0);
        }

        const diffSecs = Math.max(0, Math.floor((Date.now() - startD.getTime()) / 1000));
        const hrs = Math.floor(diffSecs / 3600);
        const mins = Math.floor((diffSecs % 3600) / 60);
        const secs = diffSecs % 60;

        setElapsedString(
          `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
        );
      } catch {
        setElapsedString('00:00:00');
      }
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [activeVisit]);

  const handleRequestBrowserGps = async () => {
    setIsCapturingGps(true);
    setGpsError(null);
    setGpsAccuracyProgress(null);

    const result = await getCurrentBrowserLocation({
      targetAccuracy: 20,
      maxWaitTime: 8000,
      onProgress: (prog) => setGpsAccuracyProgress(prog)
    });
    setIsCapturingGps(false);
    setGpsAccuracyProgress(null);

    if (result.success) {
      setCapturedLocation(result);
      const accText = result.accuracy <= 25 ? 'High-Precision' : `±${result.accuracy}m`;
      showToast(`Accurate GPS locked (${accText}).`, 'success');
    } else {
      setGpsError(result.error);
    }
  };

  useEffect(() => {
    if (activeVisit) return undefined;
    let cancelled = false;
    setIsCapturingGps(true);
    getCurrentBrowserLocation({
      targetAccuracy: 25,
      maxWaitTime: 7000,
      onProgress: (prog) => {
        if (!cancelled) setGpsAccuracyProgress(prog);
      }
    }).then((result) => {
      if (cancelled) return;
      setIsCapturingGps(false);
      setGpsAccuracyProgress(null);
      if (result.success) {
        setCapturedLocation(result);
        setGpsError(null);
      } else {
        setGpsError(result.error);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [activeVisit]);

  const handleStartVisitSubmit = async (e) => {
    e.preventDefault();
    if (isSubmittingStart) return;

    const errors = {};
    if (!formData.customerName.trim()) errors.customerName = 'Customer or shop name is required.';
    if (!formData.personMet.trim()) errors.personMet = 'Person met name is required.';
    if (formData.contactNumber.trim() && !/^[+\d\s()-]{7,18}$/.test(formData.contactNumber.trim())) {
      errors.contactNumber = 'Enter a valid 7 to 18 digit phone number.';
    }

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    if (!capturedLocation) {
      showToast('Capture device GPS coordinates before starting a visit.', 'warning');
      return;
    }

    setIsSubmittingStart(true);
    const res = await startVisit({
      employeeId: currentEmpId,
      employeeName: currentUser?.name,
      customerName: formData.customerName,
      personMet: formData.personMet,
      contactNumber: formData.contactNumber,
      remarks: formData.remarks,
      checkInLocation: capturedLocation
    });
    setIsSubmittingStart(false);

    if (res && res.success) {
      setFormData({
        customerName: '',
        personMet: '',
        contactNumber: '',
        remarks: ''
      });
      setFormErrors({});
      setCapturedLocation(null);
      setGpsError(null);
    }
  };

  const handleFetchEndGps = async () => {
    setIsEndingGpsLoading(true);
    const result = await getCurrentBrowserLocation({ targetAccuracy: 25, maxWaitTime: 6000 });
    setIsEndingGpsLoading(false);
    if (result.success) {
      setEndCapturedLocation(result);
    } else {
      setEndCapturedLocation(null);
    }
  };

  const handleOpenEndModal = async () => {
    setIsEndModalOpen(true);
    setEndRemarks('');
    setEndCapturedLocation(null);
    await handleFetchEndGps();
  };

  const handleConfirmEndVisit = async (e) => {
    e.preventDefault();
    if (isSubmittingEnd || !activeVisit) return;

    setIsSubmittingEnd(true);
    const res = await endVisit({
      visitId: activeVisit.id || activeVisit._id,
      checkOutLocation: endCapturedLocation,
      finalRemarks: endRemarks
    });
    setIsSubmittingEnd(false);

    if (res && res.success) {
      setIsEndModalOpen(false);
      setCompletedSummary({
        customerName: activeVisit.customerName,
        personMet: activeVisit.personMet,
        startTime: activeVisit.startTime,
        endTime:
          res.visit?.endTime ||
          new Date().toLocaleTimeString('en-US', {
            hour: '2-digit',
            minute: '2-digit',
            hour12: true
          }),
        durationMinutes: res.visit?.durationMinutes,
        hasCheckoutGps: Boolean(endCapturedLocation)
      });
    }
  };

  return (
    <div className="space-y-4 max-w-3xl mx-auto">
      {/* Header */}
      <div className="bg-white border border-slate-200 rounded-lg px-4 py-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
        <div>
          <h2 className="text-lg font-semibold text-slate-900 tracking-tight">
            {activeVisit ? 'Active Visit' : 'Visit Check-In'}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {activeVisit
              ? 'Customer meeting is currently timed. Capture check-out details before departing.'
              : 'Capture your GPS position, enter customer contact details, and start the visit timer.'}
          </p>
        </div>

        <Badge
          status={activeVisit ? 'Visit Running' : 'Ready to Start'}
          variant={activeVisit ? 'warning' : 'success'}
        />
      </div>

      {/* VIEW A: ACTIVE VISIT TIMER & CHECK-OUT */}
      {activeVisit ? (
        <div className="bg-white border border-slate-200 border-l-4 border-l-amber-500 rounded-lg shadow-xs overflow-hidden">
          {/* Status & Elapsed Timer Header */}
          <div className="px-4 py-4 sm:px-5 border-b border-slate-200 bg-slate-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <Badge status="In Progress" variant="warning" />
                <span className="text-[11px] font-mono text-slate-500 tabular-nums">
                  {activeVisit.id}
                </span>
              </div>
              <h3 className="text-base font-semibold text-slate-900 mt-1.5">
                {activeVisit.customerName}
              </h3>
            </div>

            <div className="bg-[#0B1324] text-white px-4 py-2 rounded-md border border-slate-800 flex items-center justify-between sm:justify-start gap-2.5 self-stretch sm:self-auto">
              <span className="text-[11px] uppercase tracking-wider text-slate-400 font-medium flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-amber-400" />
                Elapsed
              </span>
              <span className="font-mono font-semibold text-lg tracking-wider text-amber-400 tabular-nums">
                {elapsedString}
              </span>
            </div>
          </div>

          {/* Visit Metadata */}
          <div className="p-4 sm:p-5 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="space-y-3">
              <div className="p-3 rounded-md bg-slate-50 border border-slate-200">
                <p className="text-[10px] uppercase tracking-wider font-semibold text-slate-400">
                  Contact Person
                </p>
                <p className="text-sm font-medium text-slate-900 mt-1">{activeVisit.personMet}</p>
                {activeVisit.contactNumber && (
                  <p className="text-xs text-slate-500 flex items-center gap-1.5 mt-1 font-mono tabular-nums">
                    <Phone className="w-3 h-3 text-slate-400" />
                    {activeVisit.contactNumber}
                  </p>
                )}
              </div>

              <div className="p-3 rounded-md bg-slate-50 border border-slate-200">
                <p className="text-[10px] uppercase tracking-wider font-semibold text-slate-400">
                  Check-In Notes
                </p>
                <p className="text-xs text-slate-700 mt-1 leading-relaxed">
                  {activeVisit.remarks || 'No initial remarks recorded.'}
                </p>
              </div>
            </div>

            <div className="space-y-3">
              <div className="p-3 rounded-md bg-slate-50 border border-slate-200">
                <p className="text-[10px] uppercase tracking-wider font-semibold text-slate-400">
                  Check-In Timestamp
                </p>
                <p className="text-sm font-semibold text-slate-900 mt-1 tabular-nums flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-[#1D4ED8]" />
                  {activeVisit.date} at {activeVisit.startTime}
                </p>
              </div>

              <div className="p-3 rounded-md bg-slate-50 border border-slate-200 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[10px] uppercase tracking-wider font-semibold text-slate-400">
                    Check-In GPS
                  </p>
                  {activeVisit.checkInLocation && (
                    <Badge
                      status={
                        activeVisit.checkInLocation.isSimulated ? 'Dev Test GPS' : 'Browser GPS'
                      }
                      variant={activeVisit.checkInLocation.isSimulated ? 'demo' : 'gps'}
                    />
                  )}
                </div>

                {activeVisit.checkInLocation ? (
                  <>
                    <p className="font-mono text-xs font-medium text-slate-800 tabular-nums">
                      {activeVisit.checkInLocation.latitude.toFixed(6)},{' '}
                      {activeVisit.checkInLocation.longitude.toFixed(6)}
                    </p>
                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                      <span className="tabular-nums">
                        Accuracy: &plusmn;{activeVisit.checkInLocation.accuracy}m
                      </span>
                      <a
                        href={getGoogleMapsUrl(
                          activeVisit.checkInLocation.latitude,
                          activeVisit.checkInLocation.longitude
                        )}
                        target="_blank"
                        rel="noreferrer"
                        className="font-medium text-[#1D4ED8] hover:underline flex items-center gap-1"
                      >
                        Open Map <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  </>
                ) : (
                  <p className="text-xs text-slate-400">Check-in location unavailable.</p>
                )}
              </div>
            </div>
          </div>

          {/* End Visit CTA Bar */}
          <div className="px-4 py-3.5 sm:px-5 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs text-slate-600">
              Leaving this customer site? Complete check-out to stop the timer and save summary notes.
            </p>
            <button
              type="button"
              onClick={handleOpenEndModal}
              className="w-full sm:w-auto h-10 px-5 rounded-md font-semibold text-xs text-white bg-rose-600 hover:bg-rose-700 active:bg-rose-800 transition-colors flex items-center justify-center gap-2 cursor-pointer shrink-0"
            >
              <StopCircle className="w-4 h-4" />
              <span>Complete &amp; Check Out</span>
            </button>
          </div>
        </div>
      ) : (
        /* VIEW B: START NEW VISIT FORM */
        <div className="bg-white border border-slate-200 rounded-lg shadow-xs overflow-hidden">
          <div className="px-4 py-3.5 sm:px-5 border-b border-slate-200 bg-slate-50/50 flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">New Field Visit Check-In</h3>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Step 1: Verify GPS location &rarr; Step 2: Enter client details
              </p>
            </div>
          </div>

          <div className="p-4 sm:p-5 space-y-5">
            {/* Step 1: GPS Acquisition */}
            <div className="p-4 rounded-md border border-slate-200 bg-slate-50/70 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="font-semibold text-slate-900 text-xs uppercase tracking-wider flex items-center gap-1.5">
                    <Compass className="w-3.5 h-3.5 text-[#1D4ED8]" />
                    Step 1: Device GPS Coordinates
                  </h4>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Records verified arrival coordinates and precision radius.
                  </p>
                </div>

                {capturedLocation && (
                  <Badge
                    status={capturedLocation.isSimulated ? 'Dev Test GPS' : 'Browser GPS'}
                    variant={capturedLocation.isSimulated ? 'demo' : 'gps'}
                  />
                )}
              </div>

              {isCapturingGps ? (
                <div className="p-3 rounded-md bg-blue-50 border border-blue-200 space-y-1.5 text-xs text-blue-900">
                  <div className="flex items-center gap-2 font-medium">
                    <RefreshCw className="w-4 h-4 text-[#1D4ED8] animate-spin shrink-0" />
                    <span>Locking high-precision GPS coordinates...</span>
                  </div>
                  {gpsAccuracyProgress && (
                    <p className="text-[11px] text-blue-700 pl-6">
                      Current GPS accuracy: <strong className="font-mono">±{gpsAccuracyProgress.bestAccuracy}m</strong> (triangulating for best fix...)
                    </p>
                  )}
                </div>
              ) : capturedLocation ? (
                <div className="p-3 rounded-md bg-white border border-emerald-200 space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-emerald-800 flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      Coordinates Locked
                    </span>
                    <button
                      type="button"
                      onClick={handleRequestBrowserGps}
                      className="text-xs text-[#1D4ED8] hover:underline font-medium inline-flex items-center gap-1 cursor-pointer"
                    >
                      <RefreshCw className="w-3 h-3" /> Refresh GPS
                    </button>
                  </div>
                  <div className="font-mono text-xs text-slate-800 font-medium bg-slate-50 px-2.5 py-2 rounded border border-slate-200/80 tabular-nums">
                    {formatCoordinates(capturedLocation.latitude, capturedLocation.longitude)}
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                    <span className="tabular-nums">Accuracy: &plusmn;{capturedLocation.accuracy}m</span>
                    <a
                      href={getGoogleMapsUrl(
                        capturedLocation.latitude,
                        capturedLocation.longitude
                      )}
                      target="_blank"
                      rel="noreferrer"
                      className="font-medium text-[#1D4ED8] hover:underline inline-flex items-center gap-1"
                    >
                      Preview Map <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                  {capturedLocation.accuracy > 150 && (
                    <div className="px-2.5 py-2 rounded bg-amber-50 border border-amber-200 text-[11px] text-amber-800 flex items-start gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                      <span>
                        Coarse location fix (&plusmn;{capturedLocation.accuracy}m). If outdoors, step into clear sky and tap Refresh GPS for tighter precision.
                      </span>
                    </div>
                  )}
                </div>
              ) : (
                <div className="p-3 rounded-md bg-amber-50 border border-amber-200 space-y-3">
                  <div className="flex items-start gap-2 text-xs text-amber-900">
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold">Location Access Required</p>
                      <p className="text-[11px] text-amber-800 mt-0.5 leading-relaxed">
                        {gpsError ||
                          'Allow location access in your browser settings or verify device GPS signal.'}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleRequestBrowserGps}
                      className="h-9 px-3 rounded-md bg-amber-600 hover:bg-amber-700 text-white font-medium text-xs inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Compass className="w-3.5 h-3.5" />
                      Retry Location
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Step 2: Customer Details Form */}
            <form onSubmit={handleStartVisitSubmit} className="space-y-4">
              <h4 className="font-semibold text-slate-900 text-xs uppercase tracking-wider flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5 text-[#1D4ED8]" />
                Step 2: Customer Information
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label
                    htmlFor="visit-customer"
                    className="block text-xs font-medium text-slate-700 mb-1.5"
                  >
                    Customer / Organization Name <span className="text-rose-600">*</span>
                  </label>
                  <input
                    id="visit-customer"
                    type="text"
                    value={formData.customerName}
                    onChange={(e) => {
                      setFormData({ ...formData, customerName: e.target.value });
                      if (formErrors.customerName) setFormErrors({ ...formErrors, customerName: '' });
                    }}
                    placeholder="e.g. Organization or shop name"
                    className="w-full h-10 px-3 rounded-md border border-slate-300 text-sm bg-white text-slate-900 placeholder:text-slate-400 focus:outline-hidden focus:border-[#1D4ED8] focus:ring-2 focus:ring-blue-600/15"
                  />
                  {formErrors.customerName && (
                    <p className="text-rose-600 text-[11px] mt-1">{formErrors.customerName}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="visit-person"
                    className="block text-xs font-medium text-slate-700 mb-1.5"
                  >
                    Person Met <span className="text-rose-600">*</span>
                  </label>
                  <input
                    id="visit-person"
                    type="text"
                    value={formData.personMet}
                    onChange={(e) => {
                      setFormData({ ...formData, personMet: e.target.value });
                      if (formErrors.personMet) setFormErrors({ ...formErrors, personMet: '' });
                    }}
                    placeholder="e.g. Rajesh Agarwal"
                    className="w-full h-10 px-3 rounded-md border border-slate-300 text-sm bg-white text-slate-900 placeholder:text-slate-400 focus:outline-hidden focus:border-[#1D4ED8] focus:ring-2 focus:ring-blue-600/15"
                  />
                  {formErrors.personMet && (
                    <p className="text-rose-600 text-[11px] mt-1">{formErrors.personMet}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label
                    htmlFor="visit-phone"
                    className="block text-xs font-medium text-slate-700 mb-1.5"
                  >
                    Contact Phone (Optional)
                  </label>
                  <input
                    id="visit-phone"
                    type="tel"
                    value={formData.contactNumber}
                    onChange={(e) => {
                      setFormData({ ...formData, contactNumber: e.target.value });
                      if (formErrors.contactNumber) {
                        setFormErrors({ ...formErrors, contactNumber: '' });
                      }
                    }}
                    placeholder="e.g. +91 98271 XXXXX"
                    className="w-full h-10 px-3 rounded-md border border-slate-300 text-sm bg-white text-slate-900 placeholder:text-slate-400 focus:outline-hidden focus:border-[#1D4ED8] focus:ring-2 focus:ring-blue-600/15"
                  />
                  {formErrors.contactNumber && (
                    <p className="text-rose-600 text-[11px] mt-1">{formErrors.contactNumber}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="visit-remarks"
                    className="block text-xs font-medium text-slate-700 mb-1.5"
                  >
                    Visit Purpose / Notes (Optional)
                  </label>
                  <input
                    id="visit-remarks"
                    type="text"
                    value={formData.remarks}
                    onChange={(e) => setFormData({ ...formData, remarks: e.target.value })}
                    placeholder="e.g. Client meeting, requirement discussion"
                    className="w-full h-10 px-3 rounded-md border border-slate-300 text-sm bg-white text-slate-900 placeholder:text-slate-400 focus:outline-hidden focus:border-[#1D4ED8] focus:ring-2 focus:ring-blue-600/15"
                  />
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-[11px] text-slate-500">
                  {capturedLocation
                    ? 'GPS locked. Ready to start server-timed visit.'
                    : 'Capture GPS location above to enable check-in.'}
                </p>
                <button
                  type="submit"
                  disabled={!capturedLocation || isSubmittingStart}
                  className="w-full sm:w-auto h-10 px-5 rounded-md font-semibold text-xs sm:text-[13px] text-white bg-[#1D4ED8] hover:bg-[#1E40AF] active:bg-blue-900 transition-colors flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                >
                  {isSubmittingStart ? (
                    <>
                      <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>Checking In...</span>
                    </>
                  ) : (
                    <>
                      <PlayCircle className="w-4 h-4" />
                      <span>Start Visit Check-In</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* END VISIT CONFIRMATION MODAL */}
      <Modal
        isOpen={isEndModalOpen}
        onClose={() => !isSubmittingEnd && setIsEndModalOpen(false)}
        title="Complete Field Visit"
        subtitle={activeVisit?.customerName}
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleConfirmEndVisit} className="space-y-4 text-xs">
          <div className="p-3 rounded-md bg-slate-50 border border-slate-200 flex items-center justify-between gap-2">
            <div>
              <p className="font-semibold text-slate-900">{activeVisit?.customerName}</p>
              <p className="text-slate-500 mt-0.5">Contact: {activeVisit?.personMet}</p>
            </div>
            <div className="text-right font-mono tabular-nums">
              <p className="text-[10px] uppercase text-slate-400">Elapsed</p>
              <p className="font-semibold text-slate-800">{elapsedString}</p>
            </div>
          </div>

          {/* Check-Out GPS */}
          <div className="p-3 rounded-md border border-slate-200 bg-white space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-slate-800 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-emerald-600" />
                Check-Out GPS Verification
              </span>
              {endCapturedLocation ? (
                <Badge
                  status={endCapturedLocation.isSimulated ? 'Dev Test GPS' : 'Browser GPS'}
                  variant={endCapturedLocation.isSimulated ? 'demo' : 'gps'}
                />
              ) : (
                !isEndingGpsLoading && (
                  <button
                    type="button"
                    onClick={handleFetchEndGps}
                    className="text-[11px] font-medium text-[#1D4ED8] hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <RefreshCw className="w-3 h-3" /> Retry GPS
                  </button>
                )
              )}
            </div>

            {isEndingGpsLoading ? (
              <p className="text-slate-500 flex items-center gap-1.5">
                <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#1D4ED8]" />
                Reading check-out device location...
              </p>
            ) : endCapturedLocation ? (
              <div className="font-mono text-xs text-slate-800 bg-slate-50 px-2.5 py-2 rounded border border-slate-200/80 tabular-nums">
                {endCapturedLocation.latitude.toFixed(6)}, {endCapturedLocation.longitude.toFixed(6)}
                {endCapturedLocation.accuracy ? ` (±${endCapturedLocation.accuracy}m)` : ''}
              </div>
            ) : (
              <p className="text-amber-700 bg-amber-50 border border-amber-200 rounded px-2.5 py-2 text-[11px]">
                Check-out GPS unavailable. Visit completion will be saved without check-out coordinates.
              </p>
            )}
          </div>

          {/* Check-Out Remarks */}
          <div>
            <label
              htmlFor="checkout-remarks"
              className="block font-medium text-slate-700 mb-1.5"
            >
              Visit Summary &amp; Outcomes
            </label>
            <textarea
              id="checkout-remarks"
              rows={3}
              value={endRemarks}
              onChange={(e) => setEndRemarks(e.target.value)}
              placeholder="Summarize meeting outcome, next action items, or customer feedback..."
              className="w-full px-3 py-2 rounded-md border border-slate-300 text-sm sm:text-xs bg-white text-slate-900 placeholder:text-slate-400 focus:outline-hidden focus:border-[#1D4ED8] focus:ring-2 focus:ring-blue-600/15"
            />
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              disabled={isSubmittingEnd}
              onClick={() => setIsEndModalOpen(false)}
              className="h-9 px-3.5 rounded-md border border-slate-200 text-slate-700 hover:bg-slate-50 font-medium text-xs cursor-pointer disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmittingEnd}
              className="h-9 px-4 rounded-md font-semibold text-xs text-white bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              {isSubmittingEnd ? (
                <>
                  <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Completing...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Confirm &amp; Complete Visit</span>
                </>
              )}
            </button>
          </div>
        </form>
      </Modal>

      {/* COMPLETED VISIT SUMMARY MODAL */}
      <Modal
        isOpen={!!completedSummary}
        onClose={() => setCompletedSummary(null)}
        title="Visit Completed"
        subtitle="Record saved to audit trail"
        maxWidth="max-w-md"
      >
        {completedSummary && (
          <div className="space-y-4 text-xs">
            <div className="flex items-center gap-3 p-3.5 rounded-md bg-emerald-50 border border-emerald-200">
              <div className="w-9 h-9 rounded-md bg-emerald-600 text-white flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  {completedSummary.customerName}
                </h3>
                <p className="text-slate-600 mt-0.5">Contact: {completedSummary.personMet}</p>
              </div>
            </div>

            <div className="p-3.5 rounded-md bg-slate-50 border border-slate-200 space-y-2">
              <div className="flex justify-between">
                <span className="text-slate-500">Check-In Time</span>
                <span className="font-semibold text-slate-900 tabular-nums">
                  {completedSummary.startTime}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Check-Out Time</span>
                <span className="font-semibold text-slate-900 tabular-nums">
                  {completedSummary.endTime}
                </span>
              </div>
              {completedSummary.durationMinutes !== undefined &&
                completedSummary.durationMinutes !== null && (
                  <div className="flex justify-between">
                    <span className="text-slate-500">Recorded Duration</span>
                    <span className="font-semibold text-slate-900 tabular-nums">
                      {completedSummary.durationMinutes} min
                    </span>
                  </div>
                )}
              <div className="flex justify-between pt-1.5 border-t border-slate-200">
                <span className="text-slate-500">GPS Capture</span>
                <span className="font-medium text-emerald-700">
                  {completedSummary.hasCheckoutGps
                    ? 'Check-In & Check-Out Logged'
                    : 'Check-In GPS Logged'}
                </span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setCompletedSummary(null)}
                className="w-full sm:w-1/2 h-9 px-3 rounded-md border border-slate-300 bg-white hover:bg-slate-50 font-medium text-slate-700 cursor-pointer"
              >
                New Check-In
              </button>
              <button
                type="button"
                onClick={() => {
                  setCompletedSummary(null);
                  navigate('/employee/visits');
                }}
                className="w-full sm:w-1/2 h-9 px-3 rounded-md font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>Visit History</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
