import React, { useState } from 'react';
import {
    Calendar,
    Building2,
    Users,
    TrendingUp,
    Shield,
    CheckCircle2,
    Sparkles,
    Lock,
    ArrowRight,
    ArrowLeft,
    Clock,
    Globe,
    ShieldCheck,
    Check
} from 'lucide-react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Textarea } from '../components/ui/textarea';
import { Label } from '../components/ui/label';
import { submitToSheet } from '../../lib/sheets';
import { trackEvent } from '../../lib/analytics';
import { FormSuccessModal, validateBusinessEmail, validatePhone, FormErrorBanner, HoneypotField } from '../components/forms/FormFeedback';

export default function BookConsultation() {
    React.useEffect(() => {
        window.scrollTo(0, 0);
        trackEvent({ eventName: 'PAGE_VIEW_BOOK_CONSULTATION', category: 'CONVERSION' });
    }, []);

    const [formData, setFormData] = useState({
        firstName: '',
        lastName: '',
        email: '',
        phone: '',
        company: '',
        jobTitle: '',
        revenue: '$10M - $50M ARR',
        interest: 'AI Revenue Engine & Autonomous SDR',
        message: '',
        date: '',
        time: 'Morning (9:00 AM - 12:00 PM EST)',
        consent_given: false
    });

    const [currentStep, setCurrentStep] = useState<1 | 2>(1);
    const [step1Error, setStep1Error] = useState<string | null>(null);
    const [emailError, setEmailError] = useState<string | null>(null);
    const [phoneError, setPhoneError] = useState<string | null>(null);
    const [submitError, setSubmitError] = useState<string | null>(null);
    const [honeypot, setHoneypot] = useState('');
    const [submitted, setSubmitted] = useState(false);
    const [submissionId, setSubmissionId] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [lastSubmittedData, setLastSubmittedData] = useState<{ name: string; email: string }>({ name: '', email: '' });

    const handleReset = () => {
        setSubmitted(false);
        setSubmissionId('');
        setEmailError(null);
        setPhoneError(null);
        setSubmitError(null);
        setStep1Error(null);
        setCurrentStep(1);
    };

    const handleStep1Next = (e: React.MouseEvent) => {
        e.preventDefault();
        setStep1Error(null);
        setEmailError(null);

        if (!formData.firstName.trim()) {
            setStep1Error('Please enter your first name.');
            return;
        }
        if (!formData.lastName.trim()) {
            setStep1Error('Please enter your last name.');
            return;
        }
        const emailVal = validateBusinessEmail(formData.email);
        if (!emailVal.valid) {
            setEmailError(emailVal.message || 'Please provide a valid corporate work email.');
            return;
        }
        if (!formData.company.trim()) {
            setStep1Error('Please enter your company name.');
            return;
        }

        trackEvent({ eventName: 'BOOKING_STEP_1_COMPLETE', category: 'CONVERSION', label: formData.company });
        setCurrentStep(2);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (isSubmitting) return;
        if (honeypot) return; // silently drop bot submissions
        setEmailError(null);
        setPhoneError(null);
        setSubmitError(null);

        const emailVal = validateBusinessEmail(formData.email);
        if (!emailVal.valid) {
            setEmailError(emailVal.message || 'Invalid email');
            return;
        }

        const phoneVal = validatePhone(formData.phone);
        if (!phoneVal.valid) {
            setPhoneError(phoneVal.message || 'Invalid phone number');
            return;
        }

        if (!formData.consent_given) {
            setSubmitError('Explicit affirmative consent is required to schedule this consultation.');
            return;
        }

        setIsSubmitting(true);
        trackEvent({ eventName: 'FORM_SUBMIT_START', category: 'LEAD', label: 'Book Consultation' });

        const submittedName = `${formData.firstName} ${formData.lastName}`.trim();
        const submittedEmail = formData.email;

        try {
            const res = await submitToSheet('Book for Consultation', {
                formName: 'Executive Consultation Booking',
                firstName: formData.firstName,
                lastName: formData.lastName,
                email: formData.email,
                phone: formData.phone,
                company: formData.company,
                designation: formData.jobTitle,
                revenue: formData.revenue,
                interest: formData.interest,
                message: formData.message,
                preferredDate: formData.date,
                preferredTime: formData.time,
                consent_given: true,
                source: 'Book Consultation Page'
            });

            setLastSubmittedData({
                name: submittedName,
                email: submittedEmail
            });
            setSubmissionId(res.submissionId);
            setSubmitted(true);
            trackEvent({ eventName: 'FORM_SUBMIT_SUCCESS', category: 'LEAD', label: res.submissionId });

            // Clear form inputs immediately so stale data is never shown
            setFormData({
                firstName: '',
                lastName: '',
                email: '',
                phone: '',
                company: '',
                jobTitle: '',
                revenue: '$10M - $50M ARR',
                interest: 'AI Revenue Engine & Autonomous SDR',
                message: '',
                date: '',
                time: 'Morning (9:00 AM - 12:00 PM EST)',
                consent: true
            });
        } catch (error: any) {
            console.error("Error submitting form:", error);
            setSubmitError("We couldn't reach our scheduling system just now. Please try again in a moment, or email us directly.");
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });
    };

    return (
        <div className="pt-24 lg:pt-32 pb-20 min-h-screen bg-slate-50 text-slate-900 relative overflow-hidden">
            {/* Ambient Enterprise Grid & Radial Accents */}
            <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-blue-600/5 rounded-full blur-[120px] pointer-events-none" />
            <div className="absolute bottom-0 left-0 w-[600px] h-[600px] bg-indigo-600/5 rounded-full blur-[120px] pointer-events-none" />

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
                <div className="flex flex-col lg:flex-row gap-12 lg:gap-16 items-start">

                    {/* Left Column: Strategic Positioning */}
                    <div className="lg:w-1/2 space-y-8">
                        <div>
                            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-50 text-blue-700 font-bold text-xs uppercase tracking-wider mb-4 border border-blue-100 shadow-sm">
                                <Calendar className="w-3.5 h-3.5" />
                                Executive Architecture Briefing
                            </span>
                            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-slate-900 tracking-tight leading-[1.08] mb-6">
                                Architect Your <br />
                                <span className="bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 bg-clip-text text-transparent">
                                    AI Revenue Engine
                                </span>
                            </h1>
                            <p className="text-lg text-slate-600 leading-relaxed font-normal">
                                Schedule a 1-on-1 strategy session with our Enterprise AI Architects to map your revenue leaks, audit intent signals, and evaluate automated growth models.
                            </p>
                        </div>

                        {/* Value Metric Pillars */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-sm">
                                <div className="text-2xl font-bold text-slate-900 font-mono text-blue-600 mb-1">45-Minute</div>
                                <div className="text-sm font-bold text-slate-800">Deep Architecture Review</div>
                                <div className="text-xs text-slate-500 mt-1">Full audit of tech stack, pipeline velocity, and conversion blockers.</div>
                            </div>
                            <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-sm">
                                <div className="text-2xl font-bold text-slate-900 font-mono text-emerald-600 mb-1">Tailored</div>
                                <div className="text-sm font-bold text-slate-800">Custom Implementation Blueprint</div>
                                <div className="text-xs text-slate-500 mt-1">Receive concrete projections on CAC reduction and speed to ARR.</div>
                            </div>
                        </div>

                        {/* Trust Badges */}
                        <div className="p-6 rounded-2xl bg-slate-900 text-white shadow-xl">
                            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-blue-400 mb-3">
                                <Shield className="w-4 h-4" />
                                Enterprise Engagement Guarantee
                            </div>
                            <ul className="space-y-2.5 text-xs text-slate-300">
                                <li className="flex items-center gap-2">
                                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                                    Zero-pressure technical evaluation with Principal Consultants
                                </li>
                                <li className="flex items-center gap-2">
                                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                                    Mutual NDA and strict enterprise data confidentiality
                                </li>
                                <li className="flex items-center gap-2">
                                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                                    Compatible with Salesforce, HubSpot, Snowflake, and BigQuery
                                </li>
                            </ul>
                        </div>
                    </div>

                    {/* Right Column: Standardized Enterprise Booking Form */}
                    <div className="lg:w-1/2 w-full">
                        <div className="p-8 sm:p-10 rounded-3xl bg-white border border-slate-200/90 shadow-2xl shadow-slate-900/5 relative">
                            {submitted ? (
                                <div className="text-center py-8 space-y-6 animate-fade-in-up">
                                    <div className="w-16 h-16 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto border border-emerald-100 shadow-sm">
                                        <CheckCircle2 className="w-8 h-8" />
                                    </div>
                                    <div className="space-y-2">
                                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                            Request Successfully Registered
                                        </span>
                                        <h3 className="text-2xl font-bold text-slate-900">Consultation Confirmed</h3>
                                        <p className="text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
                                            Thank you, <span className="font-semibold text-slate-900">{lastSubmittedData.name || 'Executive'}</span>. Your strategic consultation request has been routed to our enterprise sector team.
                                        </p>
                                    </div>

                                    {submissionId && (
                                        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-left max-w-sm mx-auto space-y-1">
                                            <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Tracking Reference ID</div>
                                            <div className="font-mono text-sm font-extrabold text-blue-600">{submissionId}</div>
                                            {lastSubmittedData.email && (
                                                <div className="text-xs text-slate-500 pt-1">
                                                    Confirmation sent to: <span className="font-semibold text-slate-700">{lastSubmittedData.email}</span>
                                                </div>
                                            )}
                                        </div>
                                    )}

                                    <div className="pt-2 flex flex-col sm:flex-row gap-3 justify-center">
                                        <Button
                                            type="button"
                                            onClick={handleReset}
                                            variant="outline"
                                            className="px-6 py-2.5 rounded-xl border-slate-300 text-slate-700 hover:bg-slate-50 font-semibold text-xs"
                                        >
                                            Submit Another Request
                                        </Button>
                                    </div>

                                    <div className="flex items-center justify-center gap-2 text-[11px] text-slate-400 pt-2">
                                        <Lock className="w-3.5 h-3.5 text-slate-400" />
                                        <span>Enterprise SLA: A Principal Architect will connect within 2 hours</span>
                                    </div>
                                </div>
                            ) : (
                                <>
                                    {/* Header & Progressive Disclosure Indicator */}
                                    <div className="mb-6 border-b border-slate-100 pb-5">
                                        <div className="flex items-center justify-between gap-4 mb-3">
                                            <h3 className="text-xl sm:text-2xl font-bold text-slate-900">
                                                {currentStep === 1 ? 'Step 1: Executive Profile' : 'Step 2: Revenue Scoping'}
                                            </h3>
                                            <span className="text-xs font-bold text-blue-600 bg-blue-50 px-2.5 py-1 rounded-full border border-blue-100">
                                                Step {currentStep} of 2
                                            </span>
                                        </div>
                                        <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                                            <div 
                                                className="bg-gradient-to-r from-blue-600 to-indigo-600 h-1.5 rounded-full transition-all duration-300" 
                                                style={{ width: currentStep === 1 ? '50%' : '100%' }}
                                            />
                                        </div>
                                        <p className="text-xs text-slate-500 mt-2">
                                            {currentStep === 1 
                                                ? 'Start with your corporate contact details to route to the appropriate practice.'
                                                : 'Define your revenue targets and current bottlenecks for our Principal Architects.'}
                                        </p>
                                    </div>

                                    {step1Error && (
                                        <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
                                            {step1Error}
                                        </div>
                                    )}

                                    <form onSubmit={handleSubmit} className="space-y-4">
                                        {/* STEP 1: Executive Information */}
                                        {currentStep === 1 && (
                                            <div className="space-y-4">
                                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                                    <div>
                                                        <Label className="text-xs font-bold text-slate-700">First Name *</Label>
                                                        <Input
                                                            required
                                                            name="firstName"
                                                            value={formData.firstName}
                                                            onChange={handleChange}
                                                            placeholder="Sarah"
                                                            className="mt-1 h-11 rounded-xl bg-slate-50/70 border-slate-200"
                                                        />
                                                    </div>
                                                    <div>
                                                        <Label className="text-xs font-bold text-slate-700">Last Name *</Label>
                                                        <Input
                                                            required
                                                            name="lastName"
                                                            value={formData.lastName}
                                                            onChange={handleChange}
                                                            placeholder="Jenkins"
                                                            className="mt-1 h-11 rounded-xl bg-slate-50/70 border-slate-200"
                                                        />
                                                    </div>
                                                </div>

                                                <div>
                                                    <Label className="text-xs font-bold text-slate-700">Corporate Work Email *</Label>
                                                    <Input
                                                        required
                                                        type="email"
                                                        name="email"
                                                        value={formData.email}
                                                        onChange={handleChange}
                                                        placeholder="sarah@enterprise.com"
                                                        className="mt-1 h-11 rounded-xl bg-slate-50/70 border-slate-200"
                                                    />
                                                    {emailError && (
                                                        <p className="text-[11px] text-red-600 font-semibold mt-1">{emailError}</p>
                                                    )}
                                                </div>

                                                <div>
                                                    <Label className="text-xs font-bold text-slate-700">Company Name *</Label>
                                                    <Input
                                                        required
                                                        name="company"
                                                        value={formData.company}
                                                        onChange={handleChange}
                                                        placeholder="Acme Global Inc."
                                                        className="mt-1 h-11 rounded-xl bg-slate-50/70 border-slate-200"
                                                    />
                                                </div>

                                                <div className="pt-2">
                                                    <Button
                                                        type="button"
                                                        onClick={handleStep1Next}
                                                        className="w-full py-3.5 h-12 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-lg shadow-blue-600/25 transition-all flex items-center justify-center gap-2 group cursor-pointer"
                                                    >
                                                        <span>Continue to Revenue Scoping</span>
                                                        <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                                                    </Button>
                                                </div>
                                            </div>
                                        )}

                                        {/* STEP 2: Revenue Scoping & Submission */}
                                        {currentStep === 2 && (
                                            <div className="space-y-4">
                                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                                    <div>
                                                        <Label className="text-xs font-bold text-slate-700">Designation / Title *</Label>
                                                        <Input
                                                            required
                                                            name="jobTitle"
                                                            value={formData.jobTitle}
                                                            onChange={handleChange}
                                                            placeholder="Chief Revenue Officer / VP"
                                                            className="mt-1 h-11 rounded-xl bg-slate-50/70 border-slate-200"
                                                        />
                                                    </div>
                                                    <div>
                                                        <Label className="text-xs font-bold text-slate-700">Phone Number *</Label>
                                                        <Input
                                                            required
                                                            type="tel"
                                                            name="phone"
                                                            value={formData.phone}
                                                            onChange={handleChange}
                                                            placeholder="+1 (555) 000-0000"
                                                            className="mt-1 h-11 rounded-xl bg-slate-50/70 border-slate-200"
                                                        />
                                                        {phoneError && (
                                                            <p className="text-[11px] text-red-600 font-semibold mt-1">{phoneError}</p>
                                                        )}
                                                    </div>
                                                </div>

                                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                                    <div>
                                                        <Label className="text-xs font-bold text-slate-700">Annual Revenue Stage</Label>
                                                        <select
                                                            name="revenue"
                                                            value={formData.revenue}
                                                            onChange={handleChange}
                                                            className="w-full mt-1 h-11 px-3 rounded-xl bg-slate-50/70 border border-slate-200 text-xs font-semibold text-slate-800 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                                                        >
                                                            <option value="Under $5M ARR">Under $5M ARR</option>
                                                            <option value="$5M - $20M ARR">$5M - $20M ARR</option>
                                                            <option value="$20M - $100M ARR">$20M - $100M ARR</option>
                                                            <option value="$100M+ Enterprise">$100M+ Enterprise</option>
                                                        </select>
                                                    </div>
                                                    <div>
                                                        <Label className="text-xs font-bold text-slate-700">Primary Strategic Focus</Label>
                                                        <select
                                                            name="interest"
                                                            value={formData.interest}
                                                            onChange={handleChange}
                                                            className="w-full mt-1 h-11 px-3 rounded-xl bg-slate-50/70 border border-slate-200 text-xs font-semibold text-slate-800 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                                                        >
                                                            <option value="AI Revenue Engine & Autonomous SDR">AI Revenue Engine & Autonomous SDR</option>
                                                            <option value="Intent Demand Discovery">Intent Demand Discovery</option>
                                                            <option value="Hidden Revenue & Leak Capture">Hidden Revenue & Leak Capture</option>
                                                            <option value="Brand & Reputation Acceleration">Brand & Reputation Acceleration</option>
                                                            <option value="B2B / Web3 Enterprise Scale">B2B / Web3 Enterprise Scale</option>
                                                        </select>
                                                    </div>
                                                </div>

                                                <div>
                                                    <Label className="text-xs font-bold text-slate-700">Specific Architecture Goals or Requirements</Label>
                                                    <Textarea
                                                        name="message"
                                                        rows={2}
                                                        value={formData.message}
                                                        onChange={handleChange}
                                                        placeholder="Outline your primary growth bottleneck, existing stack, or target timeline..."
                                                        className="mt-1 rounded-xl bg-slate-50/70 border-slate-200 text-xs leading-relaxed"
                                                    />
                                                </div>

                                                <HoneypotField value={honeypot} onChange={setHoneypot} />

                                                {/* Explicit Affirmative Consent Checkbox */}
                                                <div className="flex items-start gap-2.5 pt-1">
                                                    <input
                                                        type="checkbox"
                                                        id="consultationConsent"
                                                        name="consent_given"
                                                        checked={formData.consent_given}
                                                        onChange={(e) => setFormData(prev => ({ ...prev, consent_given: e.target.checked }))}
                                                        required
                                                        className="mt-1 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                                                    />
                                                    <label htmlFor="consultationConsent" className="text-xs text-slate-600 leading-relaxed cursor-pointer select-none">
                                                        I explicitly consent to ProfitMachines processing my business details to schedule and conduct this executive revenue consultation. *
                                                    </label>
                                                </div>

                                                {submitError && (
                                                    <FormErrorBanner message={submitError} onDismiss={() => setSubmitError(null)} />
                                                )}

                                                <div className="pt-2 flex flex-col sm:flex-row gap-3">
                                                    <Button
                                                        type="button"
                                                        onClick={() => setCurrentStep(1)}
                                                        variant="outline"
                                                        className="w-full sm:w-auto px-5 py-3.5 h-12 border-slate-300 text-slate-700 hover:bg-slate-50 font-bold rounded-xl flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                                                    >
                                                        <ArrowLeft className="w-4 h-4" />
                                                        <span>Back</span>
                                                    </Button>

                                                    <Button
                                                        type="submit"
                                                        disabled={isSubmitting}
                                                        className="flex-1 py-3.5 h-12 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-lg shadow-blue-600/25 transition-all flex items-center justify-center gap-2 group cursor-pointer"
                                                    >
                                                        {isSubmitting ? (
                                                            <div className="flex items-center gap-2">
                                                                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                                                <span>Routing to Sector Practice...</span>
                                                            </div>
                                                        ) : (
                                                            <>
                                                                <span>Confirm Consultation Request</span>
                                                                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                                                            </>
                                                        )}
                                                    </Button>
                                                </div>
                                            </div>
                                        )}

                                        {/* Micro-Trust Badges Strip */}
                                        <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 font-medium">
                                            <span className="flex items-center gap-1">
                                                <Lock className="w-3.5 h-3.5 text-slate-400" />
                                                256-Bit Encrypted
                                            </span>
                                            <span className="flex items-center gap-1">
                                                <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                                                Mutual NDA Protected
                                            </span>
                                            <span className="flex items-center gap-1">
                                                <Clock className="w-3.5 h-3.5 text-blue-500" />
                                                2-Hour Response SLA
                                            </span>
                                        </div>
                                    </form>
                                </>
                            )}
                        </div>
                    </div>

                </div>
            </div>

            {/* Success Reference Confirmation Modal */}
            <FormSuccessModal
                isOpen={submitted}
                onClose={handleReset}
                submissionId={submissionId}
                email={lastSubmittedData.email}
                title="Consultation Request Logged"
                message="Your consultation request has been registered in the ProfitMachines executive queue. A Principal AI Strategist has been assigned and will connect with your scheduling link."
            />
        </div>
    );
}
