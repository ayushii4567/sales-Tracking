import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { getCurrentBrowserLocation, getSimulatedDemoLocation } from '../../services/locationService';
import { formatINR, formatCoordinates, getGoogleMapsUrl } from '../../utils/formatters';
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
  ShoppingBag,
  IndianRupee,
  FileText,
  User,
  Building,
  RefreshCw,
  Phone,
  MessageSquare
} from 'lucide-react';

export default function VisitActionPage() {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const { startVisit, endVisit, getActiveVisitForEmployee, showToast } = useData();

  const currentEmpId = currentUser?.id;
  const activeVisit = currentEmpId ? getActiveVisitForEmployee(currentEmpId) : null;

  // START VISIT FORM STATE
  const [formData, setFormData] = useState({
    customerName: '',
    personMet: '',
    contactNumber: '',
    remarks: ''
  });
  const [formErrors, setFormErrors] = useState({});

  // GPS CAPTURE STATE FOR START VISIT
  const [isCapturingGps, setIsCapturingGps] = useState(false);
  const [capturedLocation, setCapturedLocation] = useState(null);
  const [gpsError, setGpsError] = useState(null);

  // END VISIT MODAL
  const [isEndModalOpen, setIsEndModalOpen] = useState(false);
  const [endRemarks, setEndRemarks] = useState('');
  const [isEndingGpsLoading, setIsEndingGpsLoading] = useState(false);
  const [endCapturedLocation, setEndCapturedLocation] = useState(null);

  // SUCCESS COMPLETION RECEIPT MODAL
  const [completedSummary, setCompletedSummary] = useState(null);

  // Live elapsed time timer for active visit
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
        setElapsedString('In Progress');
      }
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);

    return () => clearInterval(interval);
  }, [activeVisit]);

  // Request browser GPS on component mount if no active visit
  useEffect(() => {
    if (!activeVisit && !capturedLocation) {
      handleRequestBrowserGps();
    }
  }, [activeVisit]);

  const handleRequestBrowserGps = async () => {
    setIsCapturingGps(true);
    setGpsError(null);

    const result = await getCurrentBrowserLocation();
    setIsCapturingGps(false);

    if (result.success) {
      setCapturedLocation(result);
      showToast('Browser GPS coordinates captured successfully!', 'success');
    } else {
      setGpsError(result.error);
    }
  };

  const handleUseSimulatedLocation = () => {
    if (!import.meta.env.DEV) return;
    const demoLoc = getSimulatedDemoLocation();
    setCapturedLocation(demoLoc);
    setGpsError(null);
    showToast('Loaded Development Test Coordinates', 'info');
  };

  const handleStartVisitSubmit = async (e) => {
    e.preventDefault();
    const errors = {};
    if (!formData.customerName.trim()) errors.customerName = 'Customer / Shop name is required';
    if (!formData.personMet.trim()) errors.personMet = 'Person met name is required';

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    if (!capturedLocation) {
      showToast('Please capture device GPS coordinates first.', 'warning');
      return;
    }

    const res = await startVisit({
      employeeId: currentEmpId,
      employeeName: currentUser?.name,
      customerName: formData.customerName,
      personMet: formData.personMet,
      contactNumber: formData.contactNumber,
      remarks: formData.remarks,
      checkInLocation: capturedLocation
    });

    if (res && res.success) {
      setFormData({
        customerName: '',
        personMet: '',
        contactNumber: '',
        remarks: ''
      });
      setCapturedLocation(null);
      setGpsError(null);
    }
  };

  // Open End Visit Modal & Attempt Check-out GPS
  const handleOpenEndModal = async () => {
    setIsEndModalOpen(true);
    setEndRemarks('');
    setEndCapturedLocation(null);

    // Attempt genuine browser checkout GPS (never fabricate coordinates in production)
    setIsEndingGpsLoading(true);
    const result = await getCurrentBrowserLocation();
    setIsEndingGpsLoading(false);

    if (result.success) {
      setEndCapturedLocation(result);
    } else {
      setEndCapturedLocation(null);
    }
  };

  const handleConfirmEndVisit = async (e) => {
    e.preventDefault();

    const res = await endVisit({
      visitId: activeVisit.id || activeVisit._id,
      checkOutLocation: endCapturedLocation,
      finalRemarks: endRemarks
    });

    if (res && res.success) {
      setIsEndModalOpen(false);
      setCompletedSummary({
        customerName: activeVisit.customerName,
        personMet: activeVisit.personMet,
        startTime: activeVisit.startTime,
        endTime: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true })
      });
    }
  };

  return (
    <div className="space-y-4 max-w-4xl mx-auto">
      {/* Header */}
      <div className="bg-white p-4 sm:p-5 rounded-xl border border-slate-200 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-1.5 mb-1 text-slate-500">
            <Compass className="w-3.5 h-3.5 text-blue-600" />
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-600">
              Field Operations
            </span>
          </div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">
            Field Visit Operations
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Capture check-in GPS, meet customer, record feedback, and complete your visit.
          </p>
        </div>

        <div>
          <Badge
            status={activeVisit ? 'Visit Running' : 'Ready to Start'}
            variant={activeVisit ? 'warning' : 'success'}
          />
        </div>
      </div>

      {/* VIEW A: IF A VISIT IS CURRENTLY RUNNING */}
      {activeVisit ? (
        <div className="space-y-4">
          {/* Active Running Card */}
          <div className="bg-white rounded-xl border border-amber-300 p-5 sm:p-6 shadow-2xs relative">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse" />
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                    Active Field Visit In Progress
                  </span>
                  <p className="text-[10px] text-slate-400 font-mono mt-0.5">ID: {activeVisit.id}</p>
                </div>
              </div>

              {/* Running Digital Stop Watch */}
              <div className="bg-slate-900 text-amber-400 px-3.5 py-1.5 rounded-lg font-mono font-bold text-lg tracking-wider flex items-center gap-2 self-start sm:self-auto shadow-2xs">
                <Clock className="w-4 h-4 text-amber-400" />
                <span>{elapsedString}</span>
              </div>
            </div>

            {/* Visit Details Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 py-4">
              <div className="space-y-3">
                <div>
                  <label className="text-[10px] uppercase font-semibold text-slate-400">Customer / Shop Name</label>
                  <h3 className="text-base font-bold text-slate-900 mt-0.5">{activeVisit.customerName}</h3>
                </div>

                <div>
                  <label className="text-[10px] uppercase font-semibold text-slate-400">Person Met & Contact</label>
                  <p className="text-xs font-semibold text-slate-800 mt-0.5">{activeVisit.personMet}</p>
                  {activeVisit.contactNumber && (
                    <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                      <Phone className="w-3 h-3 text-slate-400" /> {activeVisit.contactNumber}
                    </p>
                  )}
                </div>

                <div>
                  <label className="text-[10px] uppercase font-semibold text-slate-400">Purpose / Initial Remarks</label>
                  <p className="text-xs text-slate-700 mt-0.5 bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                    {activeVisit.remarks || 'Routine visit'}
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="text-[10px] uppercase font-semibold text-slate-400">Start Time Logged</label>
                  <p className="text-sm font-semibold text-slate-900 mt-0.5 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-blue-600" /> {activeVisit.date} at {activeVisit.startTime}
                  </p>
                </div>

                {/* Check-in GPS info */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[10px] uppercase font-semibold text-slate-400">Check-In GPS Coordinates</label>
                    <Badge
                      status={activeVisit.checkInLocation?.isSimulated ? 'Test GPS' : 'Browser GPS'}
                      variant={activeVisit.checkInLocation?.isSimulated ? 'demo' : 'gps'}
                    />
                  </div>

                  {activeVisit.checkInLocation ? (
                    <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5">
                      <p className="font-mono text-xs font-medium text-slate-800">
                        {activeVisit.checkInLocation.latitude.toFixed(6)}, {activeVisit.checkInLocation.longitude.toFixed(6)}
                      </p>
                      <div className="flex items-center justify-between text-xs text-slate-500">
                        <span>Accuracy: ±{activeVisit.checkInLocation.accuracy}m</span>
                        <a
                          href={getGoogleMapsUrl(activeVisit.checkInLocation.latitude, activeVisit.checkInLocation.longitude)}
                          target="_blank"
                          rel="noreferrer"
                          className="font-medium text-blue-600 hover:underline flex items-center gap-1"
                        >
                          View on Google Maps <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400">Location not captured.</p>
                  )}
                </div>
              </div>
            </div>

            {/* End Visit CTA Button */}
            <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3">
              <p className="text-xs text-slate-500">
                Ready to leave? Click below to capture check-out GPS and record final notes.
              </p>
              <button
                type="button"
                onClick={handleOpenEndModal}
                className="w-full sm:w-auto px-5 py-2.5 rounded-lg font-semibold text-xs text-white bg-rose-600 hover:bg-rose-700 active:bg-rose-800 shadow-2xs transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <StopCircle className="w-4 h-4" />
                <span>Complete & End Visit</span>
              </button>
            </div>
          </div>
        </div>
      ) : (
        /* VIEW B: START VISIT WORKFLOW */
        <div className="bg-white rounded-xl border border-slate-200 shadow-2xs p-5 sm:p-6 space-y-5">
          <div className="border-b border-slate-100 pb-3">
            <h3 className="text-base font-semibold text-slate-900 flex items-center gap-2">
              <PlayCircle className="w-4 h-4 text-blue-600" />
              Start New Client Visit
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Workflow: Automatic GPS check-in → Enter customer details → Start.
            </p>
          </div>

          {/* STEP 1: GPS ACQUISITION CARD */}
          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h4 className="font-semibold text-slate-900 text-xs uppercase tracking-wider flex items-center gap-1.5">
                  <Compass className="w-3.5 h-3.5 text-blue-600" />
                  Step 1: Check-in Location Capture (GPS)
                </h4>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Captures device latitude, longitude, and accuracy on check-in.
                </p>
              </div>

              {capturedLocation && (
                <Badge
                  status={capturedLocation.isSimulated ? 'Test Location' : 'Genuine Browser GPS'}
                  variant={capturedLocation.isSimulated ? 'demo' : 'gps'}
                />
              )}
            </div>

            {/* GPS Status Box */}
            {isCapturingGps ? (
              <div className="p-3 rounded-lg bg-blue-50 border border-blue-200 flex items-center gap-2.5 text-xs text-blue-900">
                <RefreshCw className="w-3.5 h-3.5 text-blue-600 animate-spin shrink-0" />
                <span>Requesting browser geolocation permission and acquiring current GPS satellite fix...</span>
              </div>
            ) : capturedLocation ? (
              <div className="p-3 rounded-lg bg-white border border-emerald-200 shadow-2xs space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-emerald-800 flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    GPS Coordinates Locked:
                  </span>
                  <button
                    type="button"
                    onClick={handleRequestBrowserGps}
                    className="text-[11px] text-blue-600 hover:underline font-medium flex items-center gap-1 cursor-pointer"
                  >
                    <RefreshCw className="w-3 h-3" /> Re-check
                  </button>
                </div>
                <div className="font-mono text-xs text-slate-800 font-medium bg-slate-50 p-2 rounded-md border border-slate-100">
                  {formatCoordinates(capturedLocation.latitude, capturedLocation.longitude)}
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-500">
                  <span>Accuracy: ±{capturedLocation.accuracy}m</span>
                  <a
                    href={getGoogleMapsUrl(capturedLocation.latitude, capturedLocation.longitude)}
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium text-blue-600 hover:underline flex items-center gap-1"
                  >
                    Preview in Google Maps <ExternalLink className="w-2.5 h-2.5" />
                  </a>
                </div>
              </div>
            ) : (
              <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 space-y-2.5">
                <div className="flex items-start gap-2 text-xs text-amber-900">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold">GPS Permission Needed or Unavailable</p>
                    <p className="text-[11px] text-amber-800 mt-0.5 leading-relaxed">
                      {gpsError || 'Browser location permission was not granted or device GPS is unavailable.'}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleRequestBrowserGps}
                    className="px-2.5 py-1 rounded-md bg-amber-600 hover:bg-amber-700 text-white font-medium text-xs flex items-center gap-1.5 shadow-2xs cursor-pointer"
                  >
                    <Compass className="w-3.5 h-3.5" /> Try Browser GPS Again
                  </button>
                  {import.meta.env.DEV && (
                    <button
                      type="button"
                      onClick={handleUseSimulatedLocation}
                      className="px-2.5 py-1 rounded-md bg-white border border-amber-300 hover:bg-amber-100/60 text-amber-900 font-medium text-xs shadow-2xs cursor-pointer"
                    >
                      Use Dev Test Coordinates
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* STEP 2: CUSTOMER / SHOP DETAILS FORM */}
          <form onSubmit={handleStartVisitSubmit} className="space-y-4 text-xs">
            <h4 className="font-semibold text-slate-900 text-xs uppercase tracking-wider flex items-center gap-1.5">
              <Building className="w-3.5 h-3.5 text-blue-600" />
              Step 2: Customer / Shop Interaction Details
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block font-medium text-slate-700 mb-1">Customer / Shop Name *</label>
                <input
                  type="text"
                  value={formData.customerName}
                  onChange={(e) => setFormData({ ...formData, customerName: e.target.value })}
                  placeholder="e.g. Shree Balaji Hardware & Electricals"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs focus:outline-hidden focus:border-blue-600 focus:ring-1 focus:ring-blue-600 bg-white"
                />
                {formErrors.customerName && (
                  <p className="text-rose-600 text-[11px] mt-1">{formErrors.customerName}</p>
                )}
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Person Met / Owner Name *</label>
                <input
                  type="text"
                  value={formData.personMet}
                  onChange={(e) => setFormData({ ...formData, personMet: e.target.value })}
                  placeholder="e.g. Mr. Rajesh Agarwal (Proprietor)"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs focus:outline-hidden focus:border-blue-600 focus:ring-1 focus:ring-blue-600 bg-white"
                />
                {formErrors.personMet && (
                  <p className="text-rose-600 text-[11px] mt-1">{formErrors.personMet}</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block font-medium text-slate-700 mb-1">Contact Phone (Optional)</label>
                <input
                  type="tel"
                  value={formData.contactNumber}
                  onChange={(e) => setFormData({ ...formData, contactNumber: e.target.value })}
                  placeholder="+91 98271 XXXXX"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs focus:outline-hidden focus:border-blue-600 focus:ring-1 focus:ring-blue-600 bg-white"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Visit Purpose / Initial Remarks</label>
                <input
                  type="text"
                  value={formData.remarks}
                  onChange={(e) => setFormData({ ...formData, remarks: e.target.value })}
                  placeholder="e.g. New catalog presentation, Diwali stock booking..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs focus:outline-hidden focus:border-blue-600 focus:ring-1 focus:ring-blue-600 bg-white"
                />
              </div>
            </div>

            {/* Submit Button */}
            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                disabled={!capturedLocation}
                className="w-full sm:w-auto px-5 py-2.5 rounded-lg font-semibold text-xs text-white bg-blue-600 hover:bg-blue-700 active:bg-blue-800 shadow-2xs transition-colors flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
              >
                <PlayCircle className="w-4 h-4" />
                <span>Start Visit (Log Check-In GPS)</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* END VISIT MODAL WORKFLOW */}
      <Modal isOpen={isEndModalOpen} onClose={() => setIsEndModalOpen(false)} title="Complete & End Field Visit" maxWidth="max-w-lg">
        <form onSubmit={handleConfirmEndVisit} className="space-y-4 text-xs">
          <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
            <h4 className="font-semibold text-slate-900 text-xs">{activeVisit?.customerName}</h4>
            <p className="text-slate-500 text-xs mt-0.5">Person Met: {activeVisit?.personMet}</p>
          </div>

          {/* Checkout GPS */}
          <div className="p-3 rounded-lg border border-slate-200 bg-white space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-800 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-emerald-600" />
                Check-Out GPS Verification
              </span>
              {endCapturedLocation && (
                <Badge
                  status={endCapturedLocation.isSimulated ? 'Test GPS' : 'Browser GPS'}
                  variant={endCapturedLocation.isSimulated ? 'demo' : 'gps'}
                />
              )}
            </div>

            {isEndingGpsLoading ? (
              <p className="text-slate-500 italic">Acquiring checkout GPS position...</p>
            ) : endCapturedLocation ? (
              <div className="font-mono text-xs text-slate-700 bg-slate-50 p-2 rounded-md border border-slate-100">
                {endCapturedLocation.latitude.toFixed(6)}, {endCapturedLocation.longitude.toFixed(6)}
              </div>
            ) : (
              <p className="text-amber-700 text-[11px]">
                Device GPS was unavailable at check-out. Visit completion will be recorded with missing check-out coordinates.
              </p>
            )}
          </div>

          {/* Final Feedback / Remarks */}
          <div>
            <label className="block font-medium text-slate-700 mb-1">
              Final Visit Feedback & Remarks *
            </label>
            <textarea
              rows={3}
              value={endRemarks}
              onChange={(e) => setEndRemarks(e.target.value)}
              placeholder="e.g. Client meeting completed. Discussed requirements and followed up on deliverables."
              className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-hidden focus:border-blue-600 focus:ring-1 focus:ring-blue-600 bg-white text-xs"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setIsEndModalOpen(false)}
              className="px-3.5 py-2 rounded-lg text-slate-600 hover:bg-slate-100 font-medium text-xs cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg font-semibold text-xs text-white bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 shadow-2xs transition-colors cursor-pointer"
            >
              Confirm & Save Completed Visit
            </button>
          </div>
        </form>
      </Modal>

      {/* SUCCESS SUMMARY RECEIPT MODAL */}
      <Modal
        isOpen={!!completedSummary}
        onClose={() => setCompletedSummary(null)}
        title="Visit Completed Successfully!"
        maxWidth="max-w-md"
      >
        {completedSummary && (
          <div className="space-y-4 text-xs text-center">
            <div className="w-14 h-14 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto shadow-inner">
              <CheckCircle2 className="w-8 h-8" />
            </div>

            <div>
              <h3 className="text-lg font-black text-slate-900">{completedSummary.customerName}</h3>
              <p className="text-slate-500 mt-0.5">Person Met: {completedSummary.personMet}</p>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5 text-left">
              <div className="flex justify-between">
                <span className="text-slate-500">Check-In Time:</span>
                <span className="font-bold text-slate-800">{completedSummary.startTime}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Check-Out Time:</span>
                <span className="font-bold text-slate-800">{completedSummary.endTime}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Status:</span>
                <span className="font-bold text-emerald-700">Completed & Verified (GPS Logged)</span>
              </div>
            </div>

            <button
              onClick={() => {
                setCompletedSummary(null);
                navigate('/employee/visits');
              }}
              className="w-full py-3 rounded-xl font-bold text-white bg-[#102B5C] hover:bg-blue-900 shadow-md cursor-pointer"
            >
              View My Visits History
            </button>
          </div>
        )}
      </Modal>
    </div>
  );
}
