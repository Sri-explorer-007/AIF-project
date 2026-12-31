export interface UserProfile {
  id: number;
  uid: string;
  email: string;
  fullName: string;
  phone: string | null;
  photoUrl: string | null;
  qrToken: string;
  category: string;
  department: string | null;
  academicYear: string | null;
  registerNumber: string | null;
  employeeId: string | null;
  designation: string | null;
  college: string | null;
  organization: string | null;
  linkedinUrl?: string | null;
  portfolioUrl?: string | null;
  companyWebsiteUrl?: string | null;
  githubUrl?: string | null;
  otherLinks?: string | null;
  showSocialLinks?: boolean;
  status: string;
  roles: string[];
  mustChangePassword?: boolean;
  createdAt?: string;
}

export interface Facility {
  id: number;
  name: string;
  category: string;
  location: string;
  capacity: number;
  description: string;
  hourlyRate: string;
  imageUrl: string | null;
  isAvailable: boolean;
  isPublic: boolean;
}

export interface Startup {
  id: number;
  founderUserId: number | null;
  name: string;
  logoUrl: string | null;
  domain: string;
  stage: string;
  teamSize: number;
  registrationStatus: string | null;
  location: string | null;
  website: string | null;
  linkedinUrl?: string | null;
  founderLinkedinUrl?: string | null;
  founderWebsiteUrl?: string | null;
  cohortType?: string;
  sortOrder?: number;
  description: string;
  productDetails: string | null;
  achievements: string | null;
  tenureMonths: number | null;
  incubationYear: number | null;
  founderNames: string | null;
  isFeatured: boolean;
  approvalStatus: string;
  isActive: boolean;
  isPublic: boolean;
  createdAt?: string;
}

export interface Mentor {
  id: number;
  userId: number | null;
  name: string;
  email?: string | null;
  phone?: string | null;
  organization: string;
  designation: string;
  experienceYears: number | null;
  expertise: string;
  specialization: string | null;
  availability: string | null;
  bio: string | null;
  photoUrl: string | null;
  isActive?: boolean;
  isPublic: boolean;
}

export interface MeetingItem {
  id: number;
  title: string;
  meetingType: string;
  applicationId?: number | null;
  applicationCode?: string | null;
  startupId?: number | null;
  startupName?: string | null;
  applicantUserId?: number | null;
  applicantName?: string | null;
  evaluatorUserId?: number | null;
  evaluatorName?: string | null;
  mentorId?: number | null;
  mentorName?: string | null;
  scheduledAt: string;
  venue: string | null;
  onlineLink: string | null;
  agenda: string;
  notes: string | null;
  outcomes: string | null;
  status: string;
  createdAt?: string;
}

export interface VisitorQrConfig {
  id: number;
  qrCodeToken: string;
  label: string;
  isActive: boolean;
  updatedAt?: string;
}

export type CanonicalRole = 'admin' | 'incubator' | 'evaluator' | 'mentor' | 'visitor';

export const CANONICAL_ROLE_LABELS: Record<CanonicalRole, string> = {
  admin: 'Admin',
  incubator: 'Incubator',
  evaluator: 'Evaluator',
  mentor: 'Mentor',
  visitor: 'Visitor',
};

export const ADMIN_ROLE_LIST_REF = [
  'admin',
  'super_admin',
  'director',
  'incubation_manager',
  'incubation_associate',
  'office_staff',
];

export const EVALUATOR_ROLE_LIST = ['evaluator', 'committee_member'];

export function getCanonicalRole(roles: string[]): CanonicalRole {
  if (roles.some((r) => ADMIN_ROLE_LIST_REF.includes(r))) return 'admin';
  if (roles.some((r) => EVALUATOR_ROLE_LIST.includes(r))) return 'evaluator';
  if (roles.includes('mentor')) return 'mentor';
  if (roles.includes('visitor') && !roles.some((r) => ['incubator', 'startup_founder', 'existing_company', 'student', 'agni_student', 'other_college_student', 'innovator', 'faculty', 'staff', 'industry_partner'].includes(r))) {
    return 'visitor';
  }
  return 'incubator';
}

