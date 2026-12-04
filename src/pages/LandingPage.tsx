import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  Camera,
  CheckCircle2,
  ClipboardList,
  Compass,
  Lock,
  MapPin,
  ShieldCheck,
  Smartphone,
  Sparkles,
  UserCheck,
  Users,
} from 'lucide-react';
import { PublicNavbar } from '@/components/layout/PublicNavbar';
import { Badge } from '@/components/ui/Badge';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import {
  CAMPUS_ZONE_TYPES,
  INSTITUTION,
  REPORT_LIFECYCLE,
  WASTE_CATEGORIES,
} from '@/lib/constants';

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Capture & Locate',
    description:
      'Students photograph waste with camera or gallery upload, attach GPS coordinates, and select the campus building.',
    icon: Camera,
  },
  {
    step: '02',
    title: 'Triage & Assign',
    description:
      'Administrators review incoming reports, set task priority, and dispatch the nearest available cleaning staff member.',
    icon: ClipboardList,
  },
  {
    step: '03',
    title: 'Clean & Verify',
    description:
      'Staff accept the task, navigate via campus map, upload after-cleaning proof, and Admin verifies before resolving.',
    icon: CheckCircle2,
  },
];

const ROLE_CARDS = [
  {
    role: 'Student Portal',
    to: '/student',
    badge: 'Report & Track',
    icon: Users,
    description:
      'Submit photo-verified waste reports with GPS location, track every status milestone, and save offline drafts.',
    highlights: ['Camera & gallery upload', 'Live 8-stage status tracking', 'Offline draft support'],
  },
  {
    role: 'Cleaning Staff Portal',
    to: '/staff',
    badge: 'Field Operations',
    icon: UserCheck,
    description:
      'Receive prioritized task assignments, view exact campus map pins, and upload after-cleaning verification photos.',
    highlights: ['Assigned task queue', 'Campus map navigation', 'After-cleaning proof upload'],
  },
  {
    role: 'Admin Console',
    to: '/admin',
    badge: 'Campus Governance',
    icon: ShieldCheck,
    description:
      'Oversee campus-wide cleanliness, manage buildings and staff, verify completed work, and export audit-ready analytics.',
    highlights: ['Strict RLS & audit logs', 'Building & zone management', 'Verification & analytics'],
  },
];

