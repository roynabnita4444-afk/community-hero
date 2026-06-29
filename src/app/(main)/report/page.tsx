'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { Camera, MapPin, Upload, CheckCircle, AlertTriangle, Trash2, ShieldAlert, Sparkles } from 'lucide-react';
import type { IssueAIAnalysis } from '@/lib/gemini';

export default function ReportPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Form State
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [location, setLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [address, setAddress] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [aiResult, setAiResult] = useState<IssueAIAnalysis | null>(null);

  // Geolocation Warning State
  const [geoError, setGeoError] = useState<string | null>(null);

  // Request location on mount
  useEffect(() => {
    requestLocation();
  }, []);

  const requestLocation = () => {
    if (!navigator.geolocation) {
      setGeoError('Geolocation is not supported by your browser');
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocation({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        });
        setGeoError(null);
      },
      (error) => {
        console.error('Error getting location:', error);
        setGeoError('Location access denied — please enable or pick coordinates');
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  // Image Upload Handling
  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Check size limit: 10MB
    const MAX_SIZE = 10 * 1024 * 1024;
    if (file.size > MAX_SIZE) {
      toast.error('Image size exceeds 10 MB limit');
      return;
    }

    setImageFile(file);

    // Create object URL for preview
    const previewUrl = URL.createObjectURL(file);
    setImagePreview(previewUrl);
  };

  const handleRemoveImage = () => {
    setImageFile(null);
    if (imagePreview) {
      URL.revokeObjectURL(imagePreview);
      setImagePreview(null);
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Cleanup object URLs on unmount
  useEffect(() => {
    return () => {
      if (imagePreview) {
        URL.revokeObjectURL(imagePreview);
      }
    };
  }, [imagePreview]);

  // Form Submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!imageFile) {
      toast.error('Please upload an image');
      return;
    }
    if (!location) {
      toast.error('Location is required. Please enable geolocation');
      return;
    }

    setIsSubmitting(true);

    try {
      const formData = new FormData();
      formData.append('image', imageFile);

      const meta = {
        lat: location.lat,
        lng: location.lng,
        address: address.trim() || undefined,
        description: description.trim() || undefined,
      };

      formData.append('meta', JSON.stringify(meta));

      const response = await fetch('/api/report', {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to submit report');
      }

      toast.success('Issue reported! +10 points 🎉');

      // The returned object has { issue: { ai_analysis: IssueAIAnalysis } }
      const aiAnalysis = data.issue?.ai_analysis as IssueAIAnalysis;
      if (aiAnalysis) {
        setAiResult(aiAnalysis);
      }

      // Redirect to home after 3 seconds
      setTimeout(() => {
        router.push('/');
        router.refresh();
      }, 3000);
    } catch (err: any) {
      console.error(err);
      toast.error(err.message || 'An unexpected error occurred');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-8">
      {/* Header */}
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900">Report an Issue</h1>
          <p className="text-gray-500 text-sm mt-1">
            Spot a community concern? Document it below for vision AI analysis and response.
          </p>
        </div>
      </div>

      {/* Geolocation Warning Banner */}
      {geoError && (
        <div className="mb-6 flex items-center gap-3 bg-amber-50 border border-amber-200 rounded-xl p-4 text-amber-800">
          <AlertTriangle className="w-5 h-5 shrink-0 text-amber-600" />
          <div className="flex-1 text-sm font-medium">
            {geoError}
          </div>
          <button 
            onClick={requestLocation}
            className="text-xs bg-amber-100 hover:bg-amber-200 text-amber-900 font-bold px-3 py-1.5 rounded-lg transition"
          >
            Retry
          </button>
        </div>
      )}

      {/* AI Analysis Results Overlay/Card (Shown after successful submission) */}
      {aiResult ? (
        <div className="bg-white border border-emerald-100 rounded-3xl shadow-xl p-6 sm:p-8 flex flex-col gap-6 animate-fade-in">
          <div className="flex items-center gap-3 text-emerald-700">
            <div className="w-10 h-10 rounded-full bg-emerald-50 flex items-center justify-center">
              <CheckCircle className="w-6 h-6 text-emerald-600" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-gray-900">Submission Successful!</h2>
              <p className="text-xs text-gray-500">Redirecting to feed in 3 seconds...</p>
            </div>
          </div>

          <div className="border-t border-gray-100 pt-5 flex flex-col gap-4">
            <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-brand" />
              AI Analysis Result
            </h3>
            
            <div className="bg-slate-50 rounded-2xl p-5 border border-slate-100">
              <div className="flex justify-between items-start gap-4 mb-3">
                <span className="px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider bg-brand/10 text-brand border border-brand/20">
                  {aiResult.category.replace('_', ' ')}
                </span>
                <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider border ${
                  aiResult.severity === 'critical' ? 'bg-red-50 text-red-700 border-red-200' :
                  aiResult.severity === 'high' ? 'bg-orange-50 text-orange-700 border-orange-200' :
                  aiResult.severity === 'medium' ? 'bg-yellow-50 text-yellow-700 border-yellow-200' :
                  'bg-blue-50 text-blue-700 border-blue-200'
                }`}>
                  Severity: {aiResult.severity}
                </span>
              </div>

              <h4 className="text-lg font-bold text-gray-900 mb-1">{aiResult.title}</h4>
              <p className="text-sm text-gray-600 leading-relaxed mb-4">{aiResult.description}</p>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs pt-3 border-t border-gray-200/60">
                <div>
                  <span className="text-gray-400 block font-medium">Confidence Score</span>
                  <span className="font-bold text-gray-700 text-sm">{(aiResult.confidence * 100).toFixed(0)}%</span>
                </div>
                <div>
                  <span className="text-gray-400 block font-medium">Safety Risk</span>
                  <span className={`font-bold text-sm ${aiResult.safety_risk ? 'text-red-600 flex items-center gap-1' : 'text-gray-700'}`}>
                    {aiResult.safety_risk ? <ShieldAlert className="w-3.5 h-3.5" /> : null}
                    {aiResult.safety_risk ? 'Yes' : 'No'}
                  </span>
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <span className="text-gray-400 block font-medium">Impact Estimate</span>
                  <span className="font-bold text-gray-700 text-sm truncate block" title={aiResult.estimated_affected_people}>
                    {aiResult.estimated_affected_people}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* Form Card */
        <form onSubmit={handleSubmit} className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6 sm:p-8 flex flex-col gap-6">
          
          {/* Progress Bar & Submission State */}
          {isSubmitting && (
            <div className="flex flex-col gap-3 py-6 items-center justify-center bg-slate-50 border border-slate-100 rounded-2xl animate-pulse">
              <Sparkles className="w-8 h-8 text-brand animate-spin" />
              <span className="text-sm font-semibold text-gray-700">Analyzing image with AI...</span>
              <div className="w-3/4 bg-gray-200 rounded-full h-2.5 overflow-hidden">
                <div className="bg-brand h-2.5 rounded-full animate-progress" style={{ width: '40%' }}></div>
              </div>
            </div>
          )}

          <fieldset disabled={isSubmitting} className="flex flex-col gap-6">
            {/* 1. Photo Section */}
            <section className="flex flex-col gap-3">
              <label className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                <Camera className="w-4 h-4 text-brand" />
                Upload Photo <span className="text-red-500">*</span>
              </label>

              {imagePreview ? (
                <div className="relative w-[300px] h-[300px] rounded-2xl overflow-hidden border border-gray-200 shadow-sm group mx-auto">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={imagePreview}
                    alt="Preview upload"
                    className="w-full h-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={handleRemoveImage}
                    className="absolute top-3 right-3 bg-red-600 text-white p-2 rounded-xl hover:bg-red-700 shadow transition-colors flex items-center gap-1 text-xs font-semibold"
                  >
                    <Trash2 className="w-4 h-4" />
                    Remove
                  </button>
                </div>
              ) : (
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="border-2 border-dashed border-gray-200 hover:border-brand/40 hover:bg-brand/5 rounded-2xl h-56 flex flex-col items-center justify-center gap-2 text-gray-400 transition cursor-pointer"
                >
                  <Upload className="w-10 h-10 opacity-40 text-gray-400" />
                  <span className="text-sm font-semibold text-gray-700">Take a photo or upload file</span>
                  <span className="text-xs text-gray-400">Supports JPG, PNG, WebP · Max 10 MB</span>
                </div>
              )}

              <input
                ref={fileInputRef}
                id="report-image-input"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                capture="environment"
                onChange={handleImageChange}
                className="hidden"
              />
            </section>

            {/* 2. Address Input */}
            <section className="flex flex-col gap-2">
              <label htmlFor="report-address" className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                <MapPin className="w-4 h-4 text-brand" />
                Address/Location Description
              </label>
              <input
                id="report-address"
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="e.g. 5th Ave corner 23rd St, in front of Central Bakery"
                className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand focus:border-transparent transition"
              />
            </section>

            {/* 3. Description Input */}
            <section className="flex flex-col gap-2">
              <div className="flex justify-between items-center">
                <label htmlFor="report-description" className="text-sm font-semibold text-gray-700">
                  Additional Details (Optional)
                </label>
                <span className="text-xs text-gray-400 font-medium">
                  {description.length} / 2000
                </span>
              </div>
              <textarea
                id="report-description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                maxLength={2000}
                placeholder="Describe any specifics you think would help the resolution team..."
                rows={4}
                className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand focus:border-transparent transition resize-none"
              />
            </section>

            {/* 4. Geolocation Coordinate Info */}
            <section className="bg-slate-50 border border-slate-100 rounded-2xl p-4 flex items-center gap-3 text-xs text-gray-500">
              <MapPin className="w-4 h-4 text-brand shrink-0" />
              <div className="flex-1">
                <span className="font-bold text-gray-700 block mb-0.5">Capture Location</span>
                {location ? (
                  <span className="font-mono text-gray-600 block">
                    Latitude: {location.lat.toFixed(6)}, Longitude: {location.lng.toFixed(6)}
                  </span>
                ) : (
                  <span className="text-amber-600 font-medium block">
                    Retrieving GPS coordinates...
                  </span>
                )}
              </div>
            </section>

            {/* 5. Submit Button */}
            <button
              id="report-submit-btn"
              type="submit"
              disabled={!imageFile || !location || isSubmitting}
              className="w-full flex items-center justify-center gap-2 py-3.5 bg-brand hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold rounded-xl transition shadow-lg shadow-brand/20"
            >
              <Sparkles className="w-4.5 h-4.5" />
              Submit Report for AI Verification
            </button>
          </fieldset>
        </form>
      )}
    </div>
  );
}