export interface IndustryPartner {
  id: number;
  organizationName: string;
  representativeName: string | null;
  designation: string | null;
  email: string | null;
  phone: string | null;
  sector: string;
  partnershipType: string;
  description: string | null;
  isPublic: boolean;
}

export interface EventItem {
  id: number;
  title: string;
  category: string;
  description: string;
  eventDate: string;
  eventTime: string;
  venue: string;
  onlineLink?: string | null;
  capacity: number;
  registrationOpenDate?: string | null;
  registrationCloseDate?: string | null;
  eligibility?: string | null;
  teamSizeMin?: number | null;
  teamSizeMax?: number | null;
  terms?: string | null;
  contactDetails?: string | null;
  imageUrl: string | null;
  status: string;
  isPublic: boolean;
}

export interface GalleryItem {
  id: number;
  title: string;
  caption: string | null;
  category: string;
  imageUrl: string;
  eventDate: string | null;
  isActive: boolean;
  sortOrder: number;
  createdAt?: string;
}

export interface AnnouncementResource {
  id: number;
  title: string;
  category: string;
  body: string;
  fileName: string | null;
  fileUrl: string | null;
  targetAudience: string;
  isPublished: boolean;
  createdBy?: number | null;
  createdAt?: string;
}

export interface AgreementTemplate {
  id: number;
  name: string;
  version: string;
  bodyTemplate: string;
  isActive: boolean;
  uploadedBy?: number | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface Agreement {
  id: number;
  agreementCode: string;
  applicationId: number;
  startupId: number | null;
  userId: number;
  templateId: number | null;
  templateVersion: string;
  title: string;
  populatedBody: string;
  status: string;
  signerName: string | null;
  signerEmail: string | null;
  signatureMethod: string | null;
  signatureEvidence: string | null;
  verifiedBy?: number | null;
  verifiedAt?: string | null;
  approvedBy?: number | null;
  approvedAt?: string | null;
  signedAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface StartupReport {
  id: number;
  startupId: number;
  period: string;
  reportType: string;
  activitySummary: string;
  productProgress: string | null;
  businessUpdates: string | null;
  achievements: string | null;
  challenges: string | null;
  revenueAmount: string | null;
  fundingRaised: string | null;
  ipFiledCount: number | null;
  jobsCreated: number | null;
  marketValidation: string | null;
  evaluatorFeedback: string | null;
  status: string;
  reviewedBy?: number | null;
  reviewedAt?: string | null;
  submittedBy?: number | null;
  createdAt?: string;
}

export interface ApplicationConfigField {
  key: string;
  label: string;
  type: 'text' | 'textarea' | 'select' | 'number';
  required: boolean;
  options?: string[];
  placeholder?: string;
}

export interface EvaluationCriterionConfig {
  key: string;
  label: string;
  max: number;
}

export interface ApplicationConfig {
  requirePan: boolean;
  requireIdDoc: boolean;
  requireCompanyRegForExisting: boolean;
  additionalFields: ApplicationConfigField[];
  evaluationCriteria?: EvaluationCriterionConfig[];
  evaluationMaxScore?: number;
}

export interface PublicCmsBlock {
  id: number;
  key: string;
  title: string;
  subtitle: string | null;
  body: string | null;
}

export interface PublicBootstrapData {
  facilities: Facility[];
  startups: Startup[];
  mentors: Mentor[];
  partners: IndustryPartner[];
  events: EventItem[];
  gallery: GalleryItem[];
  announcements: AnnouncementResource[];
  content: PublicCmsBlock[];
  stats: {
    startupsCount: number;
    mentorsCount: number;
    facilitiesCount: number;
    eventsCount: number;
  };
}

export const ROLE_LABELS: Record<string, string> = {
  admin: 'Admin',
  incubator: 'Incubator',
  evaluator: 'Evaluator',
  mentor: 'Mentor',
  visitor: 'Visitor',
  // Legacy role mappings rendered under the 5 canonical roles
  super_admin: 'Admin',
  director: 'Admin',
  incubation_manager: 'Admin',
  incubation_associate: 'Admin',
  office_staff: 'Admin',
  security: 'Admin',
  committee_member: 'Evaluator',
  student: 'Incubator',
  agni_student: 'Incubator',
  other_college_student: 'Incubator',
  faculty: 'Incubator',
  staff: 'Incubator',
  startup_founder: 'Incubator',
  existing_company: 'Incubator',
  innovator: 'Incubator',
  industry_partner: 'Incubator',
};

export const CATEGORY_LABELS: Record<string, string> = {
  agni_student: 'Agni College Students',
  other_college_student: 'Other College Students',
  existing_company: 'Existing Startup / Registered Company',
  new_founder: 'Individual / New Founder',
  startup_founder: 'Existing Startup / Registered Company',
  innovator: 'Individual / New Founder',
  student: 'Agni College Students',
  visitor: 'Visitor',
};

export const INCUBATOR_CATEGORIES = [
  {
    key: 'agni_student',
    label: 'Agni College Students',
    shortDesc: 'Current ACT students with register number, department, year, and startup idea.',
  },
  {
    key: 'other_college_student',
    label: 'Other College Students',
    shortDesc: 'Students from external colleges/universities applying to AIF.',
  },
  {
    key: 'existing_company',
    label: 'Existing Startup / Registered Company',
    shortDesc: 'Registered ventures with CIN/LLPIN, PAN, website, LinkedIn, and traction.',
  },
  {
    key: 'new_founder',
    label: 'Individual / New Founder',
    shortDesc: 'Independent founders and innovators launching a new venture.',
  },
] as const;

export const APPLICANT_TYPE_LABELS: Record<string, string> = {
  agni_student: 'Agni College Students',
  other_college_student: 'Other College Students',
  existing_company: 'Existing Startup / Registered Company',
  new_founder: 'Individual / New Founder',
  existing_startup: 'Existing Startup / Registered Company',
};

export const ADMIN_ROLE_LIST = [
  'admin',
  'super_admin',
  'director',
  'incubation_manager',
  'incubation_associate',
  'office_staff',
];

export const STAGE_LABELS: Record<string, string> = {
  ideation: 'Ideation',
  pre_incubation: 'Pre-Incubation',
  prototype: 'Prototype',
  mvp: 'MVP',
  validation: 'Validation',
  commercialization: 'Commercialization',
  graduated: 'Graduated / Exit',
};

export const APP_STATUS_LABELS: Record<string, string> = {
  draft: 'Registration Started',
  submitted: 'Application Submitted',
  verification: 'Admin Document Verification',
  evaluator_assigned: 'Evaluator Assignment',
  evaluation_in_progress: 'Evaluation in Progress',
  evaluation_completed: 'Evaluation Completed',
  admin_review: 'Admin Final Review',
  screening: 'Evaluation in Progress',
  committee_evaluation: 'Evaluation Completed',
  presentation: 'Meeting Scheduled',
  agreement_pending: 'Agreement Generation',
  agreement_signed: 'Agreement Signing',
  approved: 'Final Approval',
  approved_conditions: 'Approved with Conditions',
  onboarded: 'Incubation Onboarding',
  deferred: 'Deferred',
  rejected: 'Rejected',
  info_required: 'Correction Required',
};

export const TRACKING_STEPS = [
  { id: 'draft', label: 'Registration Started' },
  { id: 'submitted', label: 'Application Submitted' },
  { id: 'verification', label: 'Admin Document Verification' },
  { id: 'evaluator_assigned', label: 'Evaluator Assignment' },
  { id: 'evaluation_in_progress', label: 'Evaluation in Progress' },
  { id: 'evaluation_completed', label: 'Evaluation Completed' },
  { id: 'admin_review', label: 'Admin Final Review' },
  { id: 'presentation', label: 'Meeting Scheduled' },
  { id: 'agreement_pending', label: 'Agreement Generation' },
  { id: 'agreement_signed', label: 'Agreement Signing' },
  { id: 'approved', label: 'Final Approval' },
  { id: 'onboarded', label: 'Incubation Onboarding' },
] as const;