export function LandingPage() {
  return (
    <div className="min-h-screen bg-white text-neutral-900">
      <PublicNavbar />

      {/* Hero */}
      <section className="relative overflow-hidden border-b border-neutral-100">
        <div className="mx-auto max-w-6xl px-4 pb-20 pt-14 sm:px-6 sm:pb-24 sm:pt-20 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <Badge tone="forest" className="mb-5">
              <Sparkles className="h-3.5 w-3.5 text-emeraldAccent-600" />
              {INSTITUTION.fullName} · {INSTITUTION.location}
            </Badge>

            <h1 className="text-3xl font-semibold tracking-tight text-neutral-900 sm:text-5xl sm:leading-[1.12]">
              A cleaner campus, coordinated in real time.
            </h1>

            <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-neutral-600 sm:text-lg">
              {INSTITUTION.appName} connects MEI students, cleaning staff, and campus administrators
              through photo-verified reporting, GPS mapping, and transparent resolution tracking.
            </p>

            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link to="/student" className="w-full sm:w-auto">
                <Button size="lg" className="w-full sm:w-auto">
                  Preview Student Portal
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <a href="#roles" className="w-full sm:w-auto">
                <Button variant="outline" size="lg" className="w-full sm:w-auto">
                  Explore Role Dashboards
                </Button>
              </a>
            </div>
          </div>

          {/* Lifecycle Preview Strip */}
          <div className="mx-auto mt-14 max-w-5xl rounded-3xl border border-neutral-200/80 bg-surface-subtle p-5 sm:p-7">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-forest-700">
                  Verified Report Lifecycle
                </p>
                <p className="text-sm text-neutral-600">
                  Every report follows an auditable, timestamped progression from submission to
                  Admin verification.
                </p>
              </div>
              <Badge tone="neutral">Plus Rejected (with mandatory reason)</Badge>
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-8">
              {REPORT_LIFECYCLE.map((status, index) => (
                <div
                  key={status}
                  className="flex flex-col justify-between rounded-2xl border border-neutral-200/70 bg-white p-3"
                >
                  <span className="text-[11px] font-semibold text-neutral-400">
                    0{index + 1}
                  </span>
                  <span className="mt-2 text-xs font-semibold text-neutral-900">{status}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="border-b border-neutral-100 bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-forest-700">
              Workflow
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-neutral-900 sm:text-3xl">
              Designed for speed on the ground and accountability at the desk.
            </h2>
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {WORKFLOW_STEPS.map((item) => {
              const Icon = item.icon;
              return (
                <Card key={item.step} interactive className="flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-forest-50 text-forest-700">
                        <Icon className="h-5 w-5" />
                      </div>
                      <span className="text-xs font-semibold text-neutral-400">{item.step}</span>
                    </div>
                    <h3 className="mt-5 text-base font-semibold text-neutral-900">{item.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-neutral-600">
                      {item.description}
                    </p>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* Campus Scope & Waste Categories */}
      <section id="campus-scope" className="border-b border-neutral-100 bg-surface-subtle py-16 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-8 lg:grid-cols-2">
            <Card>
              <div className="flex items-center gap-2.5 text-forest-700">
                <Building2 className="h-5 w-5" />
                <span className="text-xs font-semibold uppercase tracking-wider">
                  Full Campus Coverage
                </span>
              </div>
              <h3 className="mt-3 text-xl font-semibold tracking-tight text-neutral-900">
                Configurable MEI Campus Zones
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-neutral-600">
                Administrators configure real campus boundaries, building coordinates, and
                collection points directly inside the platform.
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                {CAMPUS_ZONE_TYPES.map((zone) => (
                  <span
                    key={zone}
                    className="rounded-full border border-neutral-200 bg-surface-muted px-3 py-1 text-xs font-medium text-neutral-700"
                  >
                    {zone}
                  </span>
                ))}
              </div>
            </Card>

            <Card>
              <div className="flex items-center gap-2.5 text-emeraldAccent-700">
                <Compass className="h-5 w-5" />
                <span className="text-xs font-semibold uppercase tracking-wider">
                  Structured Classification
                </span>
              </div>
              <h3 className="mt-3 text-xl font-semibold tracking-tight text-neutral-900">
                8 Supported Waste Categories
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-neutral-600">
                Standardized categorization enables accurate routing to cleaning teams and
                meaningful campus sustainability analytics.
              </p>
              <div className="mt-5 grid grid-cols-2 gap-2.5">
                {WASTE_CATEGORIES.map((category) => (
                  <div
                    key={category}
                    className="flex items-center gap-2 rounded-xl border border-neutral-200/70 bg-surface-muted px-3 py-2 text-xs font-medium text-neutral-800"
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-emeraldAccent-600" />
                    {category}
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>
      </section>

      {/* Role Portals */}
      <section id="roles" className="border-b border-neutral-100 bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-forest-700">
              Three Strictly Separated Portals
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-neutral-900 sm:text-3xl">
              Focused interfaces for every campus stakeholder.
            </h2>
            <p className="mt-2 text-sm text-neutral-600">
              Preview the Phase 1 responsive dashboard shells below. Database authentication and
              Supabase Row Level Security will be wired in Phases 2 and 3.
            </p>
          </div>

          <div className="mt-10 grid gap-5 lg:grid-cols-3">
            {ROLE_CARDS.map((item) => {
              const Icon = item.icon;
              return (
                <Card key={item.role} interactive className="flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-forest-50 text-forest-700">
                        <Icon className="h-5 w-5" />
                      </div>
                      <Badge tone="forest">{item.badge}</Badge>
                    </div>
                    <h3 className="mt-5 text-lg font-semibold text-neutral-900">{item.role}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-neutral-600">
                      {item.description}
                    </p>
                    <ul className="mt-4 space-y-2">
                      {item.highlights.map((highlight) => (
                        <li
                          key={highlight}
                          className="flex items-center gap-2 text-xs font-medium text-neutral-700"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5 text-emeraldAccent-600" />
                          {highlight}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-6 pt-4 border-t border-neutral-100">
                    <Link to={item.to}>
                      <Button variant="secondary" className="w-full justify-between">
                        Open {item.role}
                        <ArrowRight className="h-4 w-4" />
                      </Button>
                    </Link>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* Architecture & Security */}
      <section id="architecture" className="bg-surface-subtle py-16 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-5 md:grid-cols-3">
            <Card>
              <Lock className="h-5 w-5 text-forest-700" />
              <h3 className="mt-3 text-base font-semibold text-neutral-900">
                Database-Enforced Security
              </h3>
              <p className="mt-1.5 text-sm text-neutral-600">
                Role permissions, private storage buckets, and status transition guards enforced
                via Supabase Row Level Security.
              </p>
            </Card>
            <Card>
              <MapPin className="h-5 w-5 text-forest-700" />
              <h3 className="mt-3 text-base font-semibold text-neutral-900">
                OpenStreetMap & Leaflet
              </h3>
              <p className="mt-1.5 text-sm text-neutral-600">
                Interactive campus mapping with Admin-configured building pins and live GPS report
                coordinates.
              </p>
            </Card>
            <Card>
              <Smartphone className="h-5 w-5 text-forest-700" />
              <h3 className="mt-3 text-base font-semibold text-neutral-900">
                Installable Offline-Ready PWA
              </h3>
              <p className="mt-1.5 text-sm text-neutral-600">
                Installable on Android and desktop browsers with offline draft storage and clear
                submission state separation.
              </p>
            </Card>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-neutral-200/80 bg-white py-10">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-4 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <BrandLogo size="sm" subtitle="Smart Campus Waste Management & Reporting System" />
          <div className="text-xs text-neutral-500">
            {INSTITUTION.fullName} ({INSTITUTION.shortName}) · {INSTITUTION.location}
          </div>
        </div>
      </footer>
    </div>
  );
}
